const express = require('express');
const mysql = require('mysql2/promise');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const roles = { viewer: 'viewer', registrar: 'registrar', admin_demo: 'admin' };
const sessions = new Map(); // Simplified in-memory sessions for coursework demonstration only.

async function db(user, password) {
  if (!Object.prototype.hasOwnProperty.call(roles, user)) throw new Error('Invalid credentials');
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost', port: Number(process.env.DB_PORT || 3306),
    user, password, database: 'student_security'
  });
  await c.query('SET ROLE DEFAULT');
  return c;
}
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  req.session = sessions.get(token);
  if (!req.session) return res.status(401).json({ error: 'Please sign in again.' });
  req.token = token;
  next();
}
function requireRole(...allowed) {
  return (req, res, next) => allowed.includes(req.session.role)
    ? next() : res.status(403).json({ error: 'Access denied for this account.' });
}
async function withDb(req, res, task) {
  let c;
  try { c = await db(req.session.user, req.session.password); res.json(await task(c)); }
  catch (e) {
    const denied = /ACCESS_DENIED|TABLEACCESS_DENIED|SPECIFIC_ACCESS_DENIED/.test(e.code || '');
    res.status(denied ? 403 : 400).json({ error: denied ? 'MySQL denied this operation: insufficient permission.' : e.message });
  } finally { if (c) await c.end(); }
}
async function audit(c, username, action, details) {
  await c.execute('INSERT INTO audit_log(username,action,details) VALUES(?,?,?)', [username, action, details || '']);
}

app.post('/api/login', async (req, res) => {
  let c;
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    c = await db(username, password);
    await audit(c, username, 'LOGIN_SUCCESS', 'Web login');
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { user: username, password, role: roles[username] });
    res.json({ token, username, role: roles[username] });
  } catch (e) {
    console.error('LOGIN ERROR:', e);
    res.status(401).json({ error: 'Login failed. Check the demo username and password.' });
  } finally { if (c) await c.end(); }
});

app.get('/api/students', auth, (req, res) => withDb(req, res, async c => {
  // Viewer queries a restricted MySQL view, not the full students table.
  const sql = req.session.role === 'viewer'
    ? 'SELECT id,student_no,full_name,programme,email,marks FROM viewer_student_record'
    : 'SELECT id,student_no,full_name,programme,email,marks FROM students ORDER BY id';
  const [rows] = await c.execute(sql);
  await audit(c, req.session.user, 'VIEW_STUDENTS', rows.length + ' row(s)');
  return rows;
}));

app.post('/api/students', auth, requireRole('admin', 'registrar'), (req, res) => withDb(req, res, async c => {
  const { student_no, full_name, programme, email } = req.body;
  const marks = Number(req.body.marks ?? 0);
  if (![student_no, full_name, programme, email].every(v => typeof v === 'string' && v.trim())) throw new Error('All student fields are required.');
  if (!Number.isFinite(marks) || marks < 0 || marks > 100) throw new Error('Marks must be between 0 and 100.');
  const [result] = await c.execute(
    'INSERT INTO students(student_no,full_name,programme,email,marks) VALUES(?,?,?,?,?)',
    [student_no.trim(), full_name.trim(), programme.trim(), email.trim(), marks]
  );
  await audit(c, req.session.user, 'ADD_STUDENT', 'id=' + result.insertId);
  return { message: 'Student added successfully.' };
}));

app.put('/api/students/:id', auth, requireRole('admin', 'registrar'), (req, res) => withDb(req, res, async c => {
  const id = Number(req.params.id);
  const { full_name, programme, email } = req.body;
  const marks = Number(req.body.marks);
  if (!Number.isInteger(id) || id < 1 || ![full_name, programme, email].every(v => typeof v === 'string' && v.trim())) throw new Error('Enter a valid ID, name, programme and email.');
  if (!Number.isFinite(marks) || marks < 0 || marks > 100) throw new Error('Marks must be between 0 and 100.');
  const [result] = await c.execute(
    'UPDATE students SET full_name=?,programme=?,email=?,marks=? WHERE id=?',
    [full_name.trim(), programme.trim(), email.trim(), marks, id]
  );
  if (!result.affectedRows) throw new Error('Student record not found.');
  await audit(c, req.session.user, 'UPDATE_STUDENT', 'id=' + id);
  return { message: 'Student record updated successfully.' };
}));

app.delete('/api/students/:id', auth, requireRole('admin'), (req, res) => withDb(req, res, async c => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new Error('Invalid student ID.');
  const [result] = await c.execute('DELETE FROM students WHERE id=?', [id]);
  if (!result.affectedRows) throw new Error('Student record not found.');
  await audit(c, req.session.user, 'DELETE_STUDENT', 'id=' + id);
  return { message: 'Student deleted successfully.' };
}));

app.get('/api/audit', auth, requireRole('admin'), (req, res) => withDb(req, res, async c => {
  const [rows] = await c.execute('SELECT id,username,action,details,event_time FROM audit_log ORDER BY id DESC LIMIT 100');
  return rows;
}));

app.post('/api/logout', auth, async (req, res) => {
  let c;
  try { c = await db(req.session.user, req.session.password); await audit(c, req.session.user, 'LOGOUT', 'Web logout'); }
  catch (e) { console.error('Logout audit failed:', e.message); }
  finally { if (c) await c.end(); sessions.delete(req.token); }
  res.json({ message: 'Logged out.' });
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => console.log(`Open http://localhost:${PORT}`));
