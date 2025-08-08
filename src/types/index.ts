export interface Admin {
  id: string;
  email: string;
  display_name?: string;
  created_at?: string;
  // Admin data comes from auth.users
}

export interface Student {
  id: string;
  name: string;
  username: string;
  password_hash?: string; // Only for creation, never returned
  created_at?: string;
}

export interface Teacher {
  id: string;
  name: string;
  is_active: boolean;
  created_at?: string;
}

export interface Class {
  id: string;
  name: string;
  description: string;
  teacher_id?: string;
  teacher?: Teacher;
  created_at?: string;
}

export interface Test {
  id: string;
  name: string;
  type: 'number' | 'formula';
  max_value?: number; // Maximum value for numeric tests (e.g., 10.0, 100.0)
  formula?: string; // Only for formula type tests
  description?: string;
  display_order?: number; // Order for student dashboard display (null = hidden)
  is_primary_grade?: boolean; // Whether this test contributes to main course average
  created_at?: string;
}

export interface StudentGrade {
  id: string;
  student_id: string;
  class_id: string;
  teacher_id?: string;
  year: number;
  bimestre: 1 | 2 | 3 | 4;
  
  // Individual test scores (numeric tests only)
  te1?: number;
  te2?: number;
  te3?: number;
  te4?: number;
  lab?: number;
  qz1?: number;
  qz2?: number;
  qz3?: number;
  ee?: number;
  oral?: number;
  
  // Calculated grades (formula-based)
  mte?: number; // Mean of Tests
  mqz?: number; // Mean of Quizzes
  me?: number;  // Mean Everything
  
  // JSON field for test scores (alternative storage format)
  test_scores?: Record<string, any>;
  
  created_at?: string;
  updated_at?: string;
  
  // Relations
  student?: Student;
  class?: Class;
  teacher?: Teacher;
}

// Legacy interface for backward compatibility
export interface Grade {
  id: string;
  student_id: string;
  class_id: string;
  year: number;
  score: number;
  created_at?: string;
  student?: Student;
  class?: Class;
}

export interface AuthContextType {
  user: Admin | Student | null;
  userType: 'admin' | 'student' | null;
  loading: boolean;
  signInAdmin: (email: string, password: string) => Promise<void>;
  signInStudent: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}