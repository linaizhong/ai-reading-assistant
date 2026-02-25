# ✦ AI Reading Assistant — Chrome Extension

A sleek, private AI-powered side panel for your browser. Highlight any text on any webpage, right-click, and instantly explain, translate, or ask questions about it — with full Markdown, math equation, and flowchart rendering. Supports OpenAI, Anthropic (Claude), local Ollama models, and any OpenAI-compatible API.

---

## 📚 Who Is This For?

### 🎓 **K-12 Students** (Ages 10-18)
- **Reading Help**: Stuck on a difficult passage? Highlight and ask "Explain this simply"
- **Homework Support**: Get step-by-step explanations for math problems and science concepts
- **Vocabulary**: Learn new words with contextual examples
- **Study Skills**: Create summaries and study guides from textbook passages
- **Safe Learning**: Use with local Ollama models for completely private, offline assistance

### 🏫 **University Students**
- **Research**: Analyze academic papers and extract key arguments
- **Literature**: Get interpretations of poetry, prose, and criticism
- **STEM**: Render complex mathematical equations from textbooks
- **Languages**: Translate texts and understand grammar
- **Thesis Work**: Brainstorm ideas and refine arguments
- **Citations**: Get help with APA, MLA, and Chicago formatting

### 👩‍🏫 **Teachers & Educators**
- **Lesson Planning**: Generate discussion questions and explanatory content
- **Differentiation**: Get multiple explanations for different reading levels
- **Materials**: Create handouts with formatted math and diagrams
- **Professional Development**: Analyze educational research
- **Student Support**: Find new ways to explain difficult concepts

### 💼 **Professionals**
- **Legal**: Analyze contracts and summarize case law
- **Medical**: Review research papers and understand new treatments
- **Tech/Engineering**: Debug code and understand technical docs
- **Business**: Analyze reports and draft communications
- **Finance**: Interpret financial documents and market trends

### 👨‍🔬 **Professors & Researchers**
- **Literature Reviews**: Quickly digest multiple research papers
- **Methodology**: Understand unfamiliar statistical methods
- **Grant Writing**: Refine proposals for clarity and impact
- **Peer Review**: Formulate constructive feedback
- **Interdisciplinary Work**: Grasp concepts outside your field

---

## ✨ Features

- **📌 Context-aware analysis** — Right-click highlighted text to explain, translate, or ask custom questions
- **💬 Persistent chat input** — Always-visible input bar for follow-up questions
- **🔄 Multi-turn memory** — Full conversation history maintained
- **⚡ Streaming responses** — Real-time token-by-token streaming
- **◼ Stop generation** — Cancel responses at any time
- **📖 Markdown rendering** — Headings, lists, tables, and links
- **🧮 Math equations** - LaTeX rendering with \(...\) and \[...\] notation
- **📊 Flowcharts & diagrams** — Mermaid diagram support
- **💻 Syntax-highlighted code** — Code blocks with copy buttons
- **💾 Export conversations** — Save discussions in Markdown, HTML, or PDF
- **🔒 Privacy-first** — Works locally with Ollama; data stays on your machine
- **⚙ Fully configurable** — Switch between providers and models

---

## 🖥 Supported Content Types

| Content Type | Support |
|---|---|
| HTML web pages | ✅ Full support |
| PDFs (Chrome viewer) | ✅ Highlight text normally |
| Google Docs | ✅ Works |
| Office Online | ✅ Works |
| Research papers (PDF) | ✅ Perfect for academic work |
| Technical documentation | ✅ Great for developers |
| Educational websites | ✅ Ideal for students |

---

## 🚀 Installation

1. **Download** and **unzip** the extension folder
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer Mode** (top-right corner)
4. Click **"Load unpacked"**
5. Select the unzipped `llm-sidepanel-extension` folder
6. The ✦ AI Assistant icon will appear in your Chrome toolbar

> To update: go to `chrome://extensions`, find the card, and click the **↺ refresh icon**.

---

## ⚙ Configuration

1. Click the ✦ icon to open the side panel
2. Click **⚙** in the top-right
3. Choose your **LLM Provider**:

| Provider | API Key | Best For |
|---|---|---|
| OpenAI | ✅ Required | General use, ChatGPT models |
| Anthropic | ✅ Required | Long-form analysis, nuanced explanations |
| Ollama | ❌ Not needed | Privacy, offline use, students |
| OpenAI-Compatible | ✅ Required | Custom endpoints |

4. Set your **translation language** (e.g., Spanish, French, Japanese)
5. Click **Save Settings**

---

## 📖 Usage by Role

### For Students
1. Highlight confusing text in your textbook or article
2. Right-click → **AI Reading Assistant** → **Explain this**
3. Get a clear, structured explanation
4. Type follow-up questions in the chat bar
5. Export the conversation as study notes (Markdown/PDF)

### For Teachers
1. While preparing lessons, highlight source material
2. Ask the AI to "Create 5 discussion questions about this"
3. Generate differentiated explanations for various grade levels
4. Export as HTML for your class website

### For Researchers
1. Open a research paper PDF
2. Highlight methodology sections
3. Ask "Explain this statistical method"
4. Follow up with "What are the limitations?"
5. Export the analysis for your literature review

### For Professionals
1. Review contracts or reports
2. Highlight key clauses
3. Ask for summaries or plain-language explanations
4. Export as Markdown for your notes

---

## 🧮 Rich Rendering Examples

**Math equations** (perfect for STEM students)
```
Inline: \(E = mc^2\)
Display: \[\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}\]
```

**Flowcharts** (great for visualizing concepts)
```mermaid
graph TD
  A[Research Question] --> B[Literature Review]
  B --> C{Methodology}
  C --> D[Quantitative]
  C --> E[Qualitative]
  D & E --> F[Analysis]
  F --> G[Conclusions]
```

**Code blocks** (for CS students and developers)
```python
def analyze_text(text):
    """Analyze highlighted text for key concepts"""
    concepts = extract_concepts(text)
    return summarize(concepts)
```

**Tables** (for data presentation)
| Subject | Difficulty | Best For |
|---------|------------|----------|
| Mathematics | Varies | STEM students |
| Literature | Moderate | Humanities |
| Sciences | Moderate-High | All students |

---

## 🔧 Local LLM Setup (Ollama) - Perfect for Students

Chrome extensions require cross-origin access for local models:

**Mac / Linux:**
```bash
OLLAMA_ORIGINS=* ollama serve
```

**Windows (Command Prompt):**
```cmd
set OLLAMA_ORIGINS=*
ollama serve
```

**Windows (PowerShell):**
```powershell
$env:OLLAMA_ORIGINS="*"
ollama serve
```

**Verify Ollama is working:**
```bash
curl http://localhost:11434/api/chat -d '{
  "model": "llama3",
  "messages": [{"role": "user", "content": "Explain quantum physics simply"}],
  "stream": false
}'
```

---

## 📁 File Structure

```
llm-sidepanel-extension/
├── manifest.json        # Extension config
├── background.js        # Service worker
├── content.js           # Page injection
├── sidepanel.html       # UI shell
├── sidepanel.css        # Styling
├── sidepanel.js         # All logic
├── description.md       # Detailed feature description
├── README.md            # This file
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🛠 Tech Stack

| Library | Purpose | Version |
|---|---|---|
| [marked.js](https://marked.js.org) | Markdown parsing | 9.1.6 |
| [KaTeX](https://katex.org) | Math rendering | 0.16.9 |
| [Mermaid](https://mermaid.js.org) | Diagrams | 10.6.1 |
| Chrome Side Panel API | Native side panel | MV3 |
| Chrome Context Menus | Right-click integration | MV3 |

---

## 🔒 Privacy & Safety for Students

- **No data collection**: Zero telemetry, analytics, or tracking
- **Local option**: Run entirely offline with Ollama
- **API key safety**: Keys stored locally in Chrome, never shared
- **User control**: Only activates on explicit actions
- **Safe for classrooms**: No external data transmission when using local models
- **FERPA compliant**: When used with local models, no student data leaves the device

---

## 💡 Tips by User Type

### For Students
- Ask the AI to **"explain like I'm in 5th grade"** for simpler explanations
- Use **"create a study guide from this"** for exam preparation
- Export conversations as **Markdown** for import into note-taking apps
- Use local Ollama models for homework privacy

### For Teachers
- Generate **differentiated reading levels** of the same content
- Create **vocabulary lists** from any text
- Ask for **discussion questions** at various Bloom's taxonomy levels
- Export as **HTML** for your class website or LMS

### For Researchers
- Use **Mermaid diagrams** to visualize research frameworks
- Ask for **methodology critiques** of research papers
- Generate **literature review syntheses**
- Export as **PDF** for your reference manager

### For Professionals
- Create **executive summaries** of long documents
- Generate **action items** from meeting notes
- Translate **international business documents**
- Export as **Markdown** for your company wiki

---

## 🎓 Educational Use Cases

### Elementary School (Ages 10-13)
- "Explain this science concept simply"
- "What does this vocabulary word mean?"
- "Help me understand this story"

### Middle & High School (Ages 14-18)
- "Break down this math problem step by step"
- "Analyze this poem's themes"
- "Summarize this historical event"
- "Create practice questions for my test"

### University Level
- "Critique this research methodology"
- "Explain this statistical analysis"
- "Help me understand this philosophical argument"
- "Generate counterarguments to this thesis"

### Graduate & Professional
- "Summarize this research paper's contribution"
- "What are the limitations of this study?"
- "How does this connect to [other theory]?"
- "Suggest future research directions"

---

## 📋 Changelog

### Version 1.1.0
- Added conversation export (Markdown/HTML/PDF)
- Enhanced user role documentation
- Improved educational use cases

### Version 1.0.0
- Initial release
- Core AI functionality
- Markdown, math, and diagram rendering
- Multi-provider support

---

## 📄 License

This project is licensed under the **Apache License 2.0**.

```
Copyright 2024 Aizhong Lin

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

---

## 📬 Contact

**Developer:** Aizhong Lin  
**Email:** linaizhong@gmail.com  
**Issues & Feedback:** Please open an issue on the GitHub repository

---

*Built with ✦ for students, educators, researchers, and lifelong learners. Transform how you read and learn on the web!*
