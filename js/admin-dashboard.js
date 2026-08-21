document.addEventListener('DOMContentLoaded', async () => {
  // Session Access Validation
  const adminLoggedIn = sessionStorage.getItem('adminLoggedIn');
  if (adminLoggedIn !== 'true') {
    alert('Access Denied. Administrator credentials required.');
    window.location.href = 'admin-login.html';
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
    sessionStorage.removeItem('adminLoggedIn');
    window.location.href = 'admin-login.html';
  });

  // Redirect to add form
  const addStudentBtn = document.getElementById('add-student-btn');
  addStudentBtn.addEventListener('click', () => {
    window.location.href = 'admin-form.html';
  });

  // Global state cache
  let students = [];
  let subjectChartInstance = null;
  let gradeChartInstance = null;

  // Chart theme sync helper
  const syncChartThemes = (theme) => {
    const textColor = theme === 'dark' ? '#9ca3af' : '#4b5563';
    const gridColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.18)';

    if (window.Chart) {
      window.Chart.defaults.color = textColor;
      window.Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
    }

    if (subjectChartInstance) {
      subjectChartInstance.options.scales.x.grid.color = gridColor;
      subjectChartInstance.options.scales.y.grid.color = gridColor;
      subjectChartInstance.options.scales.x.ticks.color = textColor;
      subjectChartInstance.options.scales.y.ticks.color = textColor;
      subjectChartInstance.update();
    }
    if (gradeChartInstance) {
      gradeChartInstance.options.plugins.legend.labels.color = textColor;
      gradeChartInstance.update();
    }
  };

  window.ThemeManager.onChange(syncChartThemes);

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

  // Render cohort averages
  const renderOverviewStats = () => {
    const totalStudents = students.length;
    let averagePercentage = 0;
    let topStudentName = '--';
    let topScore = 0;

    if (totalStudents > 0) {
      let sumPercentages = 0;
      students.forEach(student => {
        const { percentage } = computeResults(student);
        const pct = Number(percentage);
        sumPercentages += pct;

        if (pct > topScore) {
          topScore = pct;
          topStudentName = `${student.name} (${pct.toFixed(1)}%)`;
        }
      });
      averagePercentage = (sumPercentages / totalStudents).toFixed(2);
    } else {
      averagePercentage = '0.00';
    }

    document.getElementById('admin-total-records').textContent = totalStudents;
    document.getElementById('admin-average-score').textContent = `${averagePercentage}%`;
    document.getElementById('admin-top-student').textContent = topStudentName;
  };

  // Renders the main datatable rows
  const renderTable = () => {
    const tbody = document.getElementById('admin-students-rows');
    tbody.innerHTML = '';

    if (students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-table">No records found. Click "Add Student Record" to create one.</td></tr>`;
      return;
    }

    students.forEach(student => {
      const tr = document.createElement('tr');
      const { percentage, grade } = computeResults(student);

      tr.innerHTML = `
        <td><strong>${student.roll}</strong></td>
        <td>${student.name}</td>
        <td>Class ${student.grade}-${student.section}</td>
        <td>${student.subjects.length}</td>
        <td>${percentage}% (${grade})</td>
        <td><span class="attendance-badge ${Number(student.attendance.replace('%', '')) >= 90 ? 'good' : 'warning'}">${student.attendance}</span></td>
        <td>
          <div class="table-actions">
            <button class="action-btn edit-btn" title="Edit Record" data-roll="${student.roll}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            <button class="action-btn delete-btn" title="Delete Record" data-roll="${student.roll}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
            </button>
          </div>
        </td>
      `;

      // Event listeners for actions redirect or fetch
      tr.querySelector('.edit-btn').addEventListener('click', () => {
        window.location.href = `admin-form.html?roll=${encodeURIComponent(student.roll)}`;
      });

      tr.querySelector('.delete-btn').addEventListener('click', async () => {
        if (confirm(`Are you sure you want to permanently delete student record: ${student.name} (${student.roll})?`)) {
          try {
            await window.API.deleteStudent(student.roll);
            window.Toast.show(`Successfully deleted record for ${student.name}!`, 'success');
            await loadData();
          } catch (error) {
            window.Toast.show(error.message, 'danger');
          }
        }
      });

      tbody.appendChild(tr);
    });
  };

  // Draw cohort charts
  const renderCharts = () => {
    if (!window.Chart) return;

    const theme = window.ThemeManager.getCurrentTheme();
    const textColor = theme === 'dark' ? '#9ca3af' : '#4b5563';
    const gridColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.18)';

    // Set configuration variables
    window.Chart.defaults.color = textColor;
    window.Chart.defaults.font.family = 'Inter, system-ui, sans-serif';

    // 1. Subject Performance Chart
    const subjectCtx = document.getElementById('subjectChart');
    if (subjectCtx) {
      const subjectStats = {};
      students.forEach((student) => {
        student.subjects.forEach((subj) => {
          const name = subj.name;
          if (!subjectStats[name]) {
            subjectStats[name] = { totalObtained: 0, totalMax: 0 };
          }
          subjectStats[name].totalObtained += Number(subj.obtained);
          subjectStats[name].totalMax += Number(subj.max);
        });
      });

      const labels = Object.keys(subjectStats);
      const data = labels.map((name) => {
        const stats = subjectStats[name];
        return stats.totalMax > 0 ? ((stats.totalObtained / stats.totalMax) * 100).toFixed(1) : 0;
      });

      if (subjectChartInstance) {
        subjectChartInstance.destroy();
      }

      const primaryColor = theme === 'dark' ? '#818cf8' : '#3730a3';
      const hoverColor = theme === 'dark' ? '#a5b4fc' : '#312e81';

      subjectChartInstance = new window.Chart(subjectCtx, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{
            label: 'Class Average (%)',
            data: data,
            backgroundColor: primaryColor + 'cc',
            borderColor: primaryColor,
            borderWidth: 1,
            borderRadius: 8,
            hoverBackgroundColor: hoverColor,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (context) => `Average: ${context.parsed.y}%`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              max: 100,
              grid: { color: gridColor },
              ticks: {
                color: textColor,
                callback: (value) => value + '%'
              }
            },
            x: {
              grid: { display: false },
              ticks: { color: textColor }
            }
          }
        }
      });
    }

    // 2. Grade Distribution Chart
    const gradeCtx = document.getElementById('gradeChart');
    if (gradeCtx) {
      const gradeDistribution = { 'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C': 0, 'Re-exam': 0 };
      students.forEach((student) => {
        const { percentage } = computeResults(student);
        const pct = Number(percentage);
        
        let grade = 'C';
        if (pct < 60) grade = 'Re-exam';
        else if (pct >= 90) grade = 'A+';
        else if (pct >= 80) grade = 'A';
        else if (pct >= 70) grade = 'B+';
        else if (pct >= 60) grade = 'B';
        
        gradeDistribution[grade]++;
      });

      const labels = Object.keys(gradeDistribution).filter(g => gradeDistribution[g] > 0);
      const data = labels.map(g => gradeDistribution[g]);

      if (gradeChartInstance) {
        gradeChartInstance.destroy();
      }

      const colors = { 'A+': '#10b981', 'A': '#34d399', 'B+': '#3b82f6', 'B': '#f59e0b', 'C': '#f97316', 'Re-exam': '#ef4444' };
      const backgroundColors = labels.map(g => colors[g]);

      gradeChartInstance = new window.Chart(gradeCtx, {
        type: 'doughnut',
        data: {
          labels: labels,
          datasets: [{
            data: data,
            backgroundColor: backgroundColors,
            borderWidth: 2,
            borderColor: theme === 'dark' ? '#131c2e' : '#ffffff',
            hoverOffset: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: {
                color: textColor,
                boxWidth: 12,
                padding: 15
              }
            }
          }
        }
      });
    }
  };

  const loadData = async () => {
    try {
      students = await window.API.getStudents();
      renderOverviewStats();
      renderTable();
      renderCharts();
    } catch (error) {
      console.error(error);
      window.Toast.show('Error connecting to backend database file.', 'danger');
    }
  };

  // Initial load
  await loadData();
});
