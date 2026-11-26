# SecureDesk – Database Security Prototype

**Course:** BIT3360 – Database Security  
**Institution:** Zambia University College of Technology

## 1. Project Description

SecureDesk is a student records management prototype developed to demonstrate database security concepts. It provides different levels of access depending on the user's role.

## 2. Security Features

The system demonstrates:

- User authentication.
- Role-Based Access Control (RBAC).
- Least Privilege Principle.
- Parameterized SQL queries.
- Audit logging.
- Restricted access to student records.

## 3. Technologies Used

- MySQL
- Node.js
- Express.js
- HTML
- CSS
- JavaScript

## 4. Requirements

Before running the project, install:

- Node.js
- MySQL Server
- MySQL Workbench (recommended)

## 5. How to Run the Project

1. Start your MySQL Server.
2. Open MySQL Workbench.
3. Open and execute the `setup.sql` file.
4. Open Command Prompt in the project folder.
5. Install the project dependencies:

   `npm install`

6. Start the application:

   `npm start`

7. Open your browser and visit:

   `http://localhost:3000`

Keep the Command Prompt open while using the application.

**Note:** The MySQL connection settings in `server.js` must match your local MySQL configuration.

## 6. Demonstration Accounts

| Role | Username | Password |
|---|---|---|
| Viewer | viewer | Viewer@123 |
| Registrar | registrar | Registrar@123 |
| Administrator | admin_demo | Admin@123 |

These are demonstration accounts created for academic purposes only.

## 7. Project Files

- `setup.sql` – Creates the database, tables, roles, permissions and demonstration accounts.
- `server.js` – Contains the backend application and API.
- `package.json` – Contains project dependencies and start command.
- `package-lock.json` – Records installed dependency versions.
- `public/` – Contains the frontend HTML, CSS and JavaScript files.

## 8. Important Note

This is an academic prototype developed for demonstration and learning purposes. It is not intended for production use.
