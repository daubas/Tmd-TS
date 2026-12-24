import { NOTE_TO_SEMI, shapeForChord, transposeChord } from "./chords.js";
import { BeatPlayer, buildTimeline, strum, voicing } from "./player.js";
import { setNeighbors } from "./setlist.js";

// Semitone offset from major tonic -> Nashville / Jianpu degree label
const DEGREE_MAP = {
  0: "1", 1: "#1", 2: "2", 3: "b3", 4: "3", 5: "4",
  6: "#4", 7: "5", 8: "b6", 9: "6", 10: "b7", 11: "7",
};

const NOTATION_MODES = [
  { id: "chord", label: "和弦" },
  { id: "number", label: "級數" },
  { id: "both", label: "雙顯" },
];

const LAYOUT_MODES = [
  { id: "nowrap", label: "單行" },
  { id: "grid4", label: "4小節" },
  { id: "wrap", label: "折行" },
];

const state = {
  songs: [],
  filterTag: "全部",
  query: "",
  setIds: null,
  currentSong: null,
  capo: 0,
  fontSize: Number(localStorage.getItem("gb_fontSize")) || 17,
  theme: localStorage.getItem("gb_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  showBars: localStorage.getItem("gb_showBars") !== "0",
  layoutMode: localStorage.getItem("gb_layoutMode") || (localStorage.getItem("gb_wrapLines") === "1" ? "wrap" : "nowrap"),
  notationMode: localStorage.getItem("gb_notationMode") || "chord",
  fullscreen: false,
  scrolling: false,
  scrollSpeed: Number(localStorage.getItem("gb_scrollSpeed")) || 28,
  scrollRaf: null,
  scrollLastTs: 0,
  scrollCarry: 0,
  timeline: null,
  barIndex: 0,
  wakeLock: null,
};

const $ = (id) => document.getElementById(id);

let audioCtx = null;
/** Must be called from a tap: browsers keep audio suspended until then. */
function audio() {
  audioCtx ??= new AudioContext();
  if (audioCtx.state !== "running") audioCtx.resume();
  return audioCtx;
}

const beatPlayer = new BeatPlayer({
  onBeat: ({ index, beat, beats, countIn }) => {
    showBeat(beat, beats, countIn);
    if (beat === 0) {
      markBar(index);
      followBar();
    }
  },
  onEnd: () => {
    renderBeatButton();
    markBar(0);
    $("set-nav").scrollIntoView({ block: "end", behavior: scrollBehavior() });
  },
});

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 1800);
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("gb_theme", theme);
  $("theme-btn").textContent = theme === "dark" ? "淺色" : "深色";
}

function applyFontSize(size, notify = false) {
  state.fontSize = Math.max(9, Math.min(26, size));
  document.documentElement.style.setProperty("--lyric-size", `${state.fontSize}px`);
  document.documentElement.style.setProperty("--chord-size", `${Math.max(8, Math.round(state.fontSize * 0.76))}px`);
  localStorage.setItem("gb_fontSize", String(state.fontSize));
  if (notify) showToast(`字級：${state.fontSize}px`);
}

function applyShowBars(show) {
  state.showBars = show;
  document.body.classList.toggle("hide-bars", !show);
  localStorage.setItem("gb_showBars", show ? "1" : "0");
  $("bars-btn").classList.toggle("active", show);
}

function applyLayoutMode(mode) {
  state.layoutMode = LAYOUT_MODES.some((m) => m.id === mode) ? mode : "nowrap";
  document.body.classList.toggle("wrap-lines", state.layoutMode === "wrap");
  document.body.classList.toggle("grid-4", state.layoutMode === "grid4");
  localStorage.setItem("gb_layoutMode", state.layoutMode);
  const meta = LAYOUT_MODES.find((m) => m.id === state.layoutMode) || LAYOUT_MODES[0];
  $("wrap-btn").textContent = meta.label;
  $("wrap-btn").classList.toggle("active", state.layoutMode !== "wrap");
  if (state.currentSong) renderSongContent();
}

function applyNotationMode(mode) {
  state.notationMode = mode;
  localStorage.setItem("gb_notationMode", mode);
  const meta = NOTATION_MODES.find((m) => m.id === mode) || NOTATION_MODES[0];
  $("notation-btn").textContent = meta.label;
  $("notation-btn").classList.toggle("active", mode !== "chord");
  if (state.currentSong) renderSongContent();
}

function setFullscreen(on) {
  state.fullscreen = on;
  document.body.classList.toggle("is-fullscreen", on);
  $("fs-exit-btn").classList.toggle("hidden", !on);
  $("fs-btn").classList.toggle("active", on);

  if (on) {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } else {
    if (document.exitFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }
}

function chordToNumber(chord, songKey) {
  if (!chord) return "";
  const keyMatch = (songKey || "C").match(/^([A-G][#b]?)(m)?/i);
  if (!keyMatch) return chord;
  let tonicSemi = NOTE_TO_SEMI[keyMatch[1]];
  if (tonicSemi === undefined) return chord;
  // Relative major reference for minor keys
  if (keyMatch[2]) tonicSemi = (tonicSemi + 3) % 12;

  return chord
    .split("/")
    .map((part, idx) => {
      const m = part.match(/^([A-G][#b]?)(.*)$/);
      if (!m) return part;
      const rootSemi = NOTE_TO_SEMI[m[1]];
      if (rootSemi === undefined) return part;
      const diff = (rootSemi - tonicSemi + 12) % 12;
      const deg = DEGREE_MAP[diff] || m[1];
      return idx === 0 ? deg + m[2] : deg;
    })
    .join("/");
}

function renderChordSvg(name) {
  const shape = shapeForChord(name);
  if (!shape) {
    return `<svg width="60" height="58" viewBox="0 0 60 58"><text x="30" y="32" text-anchor="middle" font-size="10" fill="var(--muted)">簡略</text></svg>`;
  }
  const { frets, base = 1, barre } = shape;
  const w = 60, h = 62, x0 = 10, y0 = 12, sx = 8, sy = 9.5;
  const stroke = "var(--muted)";
  const dot = "var(--ink)";
  const parts = [];

  for (let f = 0; f <= 4; f++) {
    const y = y0 + f * sy;
    parts.push(`<line x1="${x0}" y1="${y}" x2="${x0 + sx * 5}" y2="${y}" stroke="${stroke}" stroke-width="${f === 0 && base === 1 ? 2.2 : 0.9}" />`);
  }
  if (base > 1) {
    parts.push(`<text x="${x0 - 3}" y="${y0 + sy * 0.72}" text-anchor="end" font-size="7.5" font-weight="700" fill="${stroke}">${base}</text>`);
  }
  for (let s = 0; s < 6; s++) {
    const x = x0 + s * sx;
    parts.push(`<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + sy * 4}" stroke="${stroke}" stroke-width="0.85" />`);
  }
  if (barre) {
    const rel = barre - base + 1;
    const by = y0 + (rel - 0.5) * sy;
    const idxs = frets.map((fv, i) => (fv === barre ? i : -1)).filter((i) => i >= 0);
    if (idxs.length >= 2) {
      const a = Math.min(...idxs), b = Math.max(...idxs);
      parts.push(`<rect x="${x0 + a * sx - 3}" y="${by - 2.8}" width="${(b - a) * sx + 6}" height="5.6" rx="2.8" fill="${dot}" />`);
    }
  }
  frets.forEach((fv, s) => {
    const x = x0 + s * sx;
    if (fv === -1) {
      parts.push(`<text x="${x}" y="${y0 - 3}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${stroke}">×</text>`);
    } else if (fv === 0) {
      parts.push(`<circle cx="${x}" cy="${y0 - 5}" r="2.1" fill="none" stroke="${dot}" stroke-width="1" />`);
    } else if (fv !== barre) {
      const rel = fv - base + 1;
      if (rel >= 1 && rel <= 4) {
        parts.push(`<circle cx="${x}" cy="${y0 + (rel - 0.5) * sy}" r="2.9" fill="${dot}" />`);
      }
    }
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-label="${name}">${parts.join("")}</svg>`;
}

function renderListView() {
  state.currentSong = null;
  stopAutoScroll();
  stopBeat();
  if (state.fullscreen) setFullscreen(false);
  document.body.classList.remove("in-song");

  $("list-view").classList.remove("hidden");
  $("song-view").classList.add("hidden");
  $("bottom-bar").classList.add("hidden");
  ["back-btn", "bars-btn", "wrap-btn", "notation-btn", "wake-btn", "fs-btn"].forEach((id) =>
    $(id).classList.add("hidden")
  );

  const allTags = new Set(["全部"]);
  state.songs.forEach((s) => (s.tags || []).forEach((t) => allTags.add(t)));
  $("tag-row").innerHTML = [...allTags]
    .map((t) => `<button type="button" class="chip ${state.filterTag === t ? "active" : ""}" data-tag="${t}">${t}</button>`)
    .join("");
  $("tag-row").querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filterTag = btn.dataset.tag;
      renderListView();
    });
  });

  const banner = $("setlist-banner");
  if (state.setIds && state.setIds.length) {
    banner.classList.remove("hidden");
    banner.innerHTML = `<span>今日敬拜歌單（${state.setIds.join(" → ")}）</span><button type="button" class="icon-btn" id="clear-set-btn">看全部</button>`;
    $("clear-set-btn").addEventListener("click", () => {
      state.setIds = null;
      history.replaceState(null, "", location.pathname + location.hash);
      renderListView();
    });
  } else {
    banner.classList.add("hidden");
  }

  let filtered = state.songs;
  if (state.setIds && state.setIds.length) {
    filtered = state.setIds.map((id) => state.songs.find((s) => s.id === id)).filter(Boolean);
  } else {
    if (state.filterTag !== "全部") {
      filtered = filtered.filter((s) => (s.tags || []).includes(state.filterTag));
    }
    const q = state.query.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (s) => s.title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || (s.key || "").toLowerCase().includes(q)
      );
    }
  }

  $("list-count").textContent = `共 ${filtered.length} 首`;
  $("song-list").innerHTML = filtered
    .map((s) => {
      const playKey = s.defaultCapo > 0 ? transposeChord(s.key, -s.defaultCapo, "C") : s.key;
      const barInfo = s.totalMeasures ? ` · ${s.totalMeasures} 小節` : "";
      return `
        <a class="song-card" href="#song=${encodeURIComponent(s.id)}">
          <span class="song-id">${s.id}</span>
          <div class="song-main">
            <div class="song-title">${s.title}</div>
            <div class="song-sub">${s.album ? `${s.album} · ` : ""}${s.timeSig} · ${s.bpm} BPM${barInfo}</div>
          </div>
          <div class="song-badges">
            <span class="key-badge">${s.key}</span>
            ${s.defaultCapo > 0 ? `<span class="capo-badge">Capo ${s.defaultCapo} (${playKey})</span>` : ""}
          </div>
        </a>
      `;
    })
    .join("");
}

function renderChordLabelHtml(rawChord, shift, playKey, songKey) {
  if (!rawChord) return `<span class="ch-wrap"></span>`;
  const played = transposeChord(rawChord, shift, playKey);
  const num = chordToNumber(rawChord, songKey);

  if (state.notationMode === "number") {
    return `<span class="ch-wrap"><span class="ch is-num">${num}</span></span>`;
  }
  if (state.notationMode === "both") {
    return `<span class="ch-wrap"><span class="ch">${played}</span><span class="ch-sub">(${num})</span></span>`;
  }
  return `<span class="ch-wrap"><span class="ch">${played}</span></span>`;
}

/** Rows of four measures; a pickup sits alone at the end of its own row, as it would on paper. */
function gridRows(bars) {
  const rows = [];
  const pickup = bars[0]?.bar === null ? 1 : 0;
  if (pickup) rows.push([bars[0]]);
  for (let i = pickup; i < bars.length; i += 4) rows.push(bars.slice(i, i + 4));
  return rows;
}

/** Display lines: the segments of all measures, broken where a segment asks for it. */
function phraseLines(bars) {
  const lines = [];
  for (const bar of bars) {
    bar.segments.forEach((seg, i) => {
      if (seg.br || lines.length === 0) lines.push({ bar: null, segments: [] });
      const line = lines.at(-1);
      const startsBar = i === 0 && bar.bar !== null;
      if (startsBar) line.bar ??= bar.bar;
      line.segments.push({ seg, index: bar.index, divider: startsBar && line.segments.length > 0 });
    });
  }
  return lines;
}

function renderSongContent() {
  const song = state.currentSong;
  if (!song) return;

  const shift = -state.capo;
  const playKey = transposeChord(song.key, shift, state.capo === 5 ? "C" : song.key);
  $("capo-val").textContent = state.capo === 0 ? `原調 ${song.key}` : `C${state.capo}·${playKey}`;

  $("song-header").innerHTML = `
    <h1>${song.title}</h1>
    <div class="meta-pills">
      <span class="pill accent">原調 ${song.key}</span>
      <span class="pill">Capo ${state.capo}（彈 ${playKey}）</span>
      <span class="pill">${song.timeSig}</span>
      <span class="pill">${song.bpm} BPM</span>
      ${song.totalMeasures ? `<span class="pill">共 ${song.totalMeasures} 小節</span>` : ""}
    </div>
    <div class="strum-row">
      <div class="strum-card"><strong>主歌</strong><span class="strum-mono">${song.strumVerse}</span></div>
      <div class="strum-card"><strong>副歌</strong><span class="strum-mono">${song.strumChorus}</span></div>
    </div>
    ${song.notes ? `<div class="song-note">※ ${song.notes}</div>` : ""}
  `;

  const uniqueChords = [];
  const seen = new Set();
  for (const c of song.chords) {
    const tc = transposeChord(c, shift, playKey);
    if (!seen.has(tc)) {
      seen.add(tc);
      uniqueChords.push({ raw: c, played: tc, num: chordToNumber(c, song.key) });
    }
  }

  $("chord-summary-title").textContent = `和弦指法表（Play ${playKey} · ${uniqueChords.length} 個）`;
  $("chord-strip").innerHTML = uniqueChords
    .map(
      (item) => `
      <button type="button" class="chord-card" data-chord="${item.played}" aria-label="播放 ${item.played} 和弦">
        <div class="cname">${item.played}</div>
        ${state.notationMode !== "chord" ? `<div class="cnum">${item.num}</div>` : ""}
        ${renderChordSvg(item.played)}
      </button>`
    )
    .join("");

  const segHtml = (seg, attrs = `class="seg"`) =>
    `<span ${attrs}>${renderChordLabelHtml(seg.chord, shift, playKey, song.key)}<span class="ly">${seg.text}</span></span>`;
  let barIndex = 0;

  $("lyrics-sheet").innerHTML = song.sections
    .map((sec) => {
      const rangeText =
        sec.barStart && sec.barEnd
          ? sec.barStart === sec.barEnd
            ? `m.${sec.barStart}`
            : `m.${sec.barStart}–${sec.barEnd}`
          : "";
      const bars = sec.bars.map((bar) => ({ ...bar, index: barIndex++ }));
      const row = (bar, body) => `
        <div class="lyric-row">
          <span class="line-bar-num">${bar ?? ""}</span>
          ${body}
        </div>`;
      const linesHtml =
        state.layoutMode === "grid4"
          ? gridRows(bars)
              .map((cells) =>
                row(
                  cells[0].bar,
                  `<div class="bar-grid-row">${cells
                    .map(
                      (b) =>
                        `<div class="bar-cell${b.bar === null ? " pickup" : ""}" data-bi="${b.index}">${b.segments
                          .map((seg) => segHtml(seg))
                          .join("")}</div>`
                    )
                    .join("")}</div>`
                )
              )
              .join("")
          : phraseLines(bars)
              .map((line) =>
                row(
                  line.bar,
                  `<div class="lyric-line">${line.segments
                    .map(({ seg, index, divider }) =>
                      segHtml(seg, `class="seg${divider ? " bar-start" : ""}" data-bi="${index}"`)
                    )
                    .join("")}</div>`
                )
              )
              .join("");

      return `
        <div class="section-block">
          <div class="section-head">
            <span class="section-label">${sec.label}</span>
            ${rangeText ? `<span class="section-bars">${rangeText}</span>` : ""}
          </div>
          <div class="section-body ${sec.isChorus ? "chorus" : ""}">${linesHtml}</div>
        </div>`;
    })
    .join("");
  markBar(state.barIndex);
}

function renderSetNav() {
  const { prev, next } = setNeighbors(state.setIds, state.songs, state.currentSong.id);
  const link = (song, cls, hint) =>
    song
      ? `<a class="set-link ${cls}" href="#song=${encodeURIComponent(song.id)}"><small>${hint}</small><span>${song.title}</span></a>`
      : "";
  $("set-nav").innerHTML = link(prev, "prev", "← 上一首") + link(next, "next", "下一首 →");
  $("set-nav").classList.toggle("hidden", !prev && !next);
}

function openSong(id) {
  const song = state.songs.find((s) => s.id === id);
  if (!song) {
    renderListView();
    return;
  }
  stopAutoScroll();
  stopBeat();
  state.currentSong = song;
  state.timeline = buildTimeline(song);
  state.barIndex = 0;
  state.capo = song.defaultCapo || 0;
  document.body.classList.add("in-song");
  $("list-view").classList.add("hidden");
  $("song-view").classList.remove("hidden");
  $("bottom-bar").classList.remove("hidden");
  ["back-btn", "bars-btn", "wrap-btn", "notation-btn", "wake-btn", "fs-btn"].forEach((btnId) =>
    $(btnId).classList.remove("hidden")
  );
  renderSongContent();
  renderSetNav();
  window.scrollTo(0, 0);
}

function playChord(card) {
  strum(audio(), voicing(shapeForChord(card.dataset.chord), state.capo));
  card.classList.remove("ringing");
  void card.offsetWidth; // restart the animation on repeated taps
  card.classList.add("ringing");
}

/** Makes a measure current: where the beat is now, or where it will start. */
function markBar(index) {
  state.barIndex = index;
  const sheet = $("lyrics-sheet");
  sheet.querySelectorAll(".is-now").forEach((el) => el.classList.remove("is-now"));
  sheet.querySelectorAll(`[data-bi="${index}"]`).forEach((el) => el.classList.add("is-now"));
  const last = state.currentSong.totalMeasures;
  $("beat-pos").textContent = `${state.timeline.bars[index].bar ?? "弱起"}/${last}`;
  if (!beatPlayer.playing) showBeat(-1, state.timeline.bars[index].beats.length, false);
}

function showBeat(beat, beats, countIn) {
  $("beat-dots").classList.toggle("count-in", countIn);
  $("beat-dots").innerHTML = Array.from({ length: beats }, (_, i) => `<i class="${i === beat ? "on" : ""}"></i>`).join("");
}

const scrollBehavior = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

/** Keeps the current row a third of the way down, moving only when the row changes. */
function followBar() {
  const el = $("lyrics-sheet").querySelector(".is-now");
  const behavior = scrollBehavior();
  const line = el.closest(".lyric-line");
  if (line) {
    const offset = el.getBoundingClientRect().left - line.getBoundingClientRect().left;
    if (offset < 0 || offset > line.clientWidth * 0.6) line.scrollTo({ left: line.scrollLeft + offset - 8, behavior });
  }
  const row = el.closest(".lyric-row");
  if (row === followBar.row) return;
  followBar.row = row;
  window.scrollTo({ top: window.scrollY + row.getBoundingClientRect().top - window.innerHeight * 0.33, behavior });
}

function renderBeatButton() {
  $("beat-btn").classList.toggle("active", beatPlayer.playing);
  $("beat-btn").textContent = beatPlayer.playing ? "暫停" : "節拍";
}

function startBeat() {
  stopAutoScroll();
  followBar.row = null;
  beatPlayer.start(audio(), state.timeline, state.barIndex);
  renderBeatButton();
}

function stopBeat() {
  if (!beatPlayer.playing) return;
  beatPlayer.stop();
  renderBeatButton();
}

function stepScroll(ts) {
  if (!state.scrolling) return;
  if (!state.scrollLastTs) state.scrollLastTs = ts;
  const dt = (ts - state.scrollLastTs) / 1000;
  state.scrollLastTs = ts;
  state.scrollCarry += state.scrollSpeed * dt;
  const px = Math.floor(state.scrollCarry);
  if (px >= 1) {
    window.scrollBy(0, px);
    state.scrollCarry -= px;
  }
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    stopAutoScroll();
    return;
  }
  state.scrollRaf = requestAnimationFrame(stepScroll);
}

function startAutoScroll() {
  if (state.scrolling) return;
  stopBeat();
  state.scrolling = true;
  state.scrollLastTs = 0;
  state.scrollCarry = 0;
  $("scroll-btn").classList.add("active");
  $("scroll-btn").textContent = "暫停";
  state.scrollRaf = requestAnimationFrame(stepScroll);
}

function stopAutoScroll() {
  state.scrolling = false;
  if (state.scrollRaf) cancelAnimationFrame(state.scrollRaf);
  state.scrollRaf = null;
  const btn = $("scroll-btn");
  if (btn) {
    btn.classList.remove("active");
    btn.textContent = "捲動";
  }
}

async function toggleWakeLock() {
  if (!("wakeLock" in navigator)) {
    showToast("此瀏覽器不支援螢幕恆亮");
    return;
  }
  if (state.wakeLock) {
    await state.wakeLock.release();
    state.wakeLock = null;
    $("wake-btn").classList.remove("active");
    showToast("已關閉螢幕恆亮");
    return;
  }
  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    $("wake-btn").classList.add("active");
    showToast("已開啟螢幕恆亮");
    state.wakeLock.addEventListener("release", () => {
      state.wakeLock = null;
      $("wake-btn").classList.remove("active");
    });
  } catch {
    showToast("需在 HTTPS 或 localhost 使用恆亮");
  }
}

function syncRoute() {
  const m = location.hash.match(/song=([^&]+)/);
  if (m) {
    openSong(decodeURIComponent(m[1]));
  } else {
    renderListView();
  }
}

async function init() {
  applyTheme(state.theme);
  applyFontSize(state.fontSize);
  applyShowBars(state.showBars);
  applyLayoutMode(state.layoutMode);
  applyNotationMode(state.notationMode);

  const params = new URLSearchParams(location.search);
  const setParam = params.get("set");
  if (setParam) {
    state.setIds = setParam.split(",").map((s) => s.trim()).filter(Boolean);
  }

  $("scroll-speed").value = String(state.scrollSpeed);

  const res = await fetch("./songs.json");
  const data = await res.json();
  state.songs = data.songs || [];

  $("search-input").addEventListener("input", (e) => {
    state.query = e.target.value;
    renderListView();
  });
  $("theme-btn").addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
  $("bars-btn").addEventListener("click", () => applyShowBars(!state.showBars));
  $("wrap-btn").addEventListener("click", () => {
    const idx = LAYOUT_MODES.findIndex((m) => m.id === state.layoutMode);
    const next = LAYOUT_MODES[(idx + 1) % LAYOUT_MODES.length];
    applyLayoutMode(next.id);
    showToast(`排版模式：${next.label}`);
  });
  $("notation-btn").addEventListener("click", () => {
    const idx = NOTATION_MODES.findIndex((m) => m.id === state.notationMode);
    const next = NOTATION_MODES[(idx + 1) % NOTATION_MODES.length];
    applyNotationMode(next.id);
    showToast(`顯示模式：${next.label}`);
  });
  $("fs-btn").addEventListener("click", () => setFullscreen(!state.fullscreen));
  $("fs-exit-btn").addEventListener("click", () => setFullscreen(false));
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && state.fullscreen) {
      document.body.classList.remove("is-fullscreen");
      $("fs-exit-btn").classList.add("hidden");
      $("fs-btn").classList.remove("active");
      state.fullscreen = false;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.fullscreen) setFullscreen(false);
  });

  $("back-btn").addEventListener("click", () => { location.hash = ""; });
  $("wake-btn").addEventListener("click", toggleWakeLock);

  $("capo-minus").addEventListener("click", () => {
    state.capo = (state.capo + 11) % 12;
    renderSongContent();
  });
  $("capo-plus").addEventListener("click", () => {
    state.capo = (state.capo + 1) % 12;
    renderSongContent();
  });
  $("font-minus").addEventListener("click", () => applyFontSize(state.fontSize - 1, true));
  $("font-plus").addEventListener("click", () => applyFontSize(state.fontSize + 1, true));
  $("scroll-btn").addEventListener("click", () => (state.scrolling ? stopAutoScroll() : startAutoScroll()));
  $("scroll-speed").addEventListener("input", (e) => {
    state.scrollSpeed = Number(e.target.value);
    localStorage.setItem("gb_scrollSpeed", String(state.scrollSpeed));
  });
  $("lyrics-sheet").addEventListener("click", (e) => {
    if (state.scrolling || beatPlayer.playing) {
      stopAutoScroll();
      stopBeat();
      return;
    }
    const bar = e.target.closest("[data-bi]");
    if (bar) markBar(Number(bar.dataset.bi));
  });
  $("chord-strip").addEventListener("click", (e) => {
    const card = e.target.closest(".chord-card");
    if (card) playChord(card);
  });
  $("beat-btn").addEventListener("click", () => (beatPlayer.playing ? stopBeat() : startBeat()));
  $("click-btn").addEventListener("click", () => {
    beatPlayer.setMuted(!beatPlayer.muted);
    $("click-btn").classList.toggle("active", !beatPlayer.muted);
    $("click-btn").setAttribute("aria-pressed", String(!beatPlayer.muted));
  });
  // Background tabs throttle timers, which would drop clicks.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopBeat();
  });

  window.addEventListener("hashchange", syncRoute);
  syncRoute();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

init();
