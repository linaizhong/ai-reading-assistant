// background.js — Service Worker

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});

// Create context menu items on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'ai-root',
      title: 'AI Reading Assistant',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'ai-explain',
      parentId: 'ai-root',
      title: '📖 Explain this',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'ai-translate',
      parentId: 'ai-root',
      title: '🌐 Translate this',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'ai-custom',
      parentId: 'ai-root',
      title: '💬 Ask a custom question...',
      contexts: ['selection']
    });
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!info.selectionText) return;

  const action       = info.menuItemId;
  const selectedText = info.selectionText.trim();
  const payload      = { type: 'PROCESS_SELECTION', action, text: selectedText };

  // Open the side panel first
  await chrome.sidePanel.open({ tabId: tab.id });

  // Retry until the side panel listener is ready — stop immediately on success
  let attempts = 0;
  const maxAttempts = 15;

  function trySend() {
    if (attempts >= maxAttempts) return;
    attempts++;

    chrome.runtime.sendMessage(payload, (response) => {
      if (chrome.runtime.lastError) {
        // Panel not ready yet — wait and retry
        setTimeout(trySend, 300);
      }
      // If no error, message was received — do NOT retry (response may be undefined but that's OK)
    });
  }

  // Small initial delay to let the side panel DOM mount
  setTimeout(trySend, 350);
});
