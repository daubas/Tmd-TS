import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tmdRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(tmdRoot, "..");
const worshipDir = path.join(repoRoot, "scores", "worship");
const outDir = path.join(tmdRoot, "web", "public", "guitar");
const distGuitarDir = path.join(tmdRoot, "web", "dist", "guitar");

const { TmdParser, TmdChordProGenerator } = require(path.join(tmdRoot, "dist", "index.js"));

// Optional curated metadata & display overrides keyed by song id (filename prefix)
const SONG_OVERRIDES = {
  "24": {
    tags: ["聖誕", "經典"],
    defaultCapo: 5,
    strumVerse: "↓  ·  ↓  ↑  ·  ↑  ↓  ↑  (或 T 3 2 1 2 3 指彈)",
    strumChorus: "↓  ·  ↓  ↑  ↓  ↑  ↓  ↑  (長音推進，重拍 1、3)",
    notes: "【副歌第 1 句】與【副歌第 2 句】和弦可互換；C 調裡的 F 可改按 Fmaj7（xx3210）。",
    sections: [
      {
        label: "第一段",
        isChorus: false,
        lines: [
          [
            { chord: "F", text: "天使歌唱" },
            { chord: "C", text: "在高" },
            { chord: "F", text: "天，　" },
            { chord: "F", text: "美妙歌聲" },
            { chord: "C", text: "遍平" },
            { chord: "F", text: "原；" },
          ],
          [
            { chord: "F", text: "四周山嶺" },
            { chord: "C", text: "發回" },
            { chord: "F", text: "聲，　" },
            { chord: "F", text: "響應天使" },
            { chord: "C", text: "歡樂" },
            { chord: "F", text: "音。" },
          ],
        ],
      },
      {
        label: "副歌（×2）",
        isChorus: true,
        lines: [
          [
            { chord: "F", text: "榮~~ " },
            { chord: "Dm7", text: "~~ " },
            { chord: "Gm7", text: "~~ " },
            { chord: "C", text: "~~ " },
            { chord: "F", text: "~~ " },
            { chord: "Bb", text: "~~ " },
            { chord: "C", text: "耀，榮耀" },
          ],
          [
            { chord: "F", text: "歸至" },
            { chord: "Bb", text: "高真" },
            { chord: "F/C", text: "神" },
            { chord: "C", text: "！" },
          ],
          [
            { chord: "F/A", text: "榮~~ " },
            { chord: "D7", text: "~~ " },
            { chord: "Gm7", text: "~~ " },
            { chord: "C", text: "~~ " },
            { chord: "F/A", text: "~~ " },
            { chord: "Bb", text: "~~ " },
            { chord: "C", text: "耀，榮耀" },
          ],
          [
            { chord: "F/A", text: "歸至" },
            { chord: "Bb", text: "高真" },
            { chord: "F/C", text: "神" },
            { chord: "C7", text: "──" },
            { chord: "F", text: "！" },
          ],
        ],
      },
      {
        label: "第二段",
        isChorus: false,
        lines: [
          [
            { chord: "F", text: "牧人有何" },
            { chord: "C", text: "大喜" },
            { chord: "F", text: "悅，　" },
            { chord: "F", text: "快樂歌聲" },
            { chord: "C", text: "不休" },
            { chord: "F", text: "歇？" },
          ],
          [
            { chord: "F", text: "有何喜訊" },
            { chord: "C", text: "感心" },
            { chord: "F", text: "弦，　" },
            { chord: "F", text: "齊發歌聲" },
            { chord: "C", text: "美難" },
            { chord: "F", text: "言？" },
          ],
        ],
      },
      {
        label: "副歌（×2）",
        isChorus: true,
        lines: [
          [
            { chord: "F", text: "榮~~ " },
            { chord: "Dm7", text: "~~ " },
            { chord: "Gm7", text: "~~ " },
            { chord: "C", text: "~~ " },
            { chord: "F", text: "~~ " },
            { chord: "Bb", text: "~~ " },
            { chord: "C", text: "耀，榮耀" },
          ],
          [
            { chord: "F", text: "歸至" },
            { chord: "Bb", text: "高真" },
            { chord: "F/C", text: "神" },
            { chord: "C", text: "！" },
          ],
          [
            { chord: "F/A", text: "榮~~ " },
            { chord: "D7", text: "~~ " },
            { chord: "Gm7", text: "~~ " },
            { chord: "C", text: "~~ " },
            { chord: "F/A", text: "~~ " },
            { chord: "Bb", text: "~~ " },
            { chord: "C", text: "耀，榮耀" },
          ],
          [
            { chord: "F/A", text: "歸至" },
            { chord: "Bb", text: "高真" },
            { chord: "F/C", text: "神" },
            { chord: "C7", text: "──" },
            { chord: "F", text: "！" },
          ],
        ],
      },
    ],
  },
};

function cleanLyricSpacing(str) {
  // Remove spaces strictly between CJK characters while keeping English word spacing
  return str
    .replace(/([\u4e00-\u9fff\u3000-\u303f\uff00-\uffef])\s+(?=[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef])/g, "$1")
    .replace(/\s+\|/g, " |")
    .replace(/\|\s+/g, "| ");
}

function parseChordProLine(line) {
  const segments = [];
  const regex = /\[([^\]]+)\]/g;
  let lastIdx = 0;
  let currentChord = "";
  let match;

  while ((match = regex.exec(line)) !== null) {
    const textChunk = line.slice(lastIdx, match.index);
    if (textChunk.length > 0 || currentChord) {
      segments.push({ chord: currentChord, text: cleanLyricSpacing(textChunk) });
    }
    currentChord = match[1].trim();
    lastIdx = regex.lastIndex;
  }

  const tail = line.slice(lastIdx);
  if (tail.length > 0 || currentChord) {
    segments.push({ chord: currentChord, text: cleanLyricSpacing(tail) });
  }

  return segments.filter((s) => s.chord || s.text.trim().length > 0);
}

function sectionLabel(rawName) {
  const map = {
    intro: "前奏",
    verse: "主歌",
    verse1: "主歌 1",
    verse2: "主歌 2",
    verse3: "主歌 3",
    prechorus: "導歌",
    chorus: "副歌",
    chorus1: "副歌 1",
    chorus2: "副歌 2",
    bridge: "橋段",
    outro: "尾奏",
    ending: "結尾",
    coda: "尾聲",
    interlude: "間奏",
    tag: "Tag",
  };
  const key = rawName.toLowerCase().trim();
  return map[key] || rawName;
}

function recommendCapo(keyStr) {
  const map = {
    F: 5,
    "F#": 6,
    Gb: 6,
    Ab: 1,
    "G#": 1,
    Bb: 3,
    "A#": 3,
    Eb: 3,
    "D#": 3,
    Db: 1,
    "C#": 1,
    B: 2,
  };
  const root = (keyStr || "C").replace(/m$/i, "").trim();
  return map[root] ?? 0;
}

function parseChordProToSections(choText) {
  const lines = choText.split(/\r?\n/);
  const sections = [];
  let current = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const dir = line.match(/^\{([^:}]+):\s*(.*)\}$/);
    if (dir) {
      const k = dir[1].toLowerCase().trim();
      const v = dir[2].trim();
      if (k === "comment" || k === "c") {
        current = {
          label: sectionLabel(v),
          isChorus: /chorus|副歌/i.test(v),
          lines: [],
        };
        sections.push(current);
      }
      continue;
    }

    if (!current) {
      current = { label: "樂段", isChorus: false, lines: [] };
      sections.push(current);
    }

    const segs = parseChordProLine(line);
    if (segs.length > 0) {
      current.lines.push(segs);
    }
  }

  return sections.filter((s) => s.lines.length > 0);
}

function extractChords(sections) {
  const seen = new Set();
  const list = [];
  for (const sec of sections) {
    for (const line of sec.lines) {
      for (const seg of line) {
        if (seg.chord && !seen.has(seg.chord)) {
          seen.add(seg.chord);
          list.push(seg.chord);
        }
      }
    }
  }
  return list;
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });

  const files = fs
    .readdirSync(worshipDir)
    .filter((f) => f.endsWith(".tmd"))
    .sort((a, b) => a.localeCompare(b, "zh-Hant", { numeric: true }));

  const songs = [];
  const errors = [];

  for (const file of files) {
    const fullPath = path.join(worshipDir, file);
    const idMatch = file.match(/^(\d+)-/);
    const id = idMatch ? idMatch[1] : path.basename(file, ".tmd");
    const fallbackTitle = path.basename(file, ".tmd").replace(/^\d+-/, "");

    try {
      const raw = fs.readFileSync(fullPath, "utf8");
      const sheet = TmdParser.parse(raw);
      const cho = TmdChordProGenerator.generateChordPro(sheet, { measuresPerLine: 4 });

      const keyMatch = cho.match(/^\{key:\s*([^}]+)\}/m);
      const timeMatch = cho.match(/^\{time:\s*([^}]+)\}/m);
      const tempoMatch = cho.match(/^\{tempo:\s*([^}]+)\}/m);

      const override = SONG_OVERRIDES[id] || {};
      const key = (keyMatch ? keyMatch[1].trim() : sheet.declaredKey || "C");
      const timeSig = timeMatch ? timeMatch[1].trim() : "4/4";
      const bpm = tempoMatch ? Number(tempoMatch[1].trim()) : Math.round(sheet.speed || 80);
      const sections = override.sections || parseChordProToSections(cho);
      const chords = extractChords(sections);

      songs.push({
        id,
        title: sheet.name || fallbackTitle,
        key,
        timeSig,
        bpm,
        defaultCapo: override.defaultCapo ?? recommendCapo(key),
        tags: override.tags || ["敬拜"],
        strumVerse: override.strumVerse || (timeSig === "3/4" ? "↓  ·  ↓ ↑  ↓ ↑" : "↓  ·  ↓ ↑  · ↑ ↓ ↑"),
        strumChorus: override.strumChorus || (timeSig === "3/4" ? "↓  ·  ↓ ↑  ↓ ↑" : "↓  ·  ↓ ↑  ↓ ↑ ↓ ↑"),
        notes: override.notes || "",
        sourceFile: `scores/worship/${file}`,
        chords,
        sections,
      });
    } catch (err) {
      errors.push({ file, error: err.message });
    }
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    source: "Tmd-TS feat/guitar-mode (scores/worship/*.tmd)",
    count: songs.length,
    songs,
  };

  const jsonPath = path.join(outDir, "songs.json");
  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2), "utf8");

  if (fs.existsSync(path.dirname(distGuitarDir))) {
    fs.mkdirSync(distGuitarDir, { recursive: true });
    fs.writeFileSync(path.join(distGuitarDir, "songs.json"), JSON.stringify(payload, null, 2), "utf8");
  }

  console.log(`Built ${songs.length} songs -> ${jsonPath}`);
  if (errors.length > 0) {
    console.error("Errors:", errors);
    process.exitCode = 1;
  }
}

main();
