// Runs before the page shows, so that it never flashes in other colors. The choice stays in this browser and is sent nowhere.
(() => {
  const root = document.documentElement;
  // The page comes with the usual look, Thunderstorm. styles.css has the colors of Fresh greens, so that theme has no attribute.
  try {
    const theme = localStorage.getItem("tdee-theme");
    if (theme === "greens") delete root.dataset.theme;
    else if (/^[a-z0-9]{2,30}$/.test(theme ?? "")) root.dataset.theme = theme;
  } catch { /* A browser can forbid storage. The usual look needs none. */ }
  // The link at the top says "Sign in", or "Account" for somebody who has. account.js writes the key.
  try { if ((localStorage.getItem("tdee-account") ?? "null") !== "null") root.dataset.signedIn = ""; } catch { /* Then nobody is signed in. */ }
  root.dataset.themes = "";
})();
