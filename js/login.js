document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme switching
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
  const loginForm = document.getElementById('student-login-form');
  const rollInput = document.getElementById('student-roll-input');
  const errorAlert = document.getElementById('error-alert');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorAlert.classList.remove('show');
    
    const enteredRoll = rollInput.value.trim();
    if (!enteredRoll) return;

    try {
      // Fetch students list from server to check if roll exists
      const students = await window.API.getStudents();
      const studentMatch = students.find(s => s.roll.toLowerCase() === enteredRoll.toLowerCase());

      if (studentMatch) {
        // Save session credentials
        sessionStorage.setItem('studentRoll', studentMatch.roll);
        // Redirect to dashboard
        window.location.href = 'student-dashboard.html';
      } else {
        errorAlert.textContent = `No student record found with roll number: ${enteredRoll}. Try sample rolls (e.g. 1001, 1005, 1010).`;
        errorAlert.classList.add('show');
      }
    } catch (error) {
      console.error(error);
      errorAlert.textContent = 'Connection error. Could not query student database.';
      errorAlert.classList.add('show');
    }
  });
});
