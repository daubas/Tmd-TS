import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tmdRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(tmdRoot, "..");
const worshipDir = process.env.WORSHIP_DIR
  ? path.resolve(process.env.WORSHIP_DIR)
  : path.join(repoRoot, "scores", "worship");
const outDir = path.join(tmdRoot, "web", "public", "guitar");
const distGuitarDir = path.join(tmdRoot, "web", "dist", "guitar");

const { TmdParser, TmdChordProGenerator, TmdSongInspector } = require(
  path.join(tmdRoot, "dist", "index.js")
);

function buildAngelsChorus(startBar) {
  return [
    {
      bar: startBar,
      segments: [
        { chord: "F", text: "榮~~ ", bar: startBar },
        { chord: "Dm7", text: "~~ " },
        { chord: "Gm7", text: "~~ ", bar: startBar + 1 },
        { chord: "C", text: "~~ " },
        { chord: "F", text: "~~ ", bar: startBar + 2 },
        { chord: "Bb", text: "~~ " },
        { chord: "C", text: "耀，榮耀", bar: startBar + 3 },
      ],
    },
    {
      bar: startBar + 4,
      segments: [
        { chord: "F", text: "歸至", bar: startBar + 4 },
        { chord: "Bb", text: "高真" },
        { chord: "F/C", text: "神", bar: startBar + 5 },
        { chord: "C", text: "！" },
      ],
    },
    {
      bar: startBar + 6,
      segments: [
        { chord: "F/A", text: "榮~~ ", bar: startBar + 6 },
        { chord: "D7", text: "~~ " },
        { chord: "Gm7", text: "~~ ", bar: startBar + 7 },
        { chord: "C", text: "~~ " },
        { chord: "F/A", text: "~~ ", bar: startBar + 8 },
        { chord: "Bb", text: "~~ " },
        { chord: "C", text: "耀，榮耀", bar: startBar + 9 },
      ],
    },
    {
      bar: startBar + 10,
      segments: [
        { chord: "F/A", text: "歸至", bar: startBar + 10 },
        { chord: "Bb", text: "高真" },
        { chord: "F/C", text: "神", bar: startBar + 11 },
        { chord: "C7", text: "──" },
        { chord: "F", text: "！", bar: startBar + 12 },
      ],
    },
  ];
}

// Optional curated metadata & display overrides keyed by song id (filename prefix)
const SONG_OVERRIDES = {
  "24": {
    tags: ["聖誕", "經典"],
    defaultCapo: 5,
    totalMeasures: 42,
    strumVerse: "↓  ·  ↓  ↑  ·  ↑  ↓  ↑  (或 T 3 2 1 2 3 指彈)",
    strumChorus: "↓  ·  ↓  ↑  ↓  ↑  ↓  ↑  (長音推進，重拍 1、3)",
    notes: "【副歌第 1 句】與【副歌第 2 句】和弦可互換；C 調裡的 F 可改按 Fmaj7（xx3210）。",
    sections: [
      {
        label: "第一段",
        isChorus: false,
        barStart: 1,
        barEnd: 8,
        lines: [
          {
            bar: 1,
            segments: [
              { chord: "F", text: "天使歌唱", bar: 1 },
              { chord: "C", text: "在高", bar: 2 },
              { chord: "F", text: "天，" },
            ],
          },
          {
            bar: 3,
            segments: [
              { chord: "F", text: "美妙歌聲", bar: 3 },
              { chord: "C", text: "遍平", bar: 4 },
              { chord: "F", text: "原；" },
            ],
          },
          {
            bar: 5,
            segments: [
              { chord: "F", text: "四周山嶺", bar: 5 },
              { chord: "C", text: "發回", bar: 6 },
              { chord: "F", text: "聲，" },
            ],
          },
          {
            bar: 7,
            segments: [
              { chord: "F", text: "響應天使", bar: 7 },
              { chord: "C", text: "歡樂", bar: 8 },
              { chord: "F", text: "音。" },
            ],
          },
        ],
      },
      {
        label: "副歌（×2）",
        isChorus: true,
        barStart: 9,
        barEnd: 21,
        lines: buildAngelsChorus(9),
      },
      {
        label: "第二段",
        isChorus: false,
        barStart: 22,
        barEnd: 29,
        lines: [
          {
            bar: 22,
            segments: [
              { chord: "F", text: "牧人有何", bar: 22 },
              { chord: "C", text: "大喜", bar: 23 },
              { chord: "F", text: "悅，" },
            ],
          },
          {
            bar: 24,
            segments: [
              { chord: "F", text: "快樂歌聲", bar: 24 },
              { chord: "C", text: "不休", bar: 25 },
              { chord: "F", text: "歇？" },
            ],
          },
          {
            bar: 26,
            segments: [
              { chord: "F", text: "有何喜訊", bar: 26 },
              { chord: "C", text: "感心", bar: 27 },
              { chord: "F", text: "弦，" },
            ],
          },
          {
            bar: 28,
            segments: [
              { chord: "F", text: "齊發歌聲", bar: 28 },
              { chord: "C", text: "美難", bar: 29 },
              { chord: "F", text: "言？" },
            ],
          },
        ],
      },
      {
        label: "副歌（×2）",
        isChorus: true,
        barStart: 30,
        barEnd: 42,
        lines: buildAngelsChorus(30),
      },
    ],
  },
  "25": {
    tags: ["讚美", "輕快", "12/27"],
    defaultCapo: 0,
    totalMeasures: 32,
    strumVerse: "↓  ·  ↓  ↑  ·  ↑  ↓  ↑  (♩=150 輕快推進)",
    strumChorus: "↓  ·  ↓  ↑  ↓  ↑  ↓  ↑  (重拍 1、3 強調切分)",
    notes: "弱起 2 拍「揚聲」；原譜 1=F 已依新生命影片轉寫為 C 調（可與 #03《榮耀神羔羊》同調銜接）。新生命精簡版和弦：Verse C | Am | Dm7 | G（×2）、Pre-Chorus Em | Am | Dm7 | G | Em Am | Dm G | C | C、Chorus Dm G | C Am | Dm G | C | Dm G | C G/B Am G | Dm G | C。",
    sections: [
      {
        label: "主歌",
        isChorus: false,
        barStart: 1,
        barEnd: 15,
        lines: [
          {
            bar: 1,
            segments: [
              { chord: "", text: "揚聲 " },
              { chord: "C", text: "歡呼 ", bar: 1 },
              { chord: "C/E", text: "讚美 ", bar: 2 },
              { chord: "F", text: "稱頌我的 ", bar: 3 },
              { chord: "G", text: "王，", bar: 4 },
            ],
          },
          {
            bar: 5,
            segments: [
              { chord: "", text: "高聲 " },
              { chord: "C", text: "頌揚 ", bar: 5 },
              { chord: "C/E", text: "歡唱 ", bar: 6 },
              { chord: "F", text: "哈利路亞", bar: 7 },
              { chord: "G", text: "，", bar: 8 },
            ],
          },
          {
            bar: 9,
            segments: [
              { chord: "", text: "來到 " },
              { chord: "E", text: "主寶 ", bar: 9 },
              { chord: "Am", text: "座前 ", bar: 10 },
              { chord: "Dm", text: "尊崇讚美祂", bar: 11 },
              { chord: "G", text: "，", bar: 12 },
            ],
          },
          {
            bar: 13,
            segments: [
              { chord: "", text: "我們 " },
              { chord: "C/E", text: "歡呼 ", bar: 13 },
              { chord: "F", text: "喜樂來 " },
              { chord: "G", text: "到神的面 ", bar: 14 },
              { chord: "C", text: "前。", bar: 15 },
            ],
          },
        ],
      },
      {
        label: "副歌",
        isChorus: true,
        barStart: 16,
        barEnd: 31,
        lines: [
          {
            bar: 16,
            segments: [
              { chord: "C", text: "你是創造 ", bar: 16 },
              { chord: "F", text: "主，", bar: 17 },
              { chord: "G/F", text: "你施行拯 ", bar: 18 },
              { chord: "Em", text: "救，", bar: 19 },
            ],
          },
          {
            bar: 20,
            segments: [
              { chord: "Am", text: "你已救贖 ", bar: 20 },
              { chord: "Dm", text: "我，你是主 ", bar: 21 },
              { chord: "F/G", text: "最大的醫 ", bar: 22 },
              { chord: "Gm", text: "生。", bar: 23 },
            ],
          },
          {
            bar: 24,
            segments: [
              { chord: "C", text: "你是豐盛 ", bar: 24 },
              { chord: "F", text: "之主，", bar: 25 },
              { chord: "G/F", text: "你是我的 ", bar: 26 },
              { chord: "Em", text: "牧者引領 ", bar: 27 },
            ],
          },
          {
            bar: 28,
            segments: [
              { chord: "Am", text: "我，耶穌 ", bar: 28 },
              { chord: "Dm", text: "我", bar: 29 },
              { chord: "C/E", text: "─ " },
              { chord: "F", text: "君 " },
              { chord: "G", text: "王，我讚美 ", bar: 30 },
              { chord: "C", text: "你。", bar: 31 },
            ],
          },
        ],
      },
    ],
  },
};

function cleanLyricSpacing(str) {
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

function parseChordProToSections(choText, timingSections) {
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
          rawName: v,
          label: sectionLabel(v),
          isChorus: /chorus|副歌/i.test(v),
          lines: [],
        };
        sections.push(current);
      }
      continue;
    }

    if (!current) {
      current = { rawName: "section", label: "樂段", isChorus: false, lines: [] };
      sections.push(current);
    }

    const segs = parseChordProLine(line);
    if (segs.length > 0) {
      current.lines.push({ bar: null, segments: segs });
    }
  }

  const nonEmpty = sections.filter((s) => s.lines.length > 0);
  // Attach real measure numbers from TmdSongInspector when available
  nonEmpty.forEach((sec, idx) => {
    const ts = timingSections[idx];
    if (ts && ts.startMeasure && ts.measures) {
      sec.barStart = ts.startMeasure;
      sec.barEnd = ts.startMeasure + ts.measures - 1;
      const lineCount = sec.lines.length;
      const step = ts.measures / lineCount;
      sec.lines.forEach((ln, li) => {
        ln.bar = ts.startMeasure + Math.floor(li * step);
      });
    }
    delete sec.rawName;
  });

  return nonEmpty;
}

function extractChords(sections) {
  const seen = new Set();
  const list = [];
  for (const sec of sections) {
    for (const line of sec.lines) {
      const segs = Array.isArray(line) ? line : line.segments || [];
      for (const seg of segs) {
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
      let timing = { totalMeasures: 0, sections: [] };
      try {
        timing = TmdSongInspector.inspect(sheet).timing || timing;
      } catch {
        // Fallback if a score cannot run timing inspector
      }

      const keyMatch = cho.match(/^\{key:\s*([^}]+)\}/m);
      const timeMatch = cho.match(/^\{time:\s*([^}]+)\}/m);
      const tempoMatch = cho.match(/^\{tempo:\s*([^}]+)\}/m);

      const override = SONG_OVERRIDES[id] || {};
      const key = keyMatch ? keyMatch[1].trim() : sheet.declaredKey || "C";
      const timeSig = timeMatch ? timeMatch[1].trim() : "4/4";
      const bpm = tempoMatch ? Number(tempoMatch[1].trim()) : Math.round(sheet.speed || 80);
      const sections = override.sections || parseChordProToSections(cho, timing.sections || []);
      const chords = extractChords(sections);

      songs.push({
        id,
        title: sheet.name || fallbackTitle,
        key,
        timeSig,
        bpm,
        totalMeasures: override.totalMeasures ?? timing.totalMeasures ?? 0,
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
