// Unicode character maps for bold and italic text
const BOLD_MAP: Record<string, string> = {};
const ITALIC_MAP: Record<string, string> = {};

// Mathematical Sans-Serif Bold: U+1D5D4 (A) to U+1D607 (z), U+1D7EC (0) to U+1D7F5 (9)
const BOLD_UPPER_START = 0x1d5d4;
const BOLD_LOWER_START = 0x1d5ee;
const BOLD_DIGIT_START = 0x1d7ec;

// Mathematical Sans-Serif Italic: U+1D608 (A) to U+1D63B (z)
const ITALIC_UPPER_START = 0x1d608;
const ITALIC_LOWER_START = 0x1d622;

for (let i = 0; i < 26; i++) {
  const upper = String.fromCharCode(65 + i);
  const lower = String.fromCharCode(97 + i);
  BOLD_MAP[upper] = String.fromCodePoint(BOLD_UPPER_START + i);
  BOLD_MAP[lower] = String.fromCodePoint(BOLD_LOWER_START + i);
  ITALIC_MAP[upper] = String.fromCodePoint(ITALIC_UPPER_START + i);
  ITALIC_MAP[lower] = String.fromCodePoint(ITALIC_LOWER_START + i);
}
for (let i = 0; i < 10; i++) {
  BOLD_MAP[String(i)] = String.fromCodePoint(BOLD_DIGIT_START + i);
}

function toBold(text: string): string {
  return [...text].map((ch) => BOLD_MAP[ch] ?? ch).join("");
}

function toItalic(text: string): string {
  return [...text].map((ch) => ITALIC_MAP[ch] ?? ch).join("");
}

/** Convert inline markdown formatting to Unicode equivalents */
function convertInline(line: string): string {
  // Bold+Italic ***text*** or ___text___
  line = line.replace(/(\*{3}|_{3})(.+?)\1/g, (_, __, content) =>
    toBold(content)
  );

  // Bold **text** or __text__
  line = line.replace(/(\*{2}|_{2})(.+?)\1/g, (_, __, content) =>
    toBold(content)
  );

  // Italic *text* or _text_
  line = line.replace(/(?<!\w)(\*|_)(?!\s)(.+?)(?<!\s)\1(?!\w)/g, (_, __, content) =>
    toItalic(content)
  );

  // Inline code `text` — keep as-is
  // (no transformation needed)

  // Links [text](url) → text (url)
  line = line.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");

  return line;
}

/** Convert a full Markdown string to Unicode-formatted text for LinkedIn */
export function mdToLinkedIn(md: string): string {
  const lines = md.split("\n");
  const output: string[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code blocks
    if (line.trimStart().startsWith("```")) {
      if (inCodeBlock) {
        output.push(codeBuffer.join("\n"));
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Empty line
    if (line.trim() === "") {
      if (inList) {
        inList = false;
      }
      output.push("");
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|_{3,}|\*{3,})$/.test(line.trim())) {
      output.push("─────────────────");
      continue;
    }

    // Headings → bold Unicode
    const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headingMatch) {
      output.push(toBold(headingMatch[2]));
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)/);
    if (ulMatch) {
      const indent = "  ".repeat(Math.floor(ulMatch[1].length / 2));
      output.push(`${indent}• ${convertInline(ulMatch[2])}`);
      inList = true;
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.*)/);
    if (olMatch) {
      const indent = "  ".repeat(Math.floor(olMatch[1].length / 2));
      output.push(`${indent}${olMatch[2]}. ${convertInline(olMatch[3])}`);
      inList = true;
      continue;
    }

    // Blockquote
    const bqMatch = line.match(/^>\s?(.*)/);
    if (bqMatch) {
      output.push(`▎ ${convertInline(bqMatch[1])}`);
      continue;
    }

    // Regular paragraph
    output.push(convertInline(line));
  }

  // Clean up multiple empty lines
  return output
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
