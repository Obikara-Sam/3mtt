window.ChartManager = {
  subjectChart: null,
  gradeChart: null,

  init() {
    // Listen to theme changes to redraw with correct label styles
    window.ThemeManager.onChange((theme) => {
      this.updateThemeSettings(theme);
    });
  },

  updateThemeSettings(theme) {
    const textColor = theme === 'dark' ? '#9ca3af' : '#4b5563';
    const gridColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.18)';

    if (window.Chart) {
      window.Chart.defaults.color = textColor;
      window.Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
      
      if (window.Chart.defaults.scale && window.Chart.defaults.scale.grid) {
        window.Chart.defaults.scale.grid.color = gridColor;
      }
    }

    // Force update if charts exist
    if (this.subjectChart) {
      this.subjectChart.options.scales.x.grid.color = gridColor;
      this.subjectChart.options.scales.y.grid.color = gridColor;
      this.subjectChart.options.scales.x.ticks.color = textColor;
      this.subjectChart.options.scales.y.ticks.color = textColor;
      this.subjectChart.update();
    }
    if (this.gradeChart) {
      this.gradeChart.options.plugins.legend.labels.color = textColor;
      this.gradeChart.update();
    }
  },

  renderCharts(students) {
    if (!window.Chart) {
      console.error('Chart.js is not loaded');
      return;
    }

    const currentTheme = window.ThemeManager.getCurrentTheme();
    const textColor = currentTheme === 'dark' ? '#9ca3af' : '#4b5563';
    const gridColor = currentTheme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.18)';

    // Reset defaults before rendering
    window.Chart.defaults.color = textColor;
    window.Chart.defaults.font.family = 'Inter, system-ui, sans-serif';

    this.renderSubjectChart(students, gridColor, textColor);
    this.renderGradeChart(students, textColor);
  },

  renderSubjectChart(students, gridColor, textColor) {
    const ctx = document.getElementById('subjectChart');
    if (!ctx) return;

    // Calculate subject-wise performance averages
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

    if (this.subjectChart) {
      this.subjectChart.destroy();
    }

    const primaryColor = window.ThemeManager.getCurrentTheme() === 'dark' ? '#818cf8' : '#3730a3';
    const hoverColor = window.ThemeManager.getCurrentTheme() === 'dark' ? '#a5b4fc' : '#312e81';

    this.subjectChart = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Class Average (%)',
          data: data,
          backgroundColor: primaryColor + 'cc', // 80% opacity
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
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                return `Average: ${context.parsed.y}%`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: gridColor
            },
            ticks: {
              color: textColor,
              callback: function(value) {
                return value + '%';
              }
            }
          },
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: textColor
            }
          }
        }
      }
    });
  },

  renderGradeChart(students, textColor) {
    const ctx = document.getElementById('gradeChart');
    if (!ctx) return;

    // Calculate Grade Distribution
    const gradeDistribution = {
      'A+': 0,
      'A': 0,
      'B+': 0,
      'B': 0,
      'C': 0,
      'Re-exam': 0
    };

    students.forEach((student) => {
      const total = student.subjects.reduce((sum, subject) => sum + Number(subject.obtained), 0);
      const maxTotal = student.subjects.reduce((sum, subject) => sum + Number(subject.max), 0);
      const percentage = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
      
      let grade = 'C';
      if (percentage < 60) {
        grade = 'Re-exam';
      } else if (percentage >= 90) {
        grade = 'A+';
      } else if (percentage >= 80) {
        grade = 'A';
      } else if (percentage >= 70) {
        grade = 'B+';
      } else if (percentage >= 60) {
        grade = 'B';
      }
      
      gradeDistribution[grade]++;
    });

    const labels = Object.keys(gradeDistribution).filter(grade => gradeDistribution[grade] > 0);
    const data = labels.map(grade => gradeDistribution[grade]);

    if (this.gradeChart) {
      this.gradeChart.destroy();
    }

    // Vibrant palette matching standard statuses
    const colors = {
      'A+': '#10b981',      // Emerald
      'A': '#34d399',       // Soft Emerald
      'B+': '#3b82f6',      // Blue
      'B': '#f59e0b',       // Amber
      'C': '#f97316',       // Orange
      'Re-exam': '#ef4444'  // Red
    };

    const backgroundColors = labels.map(grade => colors[grade]);

    this.gradeChart = new window.Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: backgroundColors,
          borderWidth: 2,
          borderColor: window.ThemeManager.getCurrentTheme() === 'dark' ? '#151e30' : '#ffffff',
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
              padding: 15,
              font: {
                size: 11
              }
            }
          }
        }
      }
    });
  }
};
