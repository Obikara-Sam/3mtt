window.AdminPanel = {
  students: [],
  editingRoll: null,

  init(studentsData) {
    this.students = studentsData;
    this.setupEventListeners();
    this.render();
  },

  updateData(studentsData) {
    this.students = studentsData;
    this.render();
  },

  setupEventListeners() {
    const addBtn = document.getElementById('add-student-btn');
    const modal = document.getElementById('student-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const studentForm = document.getElementById('student-form');
    const addSubjectBtn = document.getElementById('add-subject-row-btn');
    const gradeSelect = document.getElementById('form-grade');

    addBtn.addEventListener('click', () => this.openModal());
    closeModalBtn.addEventListener('click', () => this.closeModal());
    addSubjectBtn.addEventListener('click', () => this.addSubjectRow());
    
    // Automatically populate default subjects when class/grade changes (only on creation)
    gradeSelect.addEventListener('change', () => {
      if (!this.editingRoll) {
        this.populateDefaultSubjects(gradeSelect.value);
      }
    });

    studentForm.addEventListener('submit', (e) => this.handleFormSubmit(e));

    // Close modal on click outside modal content
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.closeModal();
      }
    });
  },

  render() {
    this.renderOverviewStats();
    this.renderTable();
    window.ChartManager.renderCharts(this.students);
  },

  renderOverviewStats() {
    const totalStudents = this.students.length;
    
    let averagePercentage = 0;
    let topStudentName = '--';
    let topScore = 0;

    if (totalStudents > 0) {
      let sumPercentages = 0;
      this.students.forEach(student => {
        const total = student.subjects.reduce((sum, s) => sum + Number(s.obtained), 0);
        const maxTotal = student.subjects.reduce((sum, s) => sum + Number(s.max), 0);
        const pct = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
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
  },

  renderTable() {
    const tbody = document.getElementById('admin-students-rows');
    tbody.innerHTML = '';

    if (this.students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-table">No records found. Click "Add Student" to create one.</td></tr>`;
      return;
    }

    this.students.forEach(student => {
      const tr = document.createElement('tr');
      
      const total = student.subjects.reduce((sum, s) => sum + Number(s.obtained), 0);
      const maxTotal = student.subjects.reduce((sum, s) => sum + Number(s.max), 0);
      const pct = maxTotal > 0 ? ((total / maxTotal) * 100).toFixed(1) : '0.0';
      const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : 'C';

      tr.innerHTML = `
        <td><strong>${student.roll}</strong></td>
        <td>${student.name}</td>
        <td>Class ${student.grade}-${student.section}</td>
        <td>${student.subjects.length}</td>
        <td>${pct}% (${grade})</td>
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

      // Event listeners for action buttons
      tr.querySelector('.edit-btn').addEventListener('click', (e) => {
        const roll = e.currentTarget.getAttribute('data-roll');
        this.openModal(roll);
      });

      tr.querySelector('.delete-btn').addEventListener('click', (e) => {
        const roll = e.currentTarget.getAttribute('data-roll');
        this.handleDelete(roll);
      });

      tbody.appendChild(tr);
    });
  },

  openModal(roll = null) {
    const modal = document.getElementById('student-modal');
    const modalTitle = document.getElementById('modal-title');
    const rollInput = document.getElementById('form-roll');
    const studentForm = document.getElementById('student-form');
    
    studentForm.reset();
    document.getElementById('form-subjects-container').innerHTML = '';

    if (roll) {
      // Edit mode
      this.editingRoll = roll;
      modalTitle.textContent = 'Edit Student Record';
      rollInput.disabled = true; // Roll number is the unique identifier, cannot change

      const student = this.students.find(s => s.roll === roll);
      if (student) {
        document.getElementById('form-roll').value = student.roll;
        document.getElementById('form-name').value = student.name;
        document.getElementById('form-grade').value = student.grade;
        document.getElementById('form-section').value = student.section;
        document.getElementById('form-exam').value = student.exam || 'Final Exam';
        document.getElementById('form-session').value = student.session || '2025-2026';
        document.getElementById('form-attendance').value = student.attendance.replace('%', '');
        document.getElementById('form-remarks').value = student.remarks || '';

        student.subjects.forEach(subject => {
          this.addSubjectRow(subject.name, subject.max, subject.obtained);
        });
      }
    } else {
      // Create mode
      this.editingRoll = null;
      modalTitle.textContent = 'Add New Student Record';
      rollInput.disabled = false;
      
      // Load default subjects for class 10 initially
      this.populateDefaultSubjects('10');
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden'; // Lock background scrolling
  },

  closeModal() {
    const modal = document.getElementById('student-modal');
    modal.classList.remove('active');
    document.body.style.overflow = ''; // Unlock scrolling
    this.editingRoll = null;
  },

  populateDefaultSubjects(grade) {
    const container = document.getElementById('form-subjects-container');
    container.innerHTML = '';

    let defaults = [];
    if (grade === '10') {
      defaults = [
        { name: 'Mathematics', max: 100 },
        { name: 'English', max: 100 },
        { name: 'Science', max: 100 },
        { name: 'History', max: 100 },
        { name: 'Computer Science', max: 100 }
      ];
    } else {
      defaults = [
        { name: 'Physics', max: 100 },
        { name: 'Chemistry', max: 100 },
        { name: 'Mathematics', max: 100 },
        { name: 'English', max: 100 },
        { name: 'Physical Education', max: 50 }
      ];
    }

    defaults.forEach(subj => {
      this.addSubjectRow(subj.name, subj.max, '');
    });
  },

  addSubjectRow(name = '', max = 100, obtained = '') {
    const container = document.getElementById('form-subjects-container');
    const row = document.createElement('div');
    row.className = 'subject-form-row';
    row.innerHTML = `
      <input type="text" class="subj-name-input" placeholder="Subject Name" value="${name}" required />
      <input type="number" class="subj-max-input" placeholder="Max" min="1" value="${max}" required />
      <input type="number" class="subj-obtained-input" placeholder="Obtained" min="0" value="${obtained}" required />
      <button type="button" class="remove-subject-btn" title="Remove Subject">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    `;

    row.querySelector('.remove-subject-btn').addEventListener('click', () => {
      // Allow removal only if there is more than 1 subject
      if (container.children.length > 1) {
        row.remove();
      } else {
        this.showNotification('A record must contain at least one subject.', 'warning');
      }
    });

    container.appendChild(row);
  },

  async handleFormSubmit(e) {
    e.preventDefault();

    const rollInput = document.getElementById('form-roll');
    const nameInput = document.getElementById('form-name');
    const gradeSelect = document.getElementById('form-grade');
    const sectionInput = document.getElementById('form-section');
    const examInput = document.getElementById('form-exam');
    const sessionInput = document.getElementById('form-session');
    const attendanceInput = document.getElementById('form-attendance');
    const remarksInput = document.getElementById('form-remarks');

    // Parse subjects
    const subjectRows = document.querySelectorAll('.subject-form-row');
    const subjects = [];
    let validationError = false;

    subjectRows.forEach(row => {
      const name = row.querySelector('.subj-name-input').value.trim();
      const max = Number(row.querySelector('.subj-max-input').value);
      const obtained = Number(row.querySelector('.subj-obtained-input').value);

      if (obtained > max) {
        this.showNotification(`Obtained score (${obtained}) cannot exceed maximum score (${max}) in subject: ${name}`, 'danger');
        validationError = true;
        return;
      }

      subjects.push({ name, max, obtained });
    });

    if (validationError) return;
    if (subjects.length === 0) {
      this.showNotification('At least one subject score must be specified.', 'danger');
      return;
    }

    const payload = {
      roll: rollInput.value.trim(),
      name: nameInput.value.trim(),
      grade: gradeSelect.value,
      section: sectionInput.value.trim().toUpperCase(),
      exam: examInput.value.trim(),
      session: sessionInput.value.trim(),
      attendance: `${attendanceInput.value.trim()}%`,
      remarks: remarksInput.value.trim(),
      subjects
    };

    try {
      if (this.editingRoll) {
        // Edit record
        const updated = await window.API.updateStudent(this.editingRoll, payload);
        this.showNotification(`Successfully updated record for ${updated.name}!`, 'success');
      } else {
        // Add new record
        const created = await window.API.createStudent(payload);
        this.showNotification(`Successfully added record for ${created.name}!`, 'success');
      }

      // Reload dataset and update UI
      const refreshedData = await window.API.getStudents();
      this.updateData(refreshedData);
      
      // Dispatch custom event to notify parent controller to refresh student list representation if needed
      const event = new CustomEvent('studentDataChanged', { detail: refreshedData });
      window.dispatchEvent(event);

      this.closeModal();
    } catch (error) {
      this.showNotification(error.message, 'danger');
    }
  },

  async handleDelete(roll) {
    const student = this.students.find(s => s.roll === roll);
    if (!student) return;

    if (confirm(`Are you sure you want to permanently delete student record: ${student.name} (${student.roll})?`)) {
      try {
        await window.API.deleteStudent(roll);
        this.showNotification(`Successfully deleted record for ${student.name}!`, 'success');

        const refreshedData = await window.API.getStudents();
        this.updateData(refreshedData);

        const event = new CustomEvent('studentDataChanged', { detail: refreshedData });
        window.dispatchEvent(event);
      } catch (error) {
        this.showNotification(error.message, 'danger');
      }
    }
  },

  showNotification(message, type = 'success') {
    // Premium toaster notification
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    // Fade-in trigger
    setTimeout(() => toast.classList.add('show'), 10);

    // Auto-remove after 4 seconds
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
};
