import { describe, it, expect, beforeEach, vi } from "vitest";

function setupDOM() {
  document.body.innerHTML = `
    <div class="container">
      <h1>MD → LinkedIn</h1>
      <textarea id="md-input" placeholder="Colle ton Markdown ici..."></textarea>
      <div id="drop-zone">Glisse un fichier .md ici</div>
      <div class="actions">
        <span id="char-count">0 / 3000</span>
        <button id="btn-insert">Insérer dans LinkedIn</button>
      </div>
      <div id="status" class="status" hidden></div>
      <details>
        <summary>Prévisualiser</summary>
        <pre id="preview"></pre>
      </details>
    </div>
  `;
}

function createDropEvent(type: string, file?: File) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  if (file) {
    Object.defineProperty(event, "dataTransfer", {
      value: { files: [file] },
    });
  }
  // Add preventDefault mock
  event.preventDefault = vi.fn();
  return event;
}

// Mock chrome API
vi.stubGlobal("chrome", {
  tabs: {
    query: vi.fn(),
    sendMessage: vi.fn(),
  },
  scripting: {
    executeScript: vi.fn(),
  },
});

describe("popup", () => {
  beforeEach(async () => {
    vi.resetModules();
    setupDOM();
    await import("./popup");
  });

  describe("drag & drop file upload", () => {
    it("drop zone element exists", () => {
      const dropZone = document.getElementById("drop-zone");
      expect(dropZone).not.toBeNull();
    });

    it("adds dragover class on dragover", () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      const event = createDropEvent("dragover");
      dropZone.dispatchEvent(event);
      expect(dropZone.classList.contains("dragover")).toBe(true);
    });

    it("removes dragover class on dragleave", () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      dropZone.classList.add("dragover");
      dropZone.dispatchEvent(new Event("dragleave"));
      expect(dropZone.classList.contains("dragover")).toBe(false);
    });

    it("loads file content into textarea on drop", async () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      const textarea = document.getElementById(
        "md-input"
      ) as HTMLTextAreaElement;
      const charCount = document.getElementById(
        "char-count"
      ) as HTMLSpanElement;

      const mdContent = "# Hello World\n\nThis is a **test**.";
      const file = new File([mdContent], "test.md", {
        type: "text/markdown",
      });

      dropZone.dispatchEvent(createDropEvent("drop", file));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(textarea.value).toBe(mdContent);
      expect(charCount.textContent).not.toBe("0 / 3000");
    });

    it("shows success status after file drop", async () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      const status = document.getElementById("status") as HTMLDivElement;

      const file = new File(["# Test"], "readme.md", {
        type: "text/markdown",
      });

      dropZone.dispatchEvent(createDropEvent("drop", file));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(status.hidden).toBe(false);
      expect(status.textContent).toContain("readme.md");
      expect(status.className).toContain("success");
    });

    it("updates preview after file drop", async () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      const preview = document.getElementById("preview") as HTMLPreElement;

      const file = new File(["**bold text**"], "test.md", {
        type: "text/markdown",
      });

      dropZone.dispatchEvent(createDropEvent("drop", file));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(preview.textContent).not.toBe("");
      expect(preview.textContent).not.toContain("**");
    });

    it("removes dragover class after drop", async () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      dropZone.classList.add("dragover");

      const file = new File(["test"], "test.md", { type: "text/markdown" });
      dropZone.dispatchEvent(createDropEvent("drop", file));

      expect(dropZone.classList.contains("dragover")).toBe(false);
    });

    it("does nothing when drop has no files", () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      const textarea = document.getElementById(
        "md-input"
      ) as HTMLTextAreaElement;

      const event = new Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", {
        value: { files: [] },
      });
      event.preventDefault = vi.fn();
      dropZone.dispatchEvent(event);

      expect(textarea.value).toBe("");
    });

    it("handles large markdown files", async () => {
      const dropZone = document.getElementById("drop-zone") as HTMLDivElement;
      const textarea = document.getElementById(
        "md-input"
      ) as HTMLTextAreaElement;
      const charCount = document.getElementById(
        "char-count"
      ) as HTMLSpanElement;

      const largeMd = "# Title\n\n" + "Lorem ipsum. ".repeat(500);
      const file = new File([largeMd], "large.md", { type: "text/markdown" });

      dropZone.dispatchEvent(createDropEvent("drop", file));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(textarea.value).toBe(largeMd);
      expect(charCount.classList.contains("over")).toBe(true);
    });
  });

  describe("textarea input", () => {
    it("updates preview on text input", () => {
      const textarea = document.getElementById(
        "md-input"
      ) as HTMLTextAreaElement;
      const preview = document.getElementById("preview") as HTMLPreElement;

      textarea.value = "**hello**";
      textarea.dispatchEvent(new Event("input"));

      expect(preview.textContent).not.toBe("");
      expect(preview.textContent).not.toContain("**");
    });

    it("updates char count on input", () => {
      const textarea = document.getElementById(
        "md-input"
      ) as HTMLTextAreaElement;
      const charCount = document.getElementById(
        "char-count"
      ) as HTMLSpanElement;

      textarea.value = "hello";
      textarea.dispatchEvent(new Event("input"));

      expect(charCount.textContent).toContain("5");
    });

    it("marks char count as over when exceeding 3000", () => {
      const textarea = document.getElementById(
        "md-input"
      ) as HTMLTextAreaElement;
      const charCount = document.getElementById(
        "char-count"
      ) as HTMLSpanElement;

      textarea.value = "a".repeat(3001);
      textarea.dispatchEvent(new Event("input"));

      expect(charCount.classList.contains("over")).toBe(true);
    });
  });

  describe("insert button", () => {
    it("shows error when textarea is empty", async () => {
      const btnInsert = document.getElementById(
        "btn-insert"
      ) as HTMLButtonElement;
      const status = document.getElementById("status") as HTMLDivElement;

      btnInsert.click();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(status.hidden).toBe(false);
      expect(status.className).toContain("error");
    });
  });
});
