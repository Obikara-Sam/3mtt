window.ThemeManager = {
  themeKey: 'portal-theme',
  listeners: [],

  init() {
    const savedTheme = localStorage.getItem(this.themeKey);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      this.setTheme('dark');
    } else {
      this.setTheme('light');
    }
  },

  setTheme(theme) {
    if (theme === 'dark') {
      document.body.classList.add('dark-theme');
      localStorage.setItem(this.themeKey, 'dark');
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem(this.themeKey, 'light');
    }
    this.notify(theme);
  },

  toggle() {
    const isDark = document.body.classList.contains('dark-theme');
    this.setTheme(isDark ? 'light' : 'dark');
  },

  getCurrentTheme() {
    return document.body.classList.contains('dark-theme') ? 'dark' : 'light';
  },

  onChange(callback) {
    this.listeners.push(callback);
  },

  notify(theme) {
    this.listeners.forEach(callback => {
      try {
        callback(theme);
      } catch (e) {
        console.error('Error in theme listener:', e);
      }
    });
  }
};
