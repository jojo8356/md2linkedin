import { describe, it, expect } from "vitest";
import { mdToLinkedIn } from "./convert";

describe("mdToLinkedIn", () => {
  it("converts bold text", () => {
    const result = mdToLinkedIn("**hello**");
    expect(result).not.toBe("**hello**");
    expect(result).not.toContain("**");
    // Should contain Unicode bold characters
    expect(result.length).toBeGreaterThan(0);
  });

  it("converts italic text", () => {
    const result = mdToLinkedIn("*hello*");
    expect(result).not.toBe("*hello*");
    expect(result).not.toContain("*");
  });

  it("converts headings to bold", () => {
    const result = mdToLinkedIn("# My Title");
    expect(result).not.toContain("#");
    expect(result.length).toBeGreaterThan(0);
  });

  it("converts unordered lists to bullet points", () => {
    const result = mdToLinkedIn("- item one\n- item two");
    expect(result).toContain("•");
    expect(result).toContain("item one");
    expect(result).toContain("item two");
  });

  it("converts ordered lists", () => {
    const result = mdToLinkedIn("1. first\n2. second");
    expect(result).toContain("1.");
    expect(result).toContain("2.");
  });

  it("converts blockquotes", () => {
    const result = mdToLinkedIn("> some quote");
    expect(result).toContain("▎");
    expect(result).toContain("some quote");
  });

  it("converts links to text (url) format", () => {
    const result = mdToLinkedIn("[click here](https://example.com)");
    expect(result).toContain("click here");
    expect(result).toContain("(https://example.com)");
  });

  it("converts horizontal rules", () => {
    const result = mdToLinkedIn("---");
    expect(result).toContain("─");
  });

  it("preserves code blocks as plain text", () => {
    const result = mdToLinkedIn("```\nconst x = 1;\n```");
    expect(result).toContain("const x = 1;");
  });

  it("cleans up multiple empty lines", () => {
    const result = mdToLinkedIn("line1\n\n\n\n\nline2");
    const emptyLines = result.split("\n").filter((l) => l === "").length;
    expect(emptyLines).toBeLessThanOrEqual(2);
  });

  it("trims leading and trailing whitespace", () => {
    const result = mdToLinkedIn("\n\nhello\n\n");
    expect(result).toBe("hello");
  });

  it("handles empty input", () => {
    const result = mdToLinkedIn("");
    expect(result).toBe("");
  });

  it("handles multiline markdown document", () => {
    const md = `# Title

Some paragraph with **bold** and *italic*.

- item 1
- item 2

> A quote

---

End.`;
    const result = mdToLinkedIn(md);
    expect(result).toContain("•");
    expect(result).toContain("▎");
    expect(result).toContain("─");
    expect(result).toContain("End.");
  });
});
