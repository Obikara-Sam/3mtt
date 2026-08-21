document.addEventListener('DOMContentLoaded', async () => {
  // Session Access Validation
  const studentRoll = sessionStorage.getItem('studentRoll');
  if (!studentRoll) {
    alert('Access Denied. Please login to retrieve results.');
    window.location.href = 'student-login.html';
    return;
  }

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

  // Logout binder
  const logoutBtn = document.getElementById('logout-btn');
  logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('studentRoll');
    window.location.href = 'student-login.html';
  });

  const resultContainer = document.getElementById('result-container');
  const welcomeMessage = document.getElementById('welcome-message');

  // Business calculations helper
  const computeResults = (student) => {
    const total = student.subjects.reduce((sum, subject) => sum + Number(subject.obtained), 0);
    const maxTotal = student.subjects.reduce((sum, subject) => sum + Number(subject.max), 0);
    const percentage = maxTotal > 0 ? ((total / maxTotal) * 100).toFixed(2) : '0.00';
    
    let grade = 'C';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B+';
    else if (percentage >= 60) grade = 'B';

    const status = percentage >= 60 ? 'Passed' : 'Re-exam';

    return { total, maxTotal, percentage, grade, status };
  };

  const renderSubjectRows = (student) => {
    return student.subjects
      .map((subject) => {
        const maxVal = Number(subject.max);
        const obtainedVal = Number(subject.obtained);
        const scorePercent = maxVal > 0 ? ((obtainedVal / maxVal) * 100).toFixed(1) : '0.0';
        return `<tr><td>${subject.name}</td><td>${maxVal}</td><td>${obtainedVal}</td><td>${scorePercent}%</td></tr>`;
      })
      .join('');
  };

  try {
    const students = await window.API.getStudents();
    const student = students.find(s => s.roll === studentRoll);

    if (!student) {
      alert('Session record not found in database.');
      sessionStorage.removeItem('studentRoll');
      window.location.href = 'student-login.html';
      return;
    }

    // Set header greetings
    welcomeMessage.textContent = `Welcome, ${student.name}`;

    // Render report card
    const template = document.getElementById('student-result-template');
    const resultFragment = template.content.cloneNode(true);
    
    resultFragment.getElementById('student-name').textContent = `${student.name} (${student.roll})`;
    resultFragment.getElementById('student-meta').textContent = `Class ${student.grade} ${student.section} • ${student.exam} • ${student.session}`;

    const { total, maxTotal, percentage, grade, status } = computeResults(student);

    const statusBox = resultFragment.getElementById('student-status');
    statusBox.textContent = status;
    statusBox.className = 'status-box';
    statusBox.classList.add(status === 'Passed' ? 'passed' : 'failed');

    resultFragment.getElementById('total-marks').textContent = `${total} / ${maxTotal}`;
    resultFragment.getElementById('percentage').textContent = `${percentage}%`;
    resultFragment.getElementById('grade').textContent = grade;
    resultFragment.getElementById('attendance').textContent = student.attendance;

    resultFragment.getElementById('subject-rows').innerHTML = renderSubjectRows(student);
    resultFragment.getElementById('exam-type').textContent = student.exam;
    resultFragment.getElementById('session').textContent = student.session;
    resultFragment.getElementById('remarks').textContent = student.remarks || '--';

    const progressFill = resultFragment.getElementById('progress-fill');
    progressFill.style.width = `${Math.min(100, Number(percentage))}%`;

    // Hook listeners
    resultFragment.getElementById('print-btn').addEventListener('click', () => window.print());
    resultFragment.getElementById('export-btn').addEventListener('click', () => {
      const exportData = {
        student: {
          roll: student.roll,
          name: student.name,
          grade: student.grade,
          section: student.section,
          exam: student.exam,
          session: student.session,
          attendance: student.attendance,
          remarks: student.remarks
        },
        totals: { total, maxTotal, percentage, grade, status },
        subjects: student.subjects
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `student-result-${student.roll}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      window.Toast.show('JSON report exported successfully!', 'success');
    });

    resultContainer.innerHTML = '';
    resultContainer.appendChild(resultFragment);

  } catch (error) {
    console.error(error);
    resultContainer.innerHTML = `
      <div class="card" style="text-align: center; color: var(--danger);">
          <h3>Error loading dashboard data</h3>
          <p>Make sure database server is online and try reloading.</p>
      </div>
    `;
  }
});
