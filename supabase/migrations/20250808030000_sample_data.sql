/*
  # Student Grade System - Sample Data Migration
  
  This migration populates the database with sample data for testing and development.
  Run this after the initial schema setup migration.
  
  ## Includes:
  - Demo student accounts
  - Teacher records  
  - Standard Brazilian school tests
  - Formula tests for automatic calculations
  - English course classes
  - Sample student grades with JSON structure
*/

BEGIN;

-- Sample students for testing
INSERT INTO students (name, username, password_hash) VALUES
  ('João Silva', 'joao.silva', 'demo123'),
  ('Maria Santos', 'maria.santos', 'demo123'),
  ('Pedro Costa', 'pedro.costa', 'demo123');

-- Teacher records
INSERT INTO teachers (name) VALUES
  ('Alessandra'),
  ('Ana Luisa'),
  ('Layse'),
  ('Simone'),
  ('Fernanda');

-- Standard Brazilian school tests with dashboard and primary grade configuration
INSERT INTO tests (name, type, max_value, description, display_order, is_primary_grade) VALUES
  ('TE1', 'number', 10.0, 'First Test', 0, FALSE),
  ('TE2', 'number', 10.0, 'Second Test', 1, FALSE),
  ('TE3', 'number', 10.0, 'Third Test', NULL, FALSE),
  ('TE4', 'number', 10.0, 'Fourth Test', NULL, FALSE),
  ('LAB', 'number', 10.0, 'Laboratory Work', NULL, FALSE),
  ('QZ1', 'number', 10.0, 'First Quiz', 2, FALSE),
  ('QZ2', 'number', 10.0, 'Second Quiz', NULL, FALSE),
  ('QZ3', 'number', 10.0, 'Third Quiz', NULL, FALSE),
  ('EE', 'number', 10.0, 'English Exam', 3, FALSE),
  ('OR', 'number', 10.0, 'Oral Exam', NULL, FALSE);

-- Formula tests for automatic calculation with dashboard visibility
INSERT INTO tests (name, type, formula, description, display_order, is_primary_grade) VALUES
  ('MTE', 'formula', 'AVG(TE1, TE2, TE3, TE4)', 'Média Trabalhos Escritos', NULL, FALSE),
  ('MQZ', 'formula', 'AVG(QZ1, QZ2, QZ3)', 'Média de Quizes', NULL, FALSE),
  ('ME', 'formula', '(MTE + MQZ * 2 + EE * 3)/6', 'Média Escrita', 4, TRUE);

-- English course classes
INSERT INTO classes (name, description) VALUES
  ('ECCE', 'Cambridge English: Certificate of Competency in English'),
  ('ECPE', 'Cambridge English: Certificate of Proficiency in English'),
  ('FCE', 'First Certificate in English'),
  ('Engage 1 A', 'Engage Level 1 - Part A'),
  ('Engage 1 B', 'Engage Level 1 - Part B'),
  ('Engage 2 A', 'Engage Level 2 - Part A'),
  ('Engage 2 B', 'Engage Level 2 - Part B'),
  ('Engage 3 A', 'Engage Level 3 - Part A'),
  ('Engage 3 B', 'Engage Level 3 - Part B'),
  ('Engage 3 B (2ª)', 'Engage Level 3 - Part B - Second Edition'),
  ('Engage Starter A', 'Engage Starter Level - Part A'),
  ('Engage Starter B', 'Engage Starter Level - Part B');

-- Sample student grades with JSON structure
INSERT INTO student_grades (student_id, class_id, teacher_id, year, bimestre, test_scores) VALUES
  -- João Silva - Engage 1 A - 1º Bimestre
  ((SELECT id FROM students WHERE username = 'joao.silva'), 
   (SELECT id FROM classes WHERE name = 'Engage 1 A'), 
   (SELECT id FROM teachers WHERE name = 'Alessandra'),
   2024, 1, 
   '{"te1": 8.5, "te2": 7.8, "qz1": 9.0, "ee": 8.2, "mte": 8.15, "mqz": 9.0, "me": 8.4}'::jsonb),
  
  -- João Silva - Engage 1 A - 2º Bimestre
  ((SELECT id FROM students WHERE username = 'joao.silva'), 
   (SELECT id FROM classes WHERE name = 'Engage 1 A'), 
   (SELECT id FROM teachers WHERE name = 'Alessandra'),
   2024, 2, 
   '{"te1": 8.8, "te2": 8.2, "qz1": 8.5, "ee": 8.7, "mte": 8.5, "mqz": 8.5, "me": 8.55}'::jsonb),
  
  -- Maria Santos - Headway 2 A - 1º Bimestre
  ((SELECT id FROM students WHERE username = 'maria.santos'), 
   (SELECT id FROM classes WHERE name = 'Headway 2 A'), 
   (SELECT id FROM teachers WHERE name = 'Ana Luisa'),
   2024, 1, 
   '{"te1": 9.5, "te2": 8.8, "qz1": 9.2, "ee": 8.9, "mte": 9.15, "mqz": 9.2, "me": 9.1}'::jsonb),
  
  -- Pedro Costa - Next Move 1 A - 1º Bimestre (partial grades)
  ((SELECT id FROM students WHERE username = 'pedro.costa'), 
   (SELECT id FROM classes WHERE name = 'Next Move 1 A'), 
   (SELECT id FROM teachers WHERE name = 'Layse'),
   2024, 1, 
   '{"te1": 7.6, "qz1": 8.2, "mte": 7.6, "mqz": 8.2}'::jsonb);

COMMIT;

-- Success messages
DO $$ 
BEGIN 
  RAISE NOTICE '✅ Sample data migration completed successfully!';
  RAISE NOTICE '🚀 Data populated:';
  RAISE NOTICE '   • 3 demo students (joao.silva, maria.santos, pedro.costa)';
  RAISE NOTICE '   • 5 teachers';
  RAISE NOTICE '   • 13 test types (10 numeric + 3 formula tests)';
  RAISE NOTICE '   • 12 English course classes';
  RAISE NOTICE '   • Sample grade records with JSON test scores';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Test Configuration:';
  RAISE NOTICE '   • ME test is set as primary grade (contributes to main average)';
  RAISE NOTICE '   • TE1, TE2, QZ1, EE, ME are visible in student dashboard';
  RAISE NOTICE '   • All other tests are hidden by default';
  RAISE NOTICE '';
  RAISE NOTICE '🔑 Login credentials (username/password):';
  RAISE NOTICE '   • joao.silva / demo123';
  RAISE NOTICE '   • maria.santos / demo123';
  RAISE NOTICE '   • pedro.costa / demo123';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Next steps:';
  RAISE NOTICE '   1. Test the application with sample data';
  RAISE NOTICE '   2. Create new tests through admin UI (/admin/tests)';
  RAISE NOTICE '   3. Configure dashboard visibility and primary grades';
  RAISE NOTICE '   4. Add real students and classes as needed';
END $$;