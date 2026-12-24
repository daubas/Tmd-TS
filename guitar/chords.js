// Chord names, transposition and guitar fingerings.
const CHROMATIC_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const CHROMATIC_FLAT  = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
export const NOTE_TO_SEMI = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5,
  "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

// Standard 6-string guitar chord shapes [E6, A5, D4, G3, B2, e1], -1 = mute, 0 = open
export const SHAPES = {
  C:    { frets: [-1, 3, 2, 0, 1, 0], base: 1 },
  D:    { frets: [-1, -1, 0, 2, 3, 2], base: 1 },
  E:    { frets: [0, 2, 2, 1, 0, 0], base: 1 },
  F:    { frets: [1, 3, 3, 2, 1, 1], base: 1, barre: 1 },
  G:    { frets: [3, 2, 0, 0, 0, 3], base: 1 },
  A:    { frets: [-1, 0, 2, 2, 2, 0], base: 1 },
  B:    { frets: [-1, 2, 4, 4, 4, 2], base: 2, barre: 2 },
  Bb:   { frets: [-1, 1, 3, 3, 3, 1], base: 1, barre: 1 },
  Eb:   { frets: [-1, -1, 1, 3, 4, 3], base: 1 },
  Ab:   { frets: [4, 6, 6, 5, 4, 4], base: 4, barre: 4 },
  Db:   { frets: [-1, 4, 6, 6, 6, 4], base: 4, barre: 4 },
  "F#": { frets: [2, 4, 4, 3, 2, 2], base: 2, barre: 2 },
  Gb:   { frets: [2, 4, 4, 3, 2, 2], base: 2, barre: 2 },
  "C#": { frets: [-1, 4, 6, 6, 6, 4], base: 4, barre: 4 },
  "G#": { frets: [4, 6, 6, 5, 4, 4], base: 4, barre: 4 },
  "D#": { frets: [-1, -1, 1, 3, 4, 3], base: 1 },
  "A#": { frets: [-1, 1, 3, 3, 3, 1], base: 1, barre: 1 },

  Am:   { frets: [-1, 0, 2, 2, 1, 0], base: 1 },
  Bm:   { frets: [-1, 2, 4, 4, 3, 2], base: 2, barre: 2 },
  Cm:   { frets: [-1, 3, 5, 5, 4, 3], base: 3, barre: 3 },
  Dm:   { frets: [-1, -1, 0, 2, 3, 1], base: 1 },
  Em:   { frets: [0, 2, 2, 0, 0, 0], base: 1 },
  Fm:   { frets: [1, 3, 3, 1, 1, 1], base: 1, barre: 1 },
  Gm:   { frets: [3, 5, 5, 3, 3, 3], base: 3, barre: 3 },
  "F#m":{ frets: [2, 4, 4, 2, 2, 2], base: 2, barre: 2 },
  "C#m":{ frets: [-1, 4, 6, 6, 5, 4], base: 4, barre: 4 },
  "G#m":{ frets: [4, 6, 6, 4, 4, 4], base: 4, barre: 4 },
  Bbm:  { frets: [-1, 1, 3, 3, 2, 1], base: 1, barre: 1 },

  C7:   { frets: [-1, 3, 2, 3, 1, 0], base: 1 },
  D7:   { frets: [-1, -1, 0, 2, 1, 2], base: 1 },
  E7:   { frets: [0, 2, 0, 1, 0, 0], base: 1 },
  G7:   { frets: [3, 2, 0, 0, 0, 1], base: 1 },
  A7:   { frets: [-1, 0, 2, 0, 2, 0], base: 1 },
  B7:   { frets: [-1, 2, 1, 2, 0, 2], base: 1 },
  Am7:  { frets: [-1, 0, 2, 0, 1, 0], base: 1 },
  Bm7:  { frets: [-1, 2, 4, 2, 3, 2], base: 2, barre: 2 },
  Dm7:  { frets: [-1, -1, 0, 2, 1, 1], base: 1 },
  Em7:  { frets: [0, 2, 0, 0, 0, 0], base: 1 },
  Gm7:  { frets: [3, 5, 3, 3, 3, 3], base: 3, barre: 3 },
  Fmaj7:{ frets: [-1, -1, 3, 2, 1, 0], base: 1 },
  Cmaj7:{ frets: [-1, 3, 2, 0, 0, 0], base: 1 },
  Gmaj7:{ frets: [3, 2, 0, 0, 0, 2], base: 1 },
  Dmaj7:{ frets: [-1, -1, 0, 2, 2, 2], base: 1 },

  Csus:  { frets: [-1, 3, 3, 0, 1, 1], base: 1 },
  Csus4: { frets: [-1, 3, 3, 0, 1, 1], base: 1 },
  Dsus4: { frets: [-1, -1, 0, 2, 3, 3], base: 1 },
  Gsus4: { frets: [3, 3, 0, 0, 1, 3], base: 1 },
  Asus4: { frets: [-1, 0, 2, 2, 3, 0], base: 1 },
  Cadd9: { frets: [-1, 3, 2, 0, 3, 0], base: 1 },
  Dadd9: { frets: [-1, 5, 4, 2, 5, 2], base: 2 },
  Eadd9: { frets: [0, 2, 2, 1, 0, 2], base: 1 },
  Fadd9: { frets: [-1, -1, 3, 2, 1, 3], base: 1 },
  Gadd9: { frets: [3, -1, 0, 2, 0, 3], base: 1 },
  Aadd9: { frets: [-1, 0, 2, 4, 2, 0], base: 1 },
  "C/E": { frets: [0, 3, 2, 0, 1, 0], base: 1 },
  "C/G": { frets: [3, 3, 2, 0, 1, 0], base: 1 },
  "G/B": { frets: [-1, 2, 0, 0, 3, 3], base: 1 },
  "G/F": { frets: [1, -1, 0, 0, 0, 3], base: 1 },
  "D/F#":{ frets: [2, -1, 0, 2, 3, 2], base: 1 },
  "D/A": { frets: [-1, 0, 0, 2, 3, 2], base: 1 },
  "F/A": { frets: [-1, 0, 3, 2, 1, 1], base: 1 },
  "F/C": { frets: [-1, 3, 3, 2, 1, 1], base: 1 },
};

function transposeNote(note, semitones, preferFlat) {
  const idx = NOTE_TO_SEMI[note];
  if (idx === undefined) return note;
  const next = (idx + (semitones % 12) + 12) % 12;
  return preferFlat ? CHROMATIC_FLAT[next] : CHROMATIC_SHARP[next];
}

function shouldUseFlat(keyStr) {
  return /^(F|Bb|Eb|Ab|Db|Gb|Dm|Gm|Cm|Fm)/i.test(keyStr || "");
}

export function transposeChord(chord, semitones, targetKey) {
  if (!chord || semitones === 0) return chord;
  const preferFlat = shouldUseFlat(targetKey);
  return chord
    .split("/")
    .map((part) => {
      const m = part.match(/^([A-G][#b]?)(.*)$/);
      if (!m) return part;
      return transposeNote(m[1], semitones, preferFlat) + m[2];
    })
    .join("/");
}

// Movable forms, as fret offsets from the root on the low E or A string.
const BARRE_FORMS = {
  "": { e: [0, 2, 2, 1, 0, 0], a: [-1, 0, 2, 2, 2, 0] },
  m: { e: [0, 2, 2, 0, 0, 0], a: [-1, 0, 2, 2, 1, 0] },
  7: { e: [0, 2, 0, 1, 0, 0], a: [-1, 0, 2, 0, 2, 0] },
  m7: { e: [0, 2, 0, 0, 0, 0], a: [-1, 0, 2, 0, 1, 0] },
  maj7: { e: [0, 2, 1, 1, 0, 0], a: [-1, 0, 2, 1, 2, 0] },
  sus4: { e: [0, 2, 2, 2, 0, 0], a: [-1, 0, 2, 2, 3, 0] },
};

function barreShape(chord) {
  const m = chord.match(/^([A-G][#b]?)(maj7|sus4|m7|m|7|)$/);
  if (!m) return null;
  const root = NOTE_TO_SEMI[m[1]];
  const onE = (root - 4 + 12) % 12;
  const onA = (root - 9 + 12) % 12;
  const fret = Math.min(onE, onA);
  const form = BARRE_FORMS[m[2]][onE <= onA ? "e" : "a"];
  return { frets: form.map((f) => (f < 0 ? -1 : f + fret)), base: Math.max(1, fret), ...(fret > 0 ? { barre: fret } : {}) };
}

/** Finds a fingering, simplifying the bass and then the extensions when there is no exact one. */
export function shapeForChord(chord) {
  const base = chord.split("/")[0];
  const [, root, quality] = base.match(/^([A-G][#b]?)(.*)$/) || [];
  if (!root) return null;
  const minor = /^(m(?!aj)|dim)/.test(quality) ? "m" : "";
  const candidates = [chord, base, base.replace(/(add)?2$/, "add9").replace(/sus$/, "sus4"), root + minor];
  for (const name of candidates) {
    const shape = SHAPES[name] || barreShape(name);
    if (shape) return shape;
  }
  return null;
}
