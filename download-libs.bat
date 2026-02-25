@echo off
:: download-libs.bat
:: Downloads all required libraries into the lib\ folder.
:: Run this ONCE before using the extension.
:: Double-click to run. Requires Windows 10/11 (curl is built-in).

echo ============================================
echo  AI Reading Assistant - Library Downloader
echo ============================================
echo.

if not exist "lib" mkdir lib

echo [1/3] Downloading marked.js (Markdown)...
curl -L "https://cdn.jsdelivr.net/npm/marked@9.1.6/marked.min.js" -o "lib\marked.min.js"
if %errorlevel% neq 0 goto :error
echo       OK

echo.
echo [2/3] Downloading mermaid.js (Diagrams)...
curl -L "https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js" -o "lib\mermaid.min.js"
if %errorlevel% neq 0 goto :error
echo       OK

echo.
echo [3/3] Downloading MathJax (Math equations)...
curl -L "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js" -o "lib\mathjax.min.js"
if %errorlevel% neq 0 goto :error
echo       OK

echo.
echo ============================================
echo  All done!
echo ============================================
echo.
echo Now reload the extension in chrome://extensions
echo by clicking the refresh arrow on the card.
echo.
pause
goto :eof

:error
echo.
echo ERROR: Download failed. Please check your internet connection.
echo If curl is unavailable, download manually from:
echo   marked:  https://cdn.jsdelivr.net/npm/marked@9.1.6/marked.min.js
echo   mermaid: https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js
echo   mathjax: https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js
echo Save each file into the lib\ folder with the names shown above.
echo.
pause
