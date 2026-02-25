#!/bin/bash
# download-libs.sh — Mac/Linux
# Downloads all required libraries into lib/ folder.
# Run this ONCE before using the extension.

set -e
mkdir -p lib

echo "[1/3] Downloading marked.js..."
curl -L "https://cdn.jsdelivr.net/npm/marked@9.1.6/marked.min.js" -o lib/marked.min.js
echo "      OK"

echo "[2/3] Downloading mermaid.js..."
curl -L "https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js" -o lib/mermaid.min.js
echo "      OK"

echo "[3/3] Downloading MathJax..."
curl -L "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js" -o lib/mathjax.min.js
echo "      OK"

echo ""
echo "All done! Reload the extension in chrome://extensions."
