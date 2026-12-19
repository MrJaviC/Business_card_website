// Применяем тему до загрузки стилей, чтобы при открытии страницы фон не мигал.
(() => {
  const key = 'rakurs-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let preference;
  let toggle;

  try {
    preference = localStorage.getItem(key);
  } catch {
    // В браузере может быть запрещено локальное хранение.
  }

  function applyTheme() {
    const dark = preference ? preference === 'dark' : systemTheme.matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    themeColor.content = dark ? '#151519' : '#ffffff';
    if (toggle) {
      toggle.setAttribute('aria-checked', String(dark));
      toggle.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
    }
  }

  applyTheme();
  systemTheme.addEventListener('change', applyTheme);

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-switch');
    applyTheme();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Без хранилища переключатель работает до перезагрузки.
      }
    });
  });
})();
