import { mdToLinkedIn } from "./convert";

const textarea = document.getElementById("md-input") as HTMLTextAreaElement;
const btnInsert = document.getElementById("btn-insert") as HTMLButtonElement;
const charCount = document.getElementById("char-count") as HTMLSpanElement;
const preview = document.getElementById("preview") as HTMLPreElement;
const status = document.getElementById("status") as HTMLDivElement;

function updatePreview() {
  const converted = mdToLinkedIn(textarea.value);
  preview.textContent = converted;

  const len = converted.length;
  charCount.textContent = `${len} / 3000`;
  charCount.classList.toggle("over", len > 3000);
}

function showStatus(msg: string, type: "success" | "error") {
  status.textContent = msg;
  status.className = `status ${type}`;
  status.hidden = false;
  setTimeout(() => {
    status.hidden = true;
  }, 3000);
}

textarea.addEventListener("input", updatePreview);

btnInsert.addEventListener("click", async () => {
  const converted = mdToLinkedIn(textarea.value);
  if (!converted.trim()) {
    showStatus("Rien à insérer", "error");
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab?.id || !tab.url?.includes("linkedin.com")) {
      showStatus("Ouvre LinkedIn d'abord", "error");
      return;
    }

    // Try to ping the content script first
    let scriptReady = false;
    try {
      const ping = await chrome.tabs.sendMessage(tab.id, { type: "PING" });
      scriptReady = ping?.success === true;
    } catch {
      // Content script not injected — try programmatic injection
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            // Inline check — if our listener is already there, skip
            (window as unknown as Record<string, boolean>).__md2li = true;
          },
        });
        // Reload the tab's content scripts
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"],
        });
      } catch {
        // Fallback: just try sending anyway
      }
      scriptReady = true;
    }

    if (!scriptReady) {
      showStatus("Recharge la page LinkedIn (F5) et réessaie", "error");
      return;
    }

    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "INSERT_POST",
      text: converted,
    });

    if (response?.success) {
      showStatus("Inséré !", "success");
    } else {
      showStatus(response?.error ?? "Erreur d'insertion", "error");
    }
  } catch (e) {
    console.error("md2linkedin error:", e);
    showStatus("Recharge la page LinkedIn (F5) et réessaie", "error");
  }
});
