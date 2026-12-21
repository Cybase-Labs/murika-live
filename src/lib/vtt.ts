export type VttCue = {
  start: number;
  end: number;
  text: string;
};

export function normalizeCaptionsToVtt(
  raw: string,
  fileName = "",
): string {
  let content = String(raw || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const isSrt = /\.srt$/i.test(fileName) || (!/^\s*WEBVTT/i.test(content) && /-->/.test(content));

  if (isSrt) {
    content = content
      .replace(/^\d+\s*\n(?=\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->)/gm, "")
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
    if (!/^\s*WEBVTT/i.test(content)) {
      content = `WEBVTT\n\n${content.trimStart()}`;
    }
  } else if (!/^\s*WEBVTT/i.test(content)) {
    content = `WEBVTT\n\n${content.trimStart()}`;
  }

  return content.trim();
}

function parseTimestamp(value: string) {
  const match = value
    .trim()
    .match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/);

  if (!match) return NaN;

  const [, hours = "0", minutes, seconds, millis = "0"] = match;
  return (
    Number(hours) * 3600 +
    Number(minutes) * 60 +
    Number(seconds) +
    Number(millis.padEnd(3, "0")) / 1000
  );
}

function stripCueMarkup(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export function parseVttCues(vtt?: string | null): VttCue[] {
  if (!vtt || !vtt.trim()) return [];

  const blocks = vtt
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/);

  const cues: VttCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (!lines.length) continue;

    const timingIndex = lines.findIndex((line) => line.includes("-->"));
    if (timingIndex === -1) continue;

    const [rawStart, rawEnd] = lines[timingIndex].split("-->");
    const start = parseTimestamp(rawStart || "");
    const end = parseTimestamp((rawEnd || "").split(/\s+/)[0] || "");

    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;

    const text = stripCueMarkup(lines.slice(timingIndex + 1).join("\n"));
    if (!text) continue;

    cues.push({ start, end, text });
  }

  return cues.sort((a, b) => a.start - b.start);
}

export function findVttCueAt(cues: VttCue[], time: number) {
  if (!cues.length || !Number.isFinite(time)) return null;

  let low = 0;
  let high = cues.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const cue = cues[mid];

    if (time < cue.start) {
      high = mid - 1;
    } else if (time > cue.end) {
      low = mid + 1;
    } else {
      return cue;
    }
  }

  return null;
}
