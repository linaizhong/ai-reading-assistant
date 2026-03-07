// sidepanel.js — Markdown + Math (MathJax) + Mermaid + Streaming

// ── LOAD BUNDLED LIB SOURCES FOR SELF-CONTAINED HTML EXPORT ──────────────────
// Fetch the already-loaded local library files as raw text so they can be
// inlined into exported HTML files — avoiding any CDN/remote-code references
// in exported files (MV3 compliance — Blue Argon violation fix).
(async () => {
  try {
    const [mermaidRes, mathJaxRes] = await Promise.all([
      fetch(chrome.runtime.getURL('lib/mermaid.min.js')),
      fetch(chrome.runtime.getURL('lib/mathjax.min.js'))
    ]);
    window._mermaidSrc = await mermaidRes.text();
    window._mathJaxSrc = await mathJaxRes.text();
  } catch (e) {
    console.warn('Could not preload lib sources for HTML export:', e);
  }
})();

// ── DOM REFS ──────────────────────────────────────────────────────────────────
const settingsToggle     = document.getElementById('settingsToggle');
const settingsPanel      = document.getElementById('settingsPanel');
const clearBtn           = document.getElementById('clearBtn');
const llmProvider        = document.getElementById('llmProvider');
const apiKeyInput        = document.getElementById('apiKey');
const toggleKeyBtn       = document.getElementById('toggleKey');
const modelNameInput     = document.getElementById('modelName');
const apiEndpointInput   = document.getElementById('apiEndpoint');
const translateLangInput = document.getElementById('translateLang');
const saveSettingsBtn    = document.getElementById('saveSettings');
const saveFeedback       = document.getElementById('saveFeedback');
const apiKeyGroup        = document.getElementById('apiKeyGroup');
const endpointGroup      = document.getElementById('endpointGroup');

const chatThread         = document.getElementById('chatThread');
const messagesContainer  = document.getElementById('messagesContainer');
const emptyState         = document.getElementById('emptyState');

const userInput          = document.getElementById('userInput');
const sendBtn            = document.getElementById('sendBtn');
const exportBtn          = document.getElementById('exportBtn');
const exportMenu         = document.getElementById('exportMenu');
const exportWrap         = document.getElementById('exportWrap');

// ── STATE ─────────────────────────────────────────────────────────────────────
let conversationHistory = [];
let abortController     = null;
let currentContext      = null;

// ── SYSTEM PROMPT ─────────────────────────────────────────────────────────────
// Instructs the LLM to always use LaTeX math notation so MathJax can render it.
const SYSTEM_PROMPT = `You are a helpful assistant displayed in a browser side panel. Format your responses using Markdown. 
IMPORTANT: Always use LaTeX notation for ALL mathematical expressions, equations, and formulas:
- Use \\( ... \\) for inline math, e.g. \\(E = mc^2\\)
- Use \\[ ... \\] for display/block math, e.g. \\[ \\int_a^b f(x)\\,dx \\]
- Never use plain Unicode math symbols like ∫ ∑ ∏ √ or plain text like "x^2" — always use LaTeX.
- Always use LaTeX for integrals, fractions, Greek letters, subscripts, superscripts, and all formulas.`;

// ── INIT LIBRARIES ────────────────────────────────────────────────────────────
// Configure Mermaid with dark theme
window.addEventListener('load', () => {
  if (window.mermaid) {
    mermaid.initialize({
      startOnLoad: false,
      theme: 'dark',
      themeVariables: {
        background: '#13131a',
        primaryColor: '#2a2420',
        primaryTextColor: '#e8e4de',
        primaryBorderColor: '#c8a97e',
        lineColor: '#8eb8d4',
        secondaryColor: '#1f1f25',
        tertiaryColor: '#17171b'
      },
      flowchart: { curve: 'basis', htmlLabels: true },
      securityLevel: 'loose'
    });
  }

  // Configure marked with safe options
  if (window.marked) {
    marked.setOptions({
      breaks: true,
      gfm: true,
    });
  }
});

// ── MARKDOWN + MATH + MERMAID RENDERER ─────────────────────────────────────
// Placeholder strategy: use plain unique string tokens with NO special chars
// (no <, >, &, \) so marked.js passes them through untouched whether they
// appear inline mid-sentence OR as standalone block-level content.
// Format: AIPH0MATH, AIPH1MATH, AIPH0MERM etc.

function renderContent(rawText) {
  const mathStash   = [];   // original math strings, restored verbatim for MathJax
  const mermaidStash = [];  // mermaid diagram code

  let text = rawText;

  // Step 0a: Stash ```mermaid / ```flowchart fenced blocks
  text = text.replace(/```(?:mermaid|flowchart)\s*\n([\s\S]*?)```/g, (_, c) => {
    const i = mermaidStash.length;
    mermaidStash.push(c.trim());
    return 'AIPH' + i + 'MERM';
  });

  // Step 0b: Stash display math  $$...$$  (must come before single $)
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (full) => {
    const i = mathStash.length;
    mathStash.push(full);
    return 'AIPH' + i + 'MATH';
  });

  // Step 0c: Stash display math  \[...\]
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (full) => {
    const i = mathStash.length;
    mathStash.push(full);
    return 'AIPH' + i + 'MATH';
  });

  // Step 0d: Stash inline math  \(...\)
  text = text.replace(/\\\((.+?)\\\)/g, (full) => {
    const i = mathStash.length;
    mathStash.push(full);
    return 'AIPH' + i + 'MATH';
  });

  // Step 0e: Stash inline math  $...$  (only if LaTeX-like content)
  text = text.replace(/(?<!\$)\$(?!\$)([^\n$`]+?)(?<!\$)\$(?!\$)/g, (full, inner) => {
    if (/[\\^_{}\[\]]/.test(inner) || /[a-zA-Z]{2,}/.test(inner)) {
      const i = mathStash.length;
      mathStash.push(full);
      return 'AIPH' + i + 'MATH';
    }
    return full;
  });

  // Step 1: Parse Markdown — all placeholders are plain alphanumeric, safe to pass through
  let html = '';
  if (window.marked) {
    const renderer = new marked.Renderer();
    renderer.code = (token, lang) => {
      const rawCode = typeof token === 'object' ? token.text : token;
      const rawLang = typeof token === 'object' ? (token.lang || '') : (lang || '');
      const sc = escapeHtml(rawCode);
      const ll = rawLang ? '<span class="code-lang-label">' + escapeHtml(rawLang) + '</span>' : '';
      const cb = '<button class="code-copy-btn" onclick="copyCode(this)">Copy</button>';
      return '<div class="code-block-wrap">' + ll + cb +
             '<pre><code class="language-' + rawLang + '">' + sc + '</code></pre></div>';
    };
    html = marked.parse(text, { renderer });
  } else {
    html = '<p>' + escapeHtml(text).replace(/\n/g, '<br>') + '</p>';
  }

  // Step 2: Restore math — replace tokens with original LaTeX strings for MathJax
  mathStash.forEach((original, i) => {
    const token = 'AIPH' + i + 'MATH';
    // Use split/join to replace ALL occurrences reliably
    html = html.split(token).join(original);
  });

  // Step 3: Restore mermaid — replace tokens with mermaid div elements
  mermaidStash.forEach((code, i) => {
    const token = 'AIPH' + i + 'MERM';
    const id  = 'mermaid-' + Date.now() + '-' + i;
    const div = '<div class="mermaid-wrap"><div class="mermaid" id="' + id + '">' +
                escapeHtml(code) + '</div></div>';
    // Handle both raw token and token wrapped in <p> by marked
    html = html.split('<p>' + token + '</p>').join(div);
    html = html.split(token).join(div);
  });

  return html;
}

// Wait for MathJax to be fully ready (handles async CDN / local load timing)
function waitForMathJax(timeout = 10000) {
  return new Promise((resolve) => {
    // Already ready
    if (window._mathJaxReady || (window.MathJax && window.MathJax.typesetPromise)) {
      resolve(); return;
    }
    const start = Date.now();
    const check = setInterval(() => {
      if (window._mathJaxReady || (window.MathJax && window.MathJax.typesetPromise)) {
        clearInterval(check); resolve();
      } else if (Date.now() - start > timeout) {
        clearInterval(check); resolve(); // give up gracefully after timeout
      }
    }, 100);
  });
}

async function applyRendering(bodyEl, rawText) {
  // Set rendered Markdown HTML
  bodyEl.innerHTML = renderContent(rawText);

  // Render Mermaid diagrams
  if (window.mermaid) {
    const diagrams = bodyEl.querySelectorAll('.mermaid');
    for (const el of diagrams) {
      try {
        const code = el.textContent;
        const id   = el.id || ('mermaid-' + Date.now());
        el.id = id;
        const { svg } = await mermaid.render(id + '-svg', code);
        el.innerHTML = svg;
      } catch (err) {
        el.innerHTML = '<span style="color:#e07070;font-size:11px">⚠ Mermaid error: ' + escapeHtml(err.message) + '</span>';
      }
    }
  }

  // Wait for MathJax to finish loading, then typeset
  // MathJax handles all notations: \(...\)  \[...\]  $...$  $$...$$
  try {
    await waitForMathJax();
    if (window.MathJax && window.MathJax.typesetPromise) {
      await MathJax.typesetPromise([bodyEl]);
    }
  } catch(e) { /* non-fatal — math will show as raw text fallback */ }
}

// Global copy handler for code blocks
window.copyCode = function(btn) {
  const code = btn.closest('.code-block-wrap').querySelector('code').textContent;
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = '✓ Copied';
    setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
  });
};

// ── SETTINGS ─────────────────────────────────────────────────────────────────
function updateSettingsUI() {
  const provider = llmProvider.value;
  apiKeyGroup.classList.toggle('hidden', provider === 'ollama');
  endpointGroup.classList.toggle('hidden', provider !== 'ollama' && provider !== 'openai-compatible');
  const placeholders = {
    openai: 'gpt-4o', anthropic: 'claude-sonnet-4-6-20250514',
    ollama: 'llama3', 'openai-compatible': 'your-model-name'
  };
  modelNameInput.placeholder = `e.g. ${placeholders[provider]}`;
  if (provider === 'ollama') {
    apiEndpointInput.value = apiEndpointInput.value || 'http://localhost:11434/api/chat';
  }
}

llmProvider.addEventListener('change', updateSettingsUI);
settingsToggle.addEventListener('click', () => settingsPanel.classList.toggle('hidden'));
toggleKeyBtn.addEventListener('click', () => {
  apiKeyInput.type = apiKeyInput.type === 'password' ? 'text' : 'password';
});

saveSettingsBtn.addEventListener('click', () => {
  const settings = {
    provider:      llmProvider.value,
    apiKey:        apiKeyInput.value.trim(),
    model:         modelNameInput.value.trim(),
    endpoint:      apiEndpointInput.value.trim(),
    translateLang: translateLangInput.value.trim() || 'Spanish'
  };
  chrome.storage.local.set({ aiSettings: settings }, () => {
    saveFeedback.classList.remove('hidden');
    setTimeout(() => saveFeedback.classList.add('hidden'), 2000);
  });
});

function loadSettings() {
  chrome.storage.local.get('aiSettings', ({ aiSettings }) => {
    if (!aiSettings) { updateSettingsUI(); return; }
    llmProvider.value        = aiSettings.provider      || 'openai';
    apiKeyInput.value        = aiSettings.apiKey        || '';
    modelNameInput.value     = aiSettings.model         || '';
    apiEndpointInput.value   = aiSettings.endpoint      || '';
    translateLangInput.value = aiSettings.translateLang || 'Spanish';
    updateSettingsUI();
  });
}

// ── CLEAR ─────────────────────────────────────────────────────────────────────
clearBtn.addEventListener('click', () => {
  if (abortController) { abortController.abort(); abortController = null; }
  conversationHistory = [];
  currentContext = null;
  messagesContainer.innerHTML = '';
  emptyState.classList.remove('hidden');
  userInput.value = '';
  autoResize();
  sendBtn.disabled = false;
});

// ── EXPORT CONVERSATION ───────────────────────────────────────────────────────

// Toggle export menu open/closed
exportBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (conversationHistory.length === 0) {
    exportBtn.style.color = '#e07070';
    setTimeout(() => { exportBtn.style.color = ''; }, 600);
    return;
  }
  exportMenu.classList.toggle('hidden');
});

// Close menu when clicking outside
document.addEventListener('click', () => exportMenu.classList.add('hidden'));

// Handle format selection
exportMenu.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-fmt]');
  if (!btn) return;
  exportMenu.classList.add('hidden');
  const fmt = btn.dataset.fmt;
  if (fmt === 'md')   exportAsMarkdown();
  if (fmt === 'html') exportAsHtml();
});

// ── Export helpers ────────────────────────────────────────────────────────────
function getTimestamp() {
  const now = new Date();
  return {
    dateStr:  now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    timeStr:  now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    isoStr:   now.toISOString().slice(0,19).replace(/[:T]/g, '-'),
    fullStr:  now.toLocaleString()
  };
}

function flashExport(ok) {
  exportBtn.style.color = ok ? '#7ec47e' : '#e07070';
  setTimeout(() => { exportBtn.style.color = ''; }, 1500);
}

function triggerDownload(content, filename, mime) {
  const blob = new Blob([content], { type: mime + ';charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Markdown export ───────────────────────────────────────────────────────────
function exportAsMarkdown() {
  const { fullStr, isoStr } = getTimestamp();
  let md = '# AI Assistant Conversation\n';
  md += '_Saved: ' + fullStr + '_\n\n---\n\n';
  conversationHistory.forEach(({ role, content: text }) => {
    md += (role === 'user' ? '## You\n\n' : '## Assistant\n\n');
    md += text.trim() + '\n\n---\n\n';
  });
  triggerDownload(md, 'ai-conversation-' + isoStr + '.md', 'text/markdown');
  flashExport(true);
}

// ── HTML export ───────────────────────────────────────────────────────────────
function exportAsHtml() {
  const { dateStr, timeStr, isoStr } = getTimestamp();
  const rows = [
    '<!DOCTYPE html><html lang="en"><head>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1.0">',
    '<title>AI Conversation - ' + dateStr + '</title>',
    // Inline the bundled library content so the exported HTML is fully self-contained
    // and no remote code is fetched at runtime (MV3 compliance).
    '<script>' + (window._mermaidSrc  || '/* mermaid unavailable */') + '<\/script>',
    '<script>' + (window._mathJaxSrc  || '/* MathJax unavailable */') + '<\/script>',
    '<script>window.MathJax={tex:{inlineMath:[["$","$"],["\\(","\\)"]],displayMath:[["$$","$$"],["\\[","\\]"]],processEscapes:true},startup:{typeset:true}};window.addEventListener("load",()=>{if(window.mermaid)mermaid.initialize({startOnLoad:true,theme:"default"});});<\/script>',
    '<style>',
    '*,*::before,*::after{box-sizing:border-box}',
    'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f4f4f8;color:#1a1a2e;margin:0;padding:24px 16px;line-height:1.7}',
    '.wrap{max-width:760px;margin:0 auto}',
    '.page-header{border-bottom:2px solid #c8a97e;padding-bottom:14px;margin-bottom:28px;display:flex;justify-content:space-between;align-items:flex-end}',
    '.page-title{font-size:20px;font-weight:700;margin:0}',
    '.page-date{font-size:12px;color:#888}',
    '.messages{display:flex;flex-direction:column;gap:16px}',
    '.msg-context{background:#fffbf2;border-left:3px solid #c8a97e;border-radius:8px;padding:10px 14px;font-size:13px;color:#666;font-style:italic}',
    '.msg-context-label{font-weight:600;font-style:normal;color:#c8a97e;margin-bottom:4px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;display:block}',
    '.msg-user{align-self:flex-end;background:linear-gradient(135deg,#2a2420,#1a1a2e);color:#e8e4de;border-radius:16px 16px 4px 16px;padding:10px 16px;max-width:85%;font-size:13.5px}',
    '.msg-ai{background:#fff;border:1px solid #e8e4de;border-radius:4px 16px 16px 16px;padding:14px 16px;font-size:13.5px;box-shadow:0 1px 4px rgba(0,0,0,.06)}',
    '.msg-ai-header,.msg-spinner,.stop-btn,.copy-btn,.code-copy-btn,.code-lang-label{display:none!important}',
    '.msg-ai-label{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:#c8a97e;margin-bottom:8px;display:block}',
    '.msg-ai h1,.msg-ai h2,.msg-ai h3{margin:14px 0 6px;color:#1a1a2e}',
    '.msg-ai p{margin:0 0 8px}.msg-ai ul,.msg-ai ol{margin:4px 0 8px 20px}.msg-ai li{margin-bottom:3px}',
    '.msg-ai code{background:#f0f0f5;border-radius:4px;padding:1px 5px;font-family:monospace;font-size:12px;color:#d63384}',
    '.msg-ai pre{background:#1e1e2e;border-radius:8px;padding:14px;overflow-x:auto;margin:8px 0}',
    '.msg-ai pre code{background:none;color:#c9d1d9;padding:0}',
    '.msg-ai table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12.5px}',
    '.msg-ai th{background:#f0f0f5;padding:7px 10px;border:1px solid #ddd;font-weight:600;text-align:left}',
    '.msg-ai td{padding:6px 10px;border:1px solid #ddd}',
    '.msg-ai tr:nth-child(even) td{background:#fafafa}',
    '.mermaid{background:#fff;border:1px solid #e0e0e0;border-radius:8px;padding:16px;margin:8px 0;text-align:center}',
    '</style></head><body><div class="wrap">',
    '<div class="page-header"><h1 class="page-title">&#10022; AI Conversation</h1><span class="page-date">' + dateStr + ' &middot; ' + timeStr + '</span></div>',
    '<div class="messages">' + messagesContainer.innerHTML + '</div>',
    '</div></body></html>'
  ];
  triggerDownload(rows.join('\n'), 'ai-conversation-' + isoStr + '.html', 'text/html');
  flashExport(true);
}


// ── MESSAGE LISTENER — context menu + learn prompt ───────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === 'PROCESS_SELECTION') {
    // Right-click context menu action
    sendResponse({ received: true });
    handleContextSelection(message.action, message.text);
  }

  if (message.type === 'LEARN_PROMPT') {
    // Triggered by "Learn from AI Reading Assistant" button in HTML learning page
    sendResponse({ received: true });
    handleLearnPrompt(message.prompt);
  }

  return true;
});

// ── HANDLE LEARN PROMPT ───────────────────────────────────────────────────────
// Debounce — ignore duplicate messages within 2 seconds
let lastLearnTime = 0;

function handleLearnPrompt(prompt) {
  const now = Date.now();
  if (now - lastLearnTime < 2000) return;
  lastLearnTime = now;

  if (abortController) { abortController.abort(); abortController = null; }

  // Reset conversation for a clean session
  conversationHistory = [];
  currentContext = null;
  messagesContainer.innerHTML = '';
  emptyState.classList.add('hidden');

  // Display the prompt as a user bubble (truncated for display)
  const displayText = prompt.length > 120 ? prompt.slice(0, 120) + '…' : prompt;
  addUserBubble(displayText);

  // Push the full prompt into history (not truncated — LLM gets the full text)
  conversationHistory.push({ role: 'user', content: prompt });

  const { bodyEl, rawEl, stopBtnEl, copyBtnEl } = addAiBubble('AI Response');
  streamResponse(bodyEl, rawEl, stopBtnEl, copyBtnEl);
}

// Timestamp of last context action — ignore duplicate messages within 2s
let lastContextTime = 0;

function handleContextSelection(action, text) {
  // Debounce: ignore if same action fired again within 2 seconds (retry duplicates)
  const now = Date.now();
  if (now - lastContextTime < 2000) return;
  lastContextTime = now;

  // Abort any in-progress stream
  if (abortController) { abortController.abort(); abortController = null; }

  // Reset conversation and UI for the fresh context action
  conversationHistory = [];
  currentContext = text;
  messagesContainer.innerHTML = '';
  emptyState.classList.add('hidden');

  const prompt = buildContextPrompt(action, text);
  const label  = { 'ai-explain': 'Explain', 'ai-translate': 'Translate', 'ai-custom': 'Ask' }[action];

  addContextSnippet(text, label);
  conversationHistory.push({ role: 'user', content: prompt });

  const { bodyEl, rawEl, stopBtnEl, copyBtnEl } = addAiBubble(label + ' response');
  streamResponse(bodyEl, rawEl, stopBtnEl, copyBtnEl);
}

// ── USER INPUT BAR ────────────────────────────────────────────────────────────
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitUserMessage(); }
});
sendBtn.addEventListener('click', submitUserMessage);

function submitUserMessage() {
  const text = userInput.value.trim();
  if (!text || abortController) return;

  emptyState.classList.add('hidden');
  userInput.value = '';
  autoResize();

  let fullPrompt = text;
  if (currentContext && conversationHistory.length === 0) {
    fullPrompt = `Context:\n"${currentContext}"\n\n${text}`;
  }

  addUserBubble(text);
  conversationHistory.push({ role: 'user', content: fullPrompt });

  const { bodyEl, rawEl, stopBtnEl, copyBtnEl } = addAiBubble('Response');
  streamResponse(bodyEl, rawEl, stopBtnEl, copyBtnEl);
}

function autoResize() {
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 120) + 'px';
}
userInput.addEventListener('input', autoResize);

// ── DOM BUILDERS ──────────────────────────────────────────────────────────────
function addContextSnippet(text, actionLabel) {
  const el = document.createElement('div');
  el.className = 'msg';
  el.innerHTML = `
    <div class="msg-context">
      <div class="msg-context-label">📌 ${escapeHtml(actionLabel)} · Highlighted text</div>
      ${escapeHtml(text.length > 300 ? text.slice(0, 300) + '…' : text)}
    </div>`;
  messagesContainer.appendChild(el);
  scrollToBottom();
}

function addUserBubble(text) {
  const el = document.createElement('div');
  el.className = 'msg';
  el.innerHTML = `<div class="msg-user">${escapeHtml(text)}</div>`;
  messagesContainer.appendChild(el);
  scrollToBottom();
}

function addAiBubble(label) {
  const wrapper = document.createElement('div');
  wrapper.className = 'msg';

  const bubble = document.createElement('div');
  bubble.className = 'msg-ai';

  const uid = Date.now();
  bubble.innerHTML = `
    <div class="msg-ai-header">
      <span class="msg-ai-label">${escapeHtml(label)}</span>
    </div>
    <div class="msg-spinner"><div class="spinner"></div><span>Thinking…</span></div>
    <div class="msg-ai-body streaming" id="body-${uid}"></div>
    <div class="msg-ai-footer" id="footer-${uid}">
      <button class="stop-btn" id="stop-${uid}" title="Stop">◼ Stop</button>
      <button class="copy-btn" id="copy-${uid}" title="Copy">⧉ Copy</button>
    </div>`;

  wrapper.appendChild(bubble);
  messagesContainer.appendChild(wrapper);
  scrollToBottom();

  const bodyEl    = bubble.querySelector(`#body-${uid}`);
  const spinnerEl = bubble.querySelector('.msg-spinner');
  const stopBtnEl = bubble.querySelector(`#stop-${uid}`);
  const copyBtnEl = bubble.querySelector(`#copy-${uid}`);
  const footerEl  = bubble.querySelector(`#footer-${uid}`);

  // rawEl: hidden element that accumulates raw text during streaming
  const rawEl = document.createElement('div');
  rawEl.style.display = 'none';
  rawEl._raw = '';
  rawEl._spinnerEl = spinnerEl;
  rawEl._footerEl = footerEl;
  bubble.appendChild(rawEl);

  copyBtnEl.addEventListener('click', () => {
    navigator.clipboard.writeText(rawEl._raw || bodyEl.textContent).then(() => {
      copyBtnEl.textContent = '✓ Copied';
      setTimeout(() => { copyBtnEl.textContent = '⧉ Copy'; }, 1800);
    });
  });

  stopBtnEl.addEventListener('click', () => {
    if (abortController) { abortController.abort(); abortController = null; }
  });

  return { bodyEl, rawEl, stopBtnEl, copyBtnEl };
}

// ── STREAM RESPONSE ───────────────────────────────────────────────────────────
async function streamResponse(bodyEl, rawEl, stopBtnEl, copyBtnEl) {
  const settings = await getSettings();
  if (!settings) {
    finaliseError(bodyEl, rawEl, stopBtnEl, copyBtnEl, 'Please configure your LLM in settings (⚙).');
    return;
  }
  const { provider, apiKey, model, endpoint } = settings;
  if (provider !== 'ollama' && !apiKey) {
    finaliseError(bodyEl, rawEl, stopBtnEl, copyBtnEl, 'No API key set. Open settings (⚙) to add one.');
    return;
  }

  abortController = new AbortController();
  sendBtn.disabled = true;
  stopBtnEl.classList.remove('hidden');
  copyBtnEl.classList.remove('hidden');
  if (rawEl._footerEl) rawEl._footerEl.classList.remove('hidden');
  const signal = abortController.signal;

  // Throttled live preview during streaming (plain text, no full render yet)
  const appendToken = (token) => {
    if (rawEl._spinnerEl) {
      rawEl._spinnerEl.style.display = 'none';
      rawEl._spinnerEl = null;
    }
    rawEl._raw += token;
    // Show plain text while streaming (fast), render fully on completion
    bodyEl.textContent = rawEl._raw;
    scrollToBottom();
  };

  try {
    if (provider === 'openai' || provider === 'openai-compatible') {
      await streamOpenAI({ apiKey, model: model || 'gpt-4o', endpoint, signal, appendToken });
    } else if (provider === 'anthropic') {
      await streamAnthropic({ apiKey, model: model || 'claude-sonnet-4-6-20250514', signal, appendToken });
    } else if (provider === 'ollama') {
      await streamOllama({ model: model || 'llama3', endpoint: endpoint || 'http://localhost:11434/api/chat', signal, appendToken });
    }

    if (rawEl._raw) conversationHistory.push({ role: 'assistant', content: rawEl._raw });

  } catch (err) {
    if (err.name === 'AbortError') {
      rawEl._raw += '\n\n[Stopped]';
      if (rawEl._raw) conversationHistory.push({ role: 'assistant', content: rawEl._raw });
    } else {
      finaliseError(bodyEl, rawEl, stopBtnEl, copyBtnEl, `Error: ${err.message}`);
      return;
    }
  } finally {
    bodyEl.classList.remove('streaming');
    stopBtnEl.classList.add('hidden');
    copyBtnEl.classList.add('hidden');
    if (rawEl._footerEl) rawEl._footerEl.classList.add('hidden');
    abortController = null;
    sendBtn.disabled = false;
    if (rawEl._spinnerEl) { rawEl._spinnerEl.style.display = 'none'; }
  }

  // ── Full render after stream ends ─────────────────────────────────────────
  if (rawEl._raw) {
    try {
      await applyRendering(bodyEl, rawEl._raw);
      scrollToBottom();
    } catch (e) {
      // Fallback to plain text if rendering fails
      bodyEl.textContent = rawEl._raw;
    }
  }
}

function finaliseError(bodyEl, rawEl, stopBtnEl, copyBtnEl, msg) {
  if (rawEl._spinnerEl) { rawEl._spinnerEl.style.display = 'none'; }
  bodyEl.classList.remove('streaming');
  bodyEl.textContent = msg;
  stopBtnEl.classList.add('hidden');
  copyBtnEl.classList.add('hidden');
  if (rawEl._footerEl) rawEl._footerEl.classList.add('hidden');
  abortController = null;
  sendBtn.disabled = false;
}

// ── PROVIDER STREAMS ──────────────────────────────────────────────────────────
async function* readLines(response) {
  const reader  = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer    = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) yield line;
  }
  if (buffer) yield buffer;
}

async function streamOllama({ model, endpoint, signal, appendToken }) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...conversationHistory], stream: true }),
    signal
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status} — is Ollama running?`);
  for await (const line of readLines(res)) {
    if (!line.trim()) continue;
    try {
      const json = JSON.parse(line);
      const tok  = json.message?.content || json.response || '';
      if (tok) appendToken(tok);
      if (json.done) break;
    } catch { /* skip */ }
  }
}

async function streamOpenAI({ apiKey, model, endpoint, signal, appendToken }) {
  const url = endpoint || 'https://api.openai.com/v1/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...conversationHistory], max_tokens: 1500, stream: true }),
    signal
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }
  for await (const line of readLines(res)) {
    if (!line.startsWith('data: ')) continue;
    const data = line.slice(6).trim();
    if (data === '[DONE]') break;
    try {
      const json = JSON.parse(data);
      const tok  = json.choices?.[0]?.delta?.content || '';
      if (tok) appendToken(tok);
    } catch { /* skip */ }
  }
}

async function streamAnthropic({ apiKey, model, signal, appendToken }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 1500, stream: true, system: SYSTEM_PROMPT, messages: conversationHistory }),
    signal
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }
  for await (const line of readLines(res)) {
    if (!line.startsWith('data: ')) continue;
    try {
      const json = JSON.parse(line.slice(6).trim());
      if (json.type === 'content_block_delta') appendToken(json.delta?.text || '');
      if (json.type === 'message_stop') break;
    } catch { /* skip */ }
  }
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function buildContextPrompt(action, text) {
  if (action === 'ai-explain')
    return `Please explain the following text clearly and concisely. Use markdown formatting with headers, bullet points, and code blocks where appropriate:\n\n"${text}"`;
  if (action === 'ai-translate') {
    const lang = translateLangInput.value.trim() || 'Spanish';
    return `Translate the following text into ${lang}. Provide only the translation:\n\n"${text}"`;
  }
  if (action === 'ai-custom')
    return `Here is some highlighted text:\n\n"${text}"\n\nWhat would you like to know about it?`;
  return text;
}

function getSettings() {
  return new Promise(resolve => {
    chrome.storage.local.get('aiSettings', ({ aiSettings }) => resolve(aiSettings || null));
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function scrollToBottom() {
  chatThread.scrollTop = chatThread.scrollHeight;
}

// ── INIT ──────────────────────────────────────────────────────────────────────
loadSettings();
userInput.focus();