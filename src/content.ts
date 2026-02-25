// Selectors for LinkedIn's post editor
const EDITOR_SELECTORS = [
  ".ql-editor[contenteditable='true']",
  'div[role="textbox"][contenteditable="true"]',
  'div[contenteditable="true"][data-placeholder]',
];

function findEditor(): HTMLDivElement | null {
  for (const selector of EDITOR_SELECTORS) {
    const el = document.querySelector<HTMLDivElement>(selector);
    if (el) return el;
  }
  return null;
}

chrome.runtime.onMessage.addListener(
  (
    message: { type: string; text: string },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: { success: boolean; error?: string }) => void
  ) => {
    if (message.type === "PING") {
      sendResponse({ success: true });
      return;
    }

    if (message.type !== "INSERT_POST") return;

    try {
      const editor = findEditor();

      if (!editor) {
        sendResponse({
          success: false,
          error:
            'Éditeur non trouvé. Clique sur "Commencer un post" d\'abord.',
        });
        return;
      }

      editor.focus();

      // Insert text as paragraphs so LinkedIn's Quill editor recognizes it
      const paragraphs = message.text.split("\n");
      editor.innerHTML = paragraphs
        .map((p) => `<p>${p || "<br>"}</p>`)
        .join("");

      // Remove the "blank" class so the placeholder disappears
      editor.classList.remove("ql-blank");

      // Dispatch events so LinkedIn/Ember picks up the change
      editor.dispatchEvent(new InputEvent("input", { bubbles: true }));
      editor.dispatchEvent(new Event("change", { bubbles: true }));

      sendResponse({ success: true });
    } catch (e) {
      sendResponse({
        success: false,
        error: e instanceof Error ? e.message : "Erreur inconnue",
      });
    }

    return true;
  }
);
