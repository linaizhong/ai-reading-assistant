// content.js — injected into every page

// Listen for messages from background / side panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_SELECTION") {
    const selection = window.getSelection();
    const text = selection ? selection.toString().trim() : "";
    sendResponse({ text });
  }

  // For PDF pages: try to get text via clipboard fallback
  if (message.type === "GET_PDF_TEXT") {
    // Chrome PDF viewer doesn't expose DOM; instruct user to copy
    sendResponse({ text: "", isPdf: true });
  }
});
