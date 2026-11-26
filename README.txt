BIT3360 DATABASE SECURITY PROTOTYPE
===================================

WHAT THIS PROJECT DEMONSTRATES
- MySQL authentication using separate database accounts.
- Role-Based Access Control (RBAC) and least privilege.
- Admin: view, add, edit and delete student records; view audit log.
- Registrar: view, add and edit student records; cannot delete or view audit log.
- Viewer/student: can view ONLY the ZUT001 record through a restricted MySQL view; cannot add, edit, delete or view the audit log.
- Marks field (0-100), visible in student records and editable by Admin/Registrar.
- Parameterised SQL queries (mysql2 execute with placeholders).
- Audit logging for successful login, viewing, adding, editing, deleting and logout.
- Browser communicates with Node/Express; it never connects directly to MySQL.

REQUIREMENTS
- MySQL 8.0+
- Node.js LTS (includes npm)
- MySQL Workbench (recommended)

INSTALL / RUN
1. Extract the ZIP into a folder, for example:
   C:\Users\YourName\Downloads\Database_Security_MySQL_Web_Prototype
2. Open MySQL Workbench and connect as root.
3. Open setup.sql and execute the entire script.
   IMPORTANT: The script preserves existing student records. It adds the marks
   column to an older students table if needed. It recreates the three demo
   database accounts and roles, so use the credentials listed below afterwards.
4. Open Command Prompt in the extracted project folder.
5. Run: npm install
6. Run: npm start
7. Open: http://localhost:3000

DEMO LOGINS
- viewer / Viewer@123       (sees only student ZUT001)
- registrar / Registrar@123 (view, add, edit; no delete)
- admin_demo / Admin@123    (full student management and audit log)

VIEWER RECORD MAPPING
The coursework demo has one Viewer login. It is assigned to ZUT001 through the
MySQL view named viewer_student_record. The Viewer role has SELECT permission
on that view and deliberately has NO SELECT permission on the full students
table. To assign the demo Viewer to a different student, edit the WHERE clause
in the CREATE OR REPLACE VIEW statement in setup.sql, then rerun setup.sql.
For multiple real student logins, create separate accounts and separate
student-specific views or implement a carefully tested identity-to-student
mapping in the backend.

MARKS
Marks are DECIMAL(5,2), limited by the application to 0-100. The SQL table
constraint also checks the valid range on supported MySQL versions.

IMPORTANT NOTES
- The supplied passwords are coursework demonstration credentials only.
  Do not reuse them for personal accounts or expose this demo to the internet.
- This is a teaching prototype, not a production-ready student information
  system. Production systems need hardened session storage, password hashing,
  HTTPS, CSRF protection, rate limiting, secret management and stronger audit
  controls.
- If npm start says the port is already in use, stop the previous server with
  Ctrl+C in its Command Prompt, then run npm start again.
