// mathjax-config.js
// MathJax configuration — moved out of sidepanel.html to comply with
// Chrome MV3 Content Security Policy (no inline scripts allowed).
// Mirrors the config from MdToHtmlConverter.java.

window.MathJax = {
  tex: {
    inlineMath:  [['$', '$'], ['\\(', '\\)']],
    displayMath: [['$$', '$$'], ['\\[', '\\]']],
    processEscapes: true,
    processEnvironments: true
  },
  options: {
    ignoreHtmlClass: 'tex2jax_ignore',
    processHtmlClass: 'tex2jax_process'
  },
  startup: {
    typeset: false,
    ready() {
      MathJax.startup.defaultReady();
      // Signal that MathJax is fully initialised
      window._mathJaxReady = true;
    }
  }
};
