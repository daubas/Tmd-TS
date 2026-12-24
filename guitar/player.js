// Sound and timing for the guitar book, on plain Web Audio.

const OPEN_STRINGS = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

/** MIDI pitches a fingering sounds, low string first, with the capo raising every string. */
export function voicing(shape, capo) {
  return shape.frets.flatMap((fret, string) => (fret < 0 ? [] : [OPEN_STRINGS[string] + fret + capo]));
}

export function midiToHz(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Karplus-Strong plucked string. The interpolated delay line keeps high notes in tune. */
export function pluck(hz, sampleRate, seconds) {
  const out = new Float32Array(Math.ceil(sampleRate * seconds));
  const period = sampleRate / hz - 0.5; // the averaging filter below adds half a sample
  const whole = Math.floor(period);
  const frac = period - whole;
  const decay = 10 ** (-3 / (hz * 3.5)); // -60 dB after 3.5 s

  // Low-passed noise burst, minus its echo from a pick near the bridge.
  let seed = 22222;
  let smooth = 0;
  const burst = Float32Array.from({ length: whole }, () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    smooth += 0.55 * (seed / 1073741824 - 1 - smooth);
    return smooth;
  });
  const pick = Math.max(1, Math.round(whole * 0.18));
  const at = (i) => (i < 0 ? 0 : out[i]);
  for (let n = 0; n < out.length; n++) {
    const excitation = n < whole ? burst[n] - burst[(n + whole - pick) % whole] : 0;
    const a = at(n - whole);
    const b = at(n - whole - 1);
    const c = at(n - whole - 2);
    out[n] = excitation + decay * 0.5 * ((1 - frac) * (a + b) + frac * (b + c));
  }

  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const fade = Math.floor(sampleRate * 0.05);
  for (let n = 0; n < out.length; n++) out[n] *= Math.min(1, (out.length - n) / fade) / peak;
  return out;
}

const stringBuffers = new Map();
let ringing = null;

/** Strums the pitches low to high; a new strum damps the previous one. */
export function strum(ctx, midis) {
  const now = ctx.currentTime;
  if (ringing) {
    ringing.gain.setTargetAtTime(0, now, 0.02);
  }
  const bus = ctx.createGain();
  bus.gain.value = 0.8 / Math.sqrt(midis.length) / 1.5;
  bus.connect(ctx.destination);
  ringing = bus;
  midis.forEach((midi, i) => {
    const key = `${midi}@${ctx.sampleRate}`;
    if (!stringBuffers.has(key)) {
      const data = pluck(midiToHz(midi), ctx.sampleRate, 2.5);
      const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buffer.copyToChannel(data, 0);
      stringBuffers.set(key, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = stringBuffers.get(key);
    source.connect(bus);
    source.start(now + 0.01 + i * 0.03);
    if (i === midis.length - 1) source.onended = () => bus.disconnect();
  });
}

/**
 * Lays a song's measures end to end in seconds. `bpm` counts quarter notes, as in TMD;
 * compound meters (6/8, 9/8, 12/8) are felt, and clicked, in dotted quarters.
 */
export function buildTimeline(song) {
  const [count, noteValue] = song.timeSig.split("/").map(Number);
  const pulse = noteValue === 8 && count % 3 === 0 ? 1.5 : 4 / noteValue;
  const bars = [];
  let start = 0;
  for (const section of song.sections) {
    for (const { bar, quarters = (count * 4) / noteValue, bpm = song.bpm } of section.bars) {
      const perQuarter = 60 / bpm;
      const beats = Array.from({ length: Math.ceil(quarters / pulse - 1e-6) }, (_, i) => ({
        time: start + i * pulse * perQuarter,
        accent: i === 0,
      }));
      bars.push({ bar, start, duration: quarters * perQuarter, beats });
      start += quarters * perQuarter;
    }
  }
  return { bars, duration: start };
}

/** Index of the measure sounding at `time`: -1 before the first, `bars.length` after the last. */
export function barAt(timeline, time) {
  if (time >= timeline.duration) return timeline.bars.length;
  return timeline.bars.findLastIndex((b) => b.start <= time);
}

const LOOKAHEAD = 0.15; // seconds of clicks queued ahead of the audio clock
const TICK_MS = 25;

/** Metronome driven by the audio clock; the display follows the clock, never the reverse. */
export class BeatPlayer {
  constructor({ onBeat, onEnd }) {
    this.onBeat = onBeat; // ({ index, beat, beats, countIn })
    this.onEnd = onEnd;
    this.muted = false;
    this.playing = false;
  }

  start(ctx, timeline, fromIndex) {
    this.stop();
    const first = timeline.bars[fromIndex];
    this.ctx = ctx;
    this.playing = true;
    this.bus = ctx.createGain();
    this.bus.gain.value = this.muted ? 0 : 1;
    this.bus.connect(ctx.destination);
    // Timeline second 0 on the audio clock, leaving one measure of count-in.
    this.origin = ctx.currentTime + 0.1 + first.duration - first.start;

    const click = (bar, index, countIn) =>
      bar.beats.map((b, beat) => ({
        ...b,
        time: this.origin + b.time - (countIn ? first.duration : 0),
        index,
        beat,
        beats: bar.beats.length,
        countIn,
      }));
    this.clicks = [
      ...click(first, fromIndex, true),
      ...timeline.bars.slice(fromIndex).flatMap((bar, i) => click(bar, fromIndex + i, false)),
    ];
    this.end = this.origin + timeline.duration;
    this.queued = 0;
    this.shown = 0;

    this.schedule();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    const draw = () => {
      if (!this.playing) return;
      this.draw();
      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  }

  schedule() {
    while (this.queued < this.clicks.length && this.clicks[this.queued].time < this.ctx.currentTime + LOOKAHEAD) {
      const { time, accent } = this.clicks[this.queued++];
      if (time < this.ctx.currentTime) continue; // too late to sound; the next one is still on time
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.value = accent ? 1760 : 1175;
      gain.gain.setValueAtTime(accent ? 0.5 : 0.28, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
      osc.connect(gain).connect(this.bus);
      osc.start(time);
      osc.stop(time + 0.06);
    }
  }

  draw() {
    const heard = this.ctx.currentTime - (this.ctx.outputLatency || 0);
    if (heard >= this.end) {
      this.stop();
      this.onEnd();
      return;
    }
    let latest = null;
    while (this.shown < this.clicks.length && this.clicks[this.shown].time <= heard) latest = this.clicks[this.shown++];
    if (latest) this.onBeat(latest);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.playing) this.bus.gain.value = muted ? 0 : 1;
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.timer);
    cancelAnimationFrame(this.frame);
    this.bus.disconnect(); // also silences clicks already queued
  }
}
