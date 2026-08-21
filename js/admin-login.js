document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme
  window.ThemeManager.init();
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const sunIcon = themeToggleBtn.querySelector('.sun-icon');
  const moonIcon = themeToggleBtn.querySelector('.moon-icon');

  const updateIcons = (theme) => {
    if (theme === 'dark') {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
    } else {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
    }
  };

  updateIcons(window.ThemeManager.getCurrentTheme());
  window.ThemeManager.onChange(updateIcons);
  themeToggleBtn.addEventListener('click', () => window.ThemeManager.toggle());

  // Form submit handler
  const loginForm = document.getElementById('admin-login-form');
  const userField = document.getElementById('admin-user-input');
  const passField = document.getElementById('admin-pass-input');
  const errorAlert = document.getElementById('error-alert');

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    errorAlert.classList.remove('show');

    const username = userField.value.trim();
    const password = passField.value;

    // Static credentials evaluation
    if (username === 'admin' && password === 'admin123') {
      sessionStorage.setItem('adminLoggedIn', 'true');
      window.location.href = 'admin-dashboard.html';
    } else {
      errorAlert.textContent = 'Invalid administrator username or password credentials.';
      errorAlert.classList.add('show');
    }
  });
});
