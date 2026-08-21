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

  // Setup navigation back buttons
  const backBtn = document.getElementById('back-btn');
  const cancelBtn = document.getElementById('cancel-form-btn');
  
  const returnToDashboard = () => {
    window.location.href = 'admin-dashboard.html';
  };
  backBtn.addEventListener('click', returnToDashboard);
  cancelBtn.addEventListener('click', returnToDashboard);

  // Form selections
  const studentForm = document.getElementById('student-form');
  const rollInput = document.getElementById('form-roll');
  const nameInput = document.getElementById('form-name');
  const gradeSelect = document.getElementById('form-grade');
  const sectionInput = document.getElementById('form-section');
  const examInput = document.getElementById('form-exam');
  const sessionInput = document.getElementById('form-session');
  const attendanceInput = document.getElementById('form-attendance');
  const remarksInput = document.getElementById('form-remarks');
  const addSubjectRowBtn = document.getElementById('add-subject-row-btn');
  const subjectsContainer = document.getElementById('form-subjects-container');

  // Query parameter checks for Edit mode
  const urlParams = new URLSearchParams(window.location.search);
  const editRoll = urlParams.get('roll');
  let isEditMode = false;

  // Add subject row helper
  const addSubjectRow = (name = '', max = 100, obtained = '') => {
    const row = document.createElement('div');
    row.className = 'subject-form-row';
    row.innerHTML = `
      <input type="text" class="subj-name-input" placeholder="Subject Name" value="${name}" required />
      <input type="number" class="subj-max-input" placeholder="Max Marks" min="1" value="${max}" required />
      <input type="number" class="subj-obtained-input" placeholder="Obtained Marks" min="0" value="${obtained}" required />
      <button type="button" class="remove-subject-btn" title="Remove Subject">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    `;

    row.querySelector('.remove-subject-btn').addEventListener('click', () => {
      if (subjectsContainer.children.length > 1) {
        row.remove();
      } else {
        window.Toast.show('A student record must have at least one subject score.', 'warning');
      }
    });

    subjectsContainer.appendChild(row);
  };

  // Populate preset templates
  const populateDefaultSubjects = (grade) => {
    subjectsContainer.innerHTML = '';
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
    defaults.forEach(subj => addSubjectRow(subj.name, subj.max, ''));
  };

  addSubjectRowBtn.addEventListener('click', () => addSubjectRow());
  
  gradeSelect.addEventListener('change', () => {
    if (!isEditMode) {
      populateDefaultSubjects(gradeSelect.value);
    }
  });

  // Evaluate routing mode
  if (editRoll) {
    isEditMode = true;
    document.getElementById('page-action-title').textContent = 'Edit Student Portfolio';
    document.getElementById('form-title').textContent = 'Edit Student Record';
    rollInput.disabled = true; // Roll is database key

    try {
      const students = await window.API.getStudents();
      const student = students.find(s => s.roll === editRoll);

      if (student) {
        rollInput.value = student.roll;
        nameInput.value = student.name;
        gradeSelect.value = student.grade;
        sectionInput.value = student.section;
        examInput.value = student.exam || 'Final Exam';
        sessionInput.value = student.session || '2025-2026';
        attendanceInput.value = student.attendance.replace('%', '');
        remarksInput.value = student.remarks || '';

        subjectsContainer.innerHTML = '';
        student.subjects.forEach(subj => addSubjectRow(subj.name, subj.max, subj.obtained));
      } else {
        alert(`Student with roll number ${editRoll} does not exist.`);
        returnToDashboard();
      }
    } catch (error) {
      console.error(error);
      window.Toast.show('Error fetching student profile details.', 'danger');
    }
  } else {
    isEditMode = false;
    document.getElementById('page-action-title').textContent = 'Create Student Portfolio';
    document.getElementById('form-title').textContent = 'Add New Student Record';
    rollInput.disabled = false;
    populateDefaultSubjects('10');
  }

  // Handle Form Submissions
  studentForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Verify marks
    const subjectRows = document.querySelectorAll('.subject-form-row');
    const subjects = [];
    let validationError = false;

    subjectRows.forEach(row => {
      const name = row.querySelector('.subj-name-input').value.trim();
      const max = Number(row.querySelector('.subj-max-input').value);
      const obtained = Number(row.querySelector('.subj-obtained-input').value);

      if (obtained > max) {
        window.Toast.show(`Obtained score (${obtained}) cannot exceed maximum (${max}) in subject: ${name}`, 'danger');
        validationError = true;
        return;
      }
      subjects.push({ name, max, obtained });
    });

    if (validationError) return;
    if (subjects.length === 0) {
      window.Toast.show('At least one subject must be defined.', 'danger');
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
      if (isEditMode) {
        await window.API.updateStudent(editRoll, payload);
        // We set a flag in sessionStorage to notify the dashboard page of success
        sessionStorage.setItem('toast_message', `Successfully updated record for ${payload.name}!`);
        sessionStorage.setItem('toast_type', 'success');
      } else {
        await window.API.createStudent(payload);
        sessionStorage.setItem('toast_message', `Successfully created record for ${payload.name}!`);
        sessionStorage.setItem('toast_type', 'success');
      }
      returnToDashboard();
    } catch (error) {
      window.Toast.show(error.message, 'danger');
    }
  });

  // Display toast alerts forwarded from other redirects if any
  const cachedToastMsg = sessionStorage.getItem('toast_message');
  const cachedToastType = sessionStorage.getItem('toast_type') || 'success';
  if (cachedToastMsg) {
    window.Toast.show(cachedToastMsg, cachedToastType);
    sessionStorage.removeItem('toast_message');
    sessionStorage.removeItem('toast_type');
  }
});
