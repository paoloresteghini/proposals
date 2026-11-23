(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-pressed', String(dark));
    themeColor.content = dark ? '#0f1013' : '#f3f0e9';
  }

  toggle.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    syncTheme();
    try {
      localStorage.setItem('cir-proposal-theme', theme);
    } catch {
      // The toggle also works when browser storage is unavailable.
    }
  });

  syncTheme();
  toggle.hidden = false;
})();
