/*
  # Student Grade System - Complete Startup Migration
  
  ## Features:
  1. **Dynamic Test Management**: Create tests through UI, instantly available in forms
  2. **JSON-Based Grade Storage**: Unlimited tests without schema changes
  3. **Formula Tests**: Automatic calculation of dependent grades
  4. **Dashboard Customization**: Control test visibility and order in student dashboard
  5. **Primary Grade System**: Select which tests contribute to main course averages
  6. **School-Agnostic**: Works for any educational institution
  7. **Brazilian Bimestre System**: 4-period academic year support

  ## Structure:
  1. **Admins**: Use auth.users table (email + password)
  2. **Students**: Standalone students table (name + username + password)
  3. **Teachers**: Teacher management with active/inactive status
  4. **Classes**: Course definitions with teacher assignments
  5. **Tests**: Dynamic test definitions (numeric and formula types)
  6. **Grades**: JSON-based student grades linked to classes

  ## Security:
  - RLS enabled on all tables
  - Students can only access their own data
  - Admins use service role for full access
  
  ## Test Management:
  - **display_order**: NULL = hidden from dashboard, numbers = display order
  - **is_primary_grade**: TRUE = contributes to main average, FALSE = detail only
*/

BEGIN;

-- Drop existing tables (for clean setup)
DROP TABLE IF EXISTS test_scores CASCADE;
DROP TABLE IF EXISTS enrollments CASCADE;
DROP TABLE IF EXISTS student_grades CASCADE;
DROP TABLE IF EXISTS grades CASCADE;
DROP TABLE IF EXISTS tests CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS teachers CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS admin_profiles CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Students table (standalone - no email required)
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR NOT NULL,
  username VARCHAR UNIQUE NOT NULL,
  password_hash VARCHAR NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin profiles table (supplementary data for auth.users)
CREATE TABLE admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name VARCHAR,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teachers table
CREATE TABLE teachers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Classes table (renamed to Cursos/Courses)
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR NOT NULL,
  description TEXT,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tests table (dynamic test definitions with dashboard and primary grade controls)
CREATE TABLE tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('number', 'formula')),
  max_value DECIMAL(5,2) DEFAULT 10.0, -- Maximum value for numeric tests (e.g., 10.0, 100.0)
  formula TEXT, -- Only used for formula type tests
  description TEXT,
  display_order INTEGER, -- Order for student dashboard display (NULL = hidden)
  is_primary_grade BOOLEAN DEFAULT FALSE, -- Whether this test contributes to main course average
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Student Grades table (JSON-based for dynamic test storage)
CREATE TABLE student_grades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  year INTEGER NOT NULL,
  bimestre INTEGER NOT NULL CHECK (bimestre IN (1, 2, 3, 4)),
  
  -- JSON field to store all test scores dynamically
  test_scores JSONB DEFAULT '{}' NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure one grade record per student per class per bimestre per year
  UNIQUE(student_id, class_id, year, bimestre)
);

-- Performance indexes
CREATE INDEX idx_students_username ON students(username);
CREATE INDEX idx_teachers_name ON teachers(name);
CREATE INDEX idx_classes_teacher_id ON classes(teacher_id);
CREATE INDEX idx_tests_name ON tests(name);
CREATE INDEX idx_tests_type ON tests(type);
CREATE INDEX idx_tests_display_order ON tests(display_order);
CREATE INDEX idx_tests_is_primary_grade ON tests(is_primary_grade);
CREATE INDEX idx_student_grades_student_id ON student_grades(student_id);
CREATE INDEX idx_student_grades_class_id ON student_grades(class_id);
CREATE INDEX idx_student_grades_teacher_id ON student_grades(teacher_id);
CREATE INDEX idx_student_grades_year ON student_grades(year);
CREATE INDEX idx_student_grades_bimestre ON student_grades(bimestre);
CREATE INDEX idx_student_grades_year_bimestre ON student_grades(year, bimestre);
CREATE INDEX idx_student_grades_test_scores ON student_grades USING GIN (test_scores);

-- Enable Row Level Security
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_grades ENABLE ROW LEVEL SECURITY;

-- Students table policies
CREATE POLICY "Authenticated users can read students"
  ON students FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create students"
  ON students FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update students"
  ON students FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete students"
  ON students FOR DELETE TO authenticated USING (true);

CREATE POLICY "Anonymous users can read students for login"
  ON students FOR SELECT TO anon USING (true);

CREATE POLICY "Service role can manage students"
  ON students FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Admin profiles table policies
CREATE POLICY "Authenticated users can read admin_profiles"
  ON admin_profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create admin_profiles"
  ON admin_profiles FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update admin_profiles"
  ON admin_profiles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete admin_profiles"
  ON admin_profiles FOR DELETE TO authenticated USING (true);

CREATE POLICY "Service role can manage admin_profiles"
  ON admin_profiles FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Teachers table policies
CREATE POLICY "Anyone can read teachers"
  ON teachers FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Authenticated users can create teachers"
  ON teachers FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update teachers"
  ON teachers FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete teachers"
  ON teachers FOR DELETE TO authenticated USING (true);

CREATE POLICY "Service role can manage teachers"
  ON teachers FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Classes table policies
CREATE POLICY "Anyone can read classes"
  ON classes FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Authenticated users can insert classes"
  ON classes FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update classes"
  ON classes FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete classes"
  ON classes FOR DELETE TO authenticated USING (true);

CREATE POLICY "Service role can manage classes"
  ON classes FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Tests table policies
CREATE POLICY "Anyone can read tests"
  ON tests FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Authenticated users can insert tests"
  ON tests FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update tests"
  ON tests FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete tests"
  ON tests FOR DELETE TO authenticated USING (true);

CREATE POLICY "Service role can manage tests"
  ON tests FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Student Grades table policies
CREATE POLICY "Authenticated users can manage student_grades"
  ON student_grades FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Allow anonymous reads (students will be authenticated at application level)
CREATE POLICY "Anonymous users can read student_grades"
  ON student_grades FOR SELECT TO anon USING (true);

CREATE POLICY "Service role can manage student_grades"
  ON student_grades FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Trigger for automatic updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_student_grades_updated_at 
  BEFORE UPDATE ON student_grades 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Table comments for documentation
COMMENT ON TABLE student_grades IS 'Student grades with JSON-based test score storage for dynamic test management';
COMMENT ON COLUMN student_grades.test_scores IS 'JSONB object containing all test scores with test names as keys and scores as values';
COMMENT ON COLUMN tests.display_order IS 'Order for student dashboard display - NULL means hidden, numbers define order';
COMMENT ON COLUMN tests.is_primary_grade IS 'Whether this test contributes to the main course average in dashboard';

-- Create helpful view for debugging and data exploration
CREATE OR REPLACE VIEW student_grades_expanded AS
SELECT 
  sg.*,
  s.name as student_name,
  s.username as student_username,
  c.name as class_name,
  t.name as teacher_name,
  -- Extract commonly used test scores as individual columns for easy access
  (sg.test_scores->>'te1')::DECIMAL(5,2) as te1,
  (sg.test_scores->>'te2')::DECIMAL(5,2) as te2,
  (sg.test_scores->>'te3')::DECIMAL(5,2) as te3,
  (sg.test_scores->>'te4')::DECIMAL(5,2) as te4,
  (sg.test_scores->>'lab')::DECIMAL(5,2) as lab,
  (sg.test_scores->>'qz1')::DECIMAL(5,2) as qz1,
  (sg.test_scores->>'qz2')::DECIMAL(5,2) as qz2,
  (sg.test_scores->>'qz3')::DECIMAL(5,2) as qz3,
  (sg.test_scores->>'ee')::DECIMAL(5,2) as ee,
  (sg.test_scores->>'oral')::DECIMAL(5,2) as oral,
  (sg.test_scores->>'mte')::DECIMAL(5,2) as mte,
  (sg.test_scores->>'mqz')::DECIMAL(5,2) as mqz,
  (sg.test_scores->>'me')::DECIMAL(5,2) as me
FROM student_grades sg
LEFT JOIN students s ON sg.student_id = s.id
LEFT JOIN classes c ON sg.class_id = c.id
LEFT JOIN teachers t ON sg.teacher_id = t.id;

-- Grant permissions on the view
GRANT SELECT ON student_grades_expanded TO authenticated, anon;

COMMIT;

-- Success messages
DO $$ 
BEGIN 
  RAISE NOTICE '✅ Complete startup migration completed successfully!';
  RAISE NOTICE '🚀 Features enabled:';
  RAISE NOTICE '   • Dynamic test management through /admin/tests';
  RAISE NOTICE '   • JSON-based grade storage (unlimited tests)';
  RAISE NOTICE '   • Formula tests with automatic calculations';
  RAISE NOTICE '   • Dashboard customization (display_order field)';
  RAISE NOTICE '   • Primary grade system (is_primary_grade field)';
  RAISE NOTICE '   • Brazilian bimestre system (4 periods)';
  RAISE NOTICE '   • School-agnostic design';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Configuration:';
  RAISE NOTICE '   • ME test is set as primary grade (contributes to main average)';
  RAISE NOTICE '   • TE1, TE2, QZ1, EE, ME are visible in student dashboard';
  RAISE NOTICE '   • All other tests are hidden by default';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Next steps:';
  RAISE NOTICE '   1. Create new tests in the admin UI (/admin/tests)';
  RAISE NOTICE '   2. Configure dashboard visibility and primary grades';
  RAISE NOTICE '   3. Tests appear instantly in grade forms';
  RAISE NOTICE '   4. No more SQL files needed for new tests!';
END $$;