-- BIT3360 Database Security Prototype
-- Run this script in MySQL Workbench while connected as root.
-- It preserves existing student records. Demo accoaunts/roles are recreated.
CREATE DATABASE IF NOT EXISTS student_security;
USE student_security;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_no VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  programme VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  marks DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_student_marks CHECK (marks >= 0 AND marks <= 100)
);

-- Upgrade an older installation without deleting its data.
DELIMITER $$
DROP PROCEDURE IF EXISTS add_marks_column_if_missing$$
CREATE PROCEDURE add_marks_column_if_missing()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='student_security' AND table_name='students' AND column_name='marks'
  ) THEN
    ALTER TABLE student_security.students
      ADD COLUMN marks DECIMAL(5,2) NOT NULL DEFAULT 0.00;
  END IF;
END$$
CALL add_marks_column_if_missing()$$
DROP PROCEDURE add_marks_column_if_missing$$
DELIMITER ;

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  action VARCHAR(40) NOT NULL,
  details VARCHAR(500),
  event_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE audit_log
MODIFY COLUMN event_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Sample records are inserted only if their student numbers do not exist.
INSERT IGNORE INTO students(student_no,full_name,programme,email,marks) VALUES
('ZUT001','Mwamba Banda','BSc Information Technology','mwamba@example.test',78.00),
('ZUT002','Chanda Phiri','Diploma in Computer Science','chanda@example.test',85.00),
('ZUT003','Leya Zulu','BSc Information Technology','leya@example.test',67.00),
('ZUT004','James Mwila','BSc Information Technology','james@example.test',90.00);

-- The single demo Viewer account represents student ZUT001.
-- This view exposes only that student's record. The Viewer receives no direct
-- SELECT privilege on the underlying students table.
CREATE OR REPLACE SQL SECURITY DEFINER VIEW viewer_student_record AS
SELECT id, student_no, full_name, programme, email, marks
FROM students
WHERE student_no = 'ZUT001';

-- Recreate the three least-privilege demo accounts and their roles.
DROP USER IF EXISTS 'viewer'@'localhost';
DROP USER IF EXISTS 'registrar'@'localhost';
DROP USER IF EXISTS 'admin_demo'@'localhost';
DROP ROLE IF EXISTS 'viewer_role';
DROP ROLE IF EXISTS 'registrar_role';
DROP ROLE IF EXISTS 'admin_role';

CREATE ROLE 'viewer_role','registrar_role','admin_role';
GRANT SELECT ON student_security.viewer_student_record TO 'viewer_role';
GRANT INSERT ON student_security.audit_log TO 'viewer_role';
GRANT SELECT, INSERT, UPDATE ON student_security.students TO 'registrar_role';
GRANT INSERT ON student_security.audit_log TO 'registrar_role';
GRANT SELECT, INSERT, UPDATE, DELETE ON student_security.students TO 'admin_role';
GRANT SELECT, INSERT ON student_security.audit_log TO 'admin_role';

CREATE USER 'viewer'@'localhost' IDENTIFIED BY 'Viewer@123';
CREATE USER 'registrar'@'localhost' IDENTIFIED BY 'Registrar@123';
CREATE USER 'admin_demo'@'localhost' IDENTIFIED BY 'Admin@123';
GRANT 'viewer_role' TO 'viewer'@'localhost';
GRANT 'registrar_role' TO 'registrar'@'localhost';
GRANT 'admin_role' TO 'admin_demo'@'localhost';
SET DEFAULT ROLE 'viewer_role' TO 'viewer'@'localhost';
SET DEFAULT ROLE 'registrar_role' TO 'registrar'@'localhost';
SET DEFAULT ROLE 'admin_role' TO 'admin_demo'@'localhost';

SHOW GRANTS FOR 'viewer'@'localhost';
SHOW GRANTS FOR 'registrar'@'localhost';
SHOW GRANTS FOR 'admin_demo'@'localhost';
