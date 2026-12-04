"use strict";

(() => {
  const key = "trillionn-theme";
  const root = document.documentElement;
  let theme = "dark";

  try {
    if (localStorage.getItem(key) === "light") theme = "light";
  } catch {
    // when storage is blocked, the switch still works for this page
  }

  // apply the saved theme before the first paint
  root.dataset.theme = theme;
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".theme-switch");
    const meta = document.querySelector('meta[name="theme-color"]');

    function applyTheme() {
      root.dataset.theme = theme;
      button.setAttribute("aria-checked", String(theme === "dark"));
      meta.content = theme === "dark" ? "#19181b" : "#f8f7f4";
    }

    applyTheme();
    button.hidden = false;
    button.addEventListener("click", () => {
      theme = theme === "dark" ? "light" : "dark";
      applyTheme();
      try {
        localStorage.setItem(key, theme);
      } catch {
        // storage access can change while the page is open
      }
    });
  }, { once: true });
})();
