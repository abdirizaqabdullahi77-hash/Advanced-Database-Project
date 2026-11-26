let token = '', role = '', editingId = null;

const $ = id => document.getElementById(id);

// API CONNECTION
async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    }
  });

  const data = await response.json();

  if (!response.ok) throw new Error(data.error || 'Request failed');

  return data;
}

// SECURITY: ESCAPE DISPLAYED DATA
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function say(message, bad = false) {
  $('msg').textContent = message;
  $('msg').style.color = bad ? '#b42318' : '#087f80';
}

// NAVIGATION
function showPage(page) {
  $('directoryPage').classList.toggle('hide', page !== 'directory');
  $('rolesPage').classList.toggle('hide', page !== 'roles');
  $('auditPage').classList.toggle('hide', page !== 'audit');

  $('navDirectory').classList.toggle('active', page === 'directory');
  $('navRoles').classList.toggle('active', page === 'roles');
  $('navAudit').classList.toggle('active', page === 'audit');

  const titles = {
    directory: 'Student records',
    roles: 'Role-Based Access Control',
    audit: 'Audit Activity'
  };

  document.querySelector('header h1').textContent = titles[page];
}

$('navDirectory').onclick = () => showPage('directory');

$('navRoles').onclick = () => showPage('roles');

$('navAudit').onclick = async () => {
  showPage('audit');
  await loadAudit();
};

// FORM FUNCTIONS
function resetForm() {
  editingId = null;
  $('formTitle').textContent = 'Add a student';
  $('save').textContent = 'Save student';

  ['no', 'name', 'prog', 'email', 'marks'].forEach(id => {
    $(id).value = '';
  });

  $('no').disabled = false;
  $('form').classList.add('hide');
}

function formValues() {
  return {
    student_no: $('no').value.trim(),
    full_name: $('name').value.trim(),
    programme: $('prog').value.trim(),
    email: $('email').value.trim(),
    marks: Number($('marks').value)
  };
}

// LOGIN
$('sign').onclick = async () => {
  $('err').textContent = '';

  try {
    const data = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        username: $('username').value.trim(),
        password: $('password').value
      })
    });

    token = data.token;
    role = data.role;

    $('login').classList.add('hide');
    $('workspace').classList.remove('hide');
    $('logout').classList.remove('hide');

    $('role').textContent = role;

    const isViewer = role === 'viewer';
    const isAdmin = role === 'admin';
    const canManage = isAdmin || role === 'registrar';

    $('toggle').classList.toggle('hide', !canManage);
    $('auditPanel').classList.toggle('hide', !isAdmin);
    $('navAudit').classList.toggle('hide', !isAdmin);

    $('viewerNote').classList.toggle('hide', !isViewer);

    $('directoryTitle').textContent =
      isViewer ? 'My academic record' : 'Student directory';

    $('directoryHint').textContent =
      isViewer
        ? 'Only the student record assigned to this account is displayed.'
        : 'Actions are controlled by your assigned permissions.';

    showPage('directory');

    await load();

  } catch (error) {
    $('err').textContent = error.message;
  }
};

// LOAD STUDENT RECORDS
async function load() {
  try {
    const students = await api('/api/students');

    $('count').textContent = students.length;

    $('rows').innerHTML = students.map(student => {
      let actions = '—';

      if (role === 'admin' || role === 'registrar') {
        actions = `
          <button class="small" onclick="editStudent(${Number(student.id)})">
            Edit
          </button>
        `;
      }

      if (role === 'admin') {
        actions += `
          <button class="small danger"
            onclick="deleteStudent(${Number(student.id)})">
            Delete
          </button>
        `;
      }
return `
  <tr>
    <td>${Number(student.id)}</td>
    <td>${esc(student.student_no)}</td>
    <td>${esc(student.full_name)}</td>
    <td>${esc(student.programme)}</td>
    <td>${esc(student.email)}</td>
    <td>${Number(student.marks).toFixed(2)}</td>
    <td>${actions}</td>
  </tr>
`;
    }).join('');

  } catch (error) {
    say(error.message, true);
  }
}

// EDIT STUDENT
window.editStudent = async id => {
  try {
    const students = await api('/api/students');
    const student = students.find(s => Number(s.id) === Number(id));

    if (!student) {
      say('Student record not found.', true);
      return;
    }

    editingId = id;

    $('formTitle').textContent = 'Edit student';
    $('save').textContent = 'Update student';

    $('no').value = student.student_no;
    $('name').value = student.full_name;
    $('prog').value = student.programme;
    $('email').value = student.email;
    $('marks').value = student.marks;

    $('no').disabled = true;
    $('form').classList.remove('hide');

    $('form').scrollIntoView({ behavior: 'smooth' });

  } catch (error) {
    say(error.message, true);
  }
};

// DELETE STUDENT
window.deleteStudent = async id => {
  if (role !== 'admin') {
    say('You do not have permission to delete records.', true);
    return;
  }

  if (!confirm('Are you sure you want to delete this student record?')) {
    return;
  }

  try {
    await api('/api/students/' + id, {
      method: 'DELETE'
    });

    say('Student record deleted successfully.');
    await load();

  } catch (error) {
    say(error.message, true);
  }
};

// SHOW ADD STUDENT FORM
$('toggle').onclick = () => {
  editingId = null;

  $('formTitle').textContent = 'Add a student';
  $('save').textContent = 'Save student';

  ['no', 'name', 'prog', 'email', 'marks'].forEach(id => {
    $(id).value = '';
  });

  $('no').disabled = false;
  $('form').classList.remove('hide');
};

// SAVE OR UPDATE STUDENT
$('save').onclick = async () => {
  if (role !== 'admin' && role !== 'registrar') {
    say('You do not have permission to manage records.', true);
    return;
  }

  const student = formValues();

  if (
    !student.student_no ||
    !student.full_name ||
    !student.programme ||
    !student.email ||
    $('marks').value === ''
  ) {
    say('Please fill in all fields.', true);
    return;
  }

  if (
    !Number.isFinite(student.marks) ||
    student.marks < 0 ||
    student.marks > 100
  ) {
    say('Marks must be between 0 and 100.', true);
    return;
  }

  try {
    if (editingId !== null) {
      await api('/api/students/' + editingId, {
        method: 'PUT',
        body: JSON.stringify(student)
      });

      say('Student record updated successfully.');

    } else {
      await api('/api/students', {
        method: 'POST',
        body: JSON.stringify(student)
      });

      say('Student record added successfully.');
    }

    resetForm();
    await load();

  } catch (error) {
    say(error.message, true);
  }
};

// CANCEL FORM
$('cancel').onclick = () => {
  resetForm();
  say('Operation cancelled.');
};

// REFRESH STUDENT RECORDS
$('refresh').onclick = async () => {
  await load();
  say('Student records refreshed.');
};

// LOAD AUDIT LOG
async function loadAudit() {
  if (role !== 'admin') return;

  try {
    const logs = await api('/api/audit');

    $('logs').innerHTML = logs.map(log => `
      <div class="log">
        <strong>${esc(log.action)}</strong>
        <br>
        ${esc(log.event_time)}
        · ${esc(log.username)}
        · ${esc(log.details)}
      </div>
    `).join('');

    if (logs.length === 0) {
      $('logs').textContent = 'No audit activity found.';
    }

  } catch (error) {
    $('logs').textContent = error.message;
  }
}

// VIEW AUDIT LOG
$('audit').onclick = loadAudit;

// REFRESH AUDIT LOG
$('refreshAudit').onclick = loadAudit;

// LOGOUT
$('logout').onclick = async () => {
  try {
    await api('/api/logout', {
      method: 'POST'
    });
  } catch (error) {
    console.log('Logout request:', error.message);
  }

  token = '';
  role = '';
  editingId = null;

  resetForm();

  $('workspace').classList.add('hide');
  $('login').classList.remove('hide');
  $('logout').classList.add('hide');

  $('username').value = '';
  $('password').value = '';
  $('err').textContent = '';

  $('navAudit').classList.remove('hide');

  showPage('directory');
};