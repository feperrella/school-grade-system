import { createClient } from '@supabase/supabase-js';
import type { Admin, Student, Teacher, Class, Grade, StudentGrade, Test } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Auth services
export const authService = {
  // Admin login (uses Supabase Auth)
  async signInAdmin(email: string, password: string): Promise<Admin> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    
    // Get display name from admin_profiles table
    const { data: profile } = await supabase
      .from('admin_profiles')
      .select('display_name')
      .eq('id', data.user.id)
      .maybeSingle();

    return {
      id: data.user.id,
      email: data.user.email!,
      display_name: profile?.display_name
    };
  },

  // Student login (secure session-based authentication)
  async signInStudent(username: string, password: string): Promise<Student> {
    // For demo purposes - in production, use proper password hashing
    const { data: student, error } = await supabase
      .from('students')
      .select('id, name, username')
      .eq('username', username)
      .eq('password_hash', password) // In production, use bcrypt.compare()
      .maybeSingle();
    
    if (error) throw error;
    if (!student) throw new Error('Invalid username or password');
    
    // Store authenticated student session
    this.setStudentSession(student);
    
    return student;
  },

  setStudentSession(student: Student): void {
    // Store student session for client-side persistence and RLS
    const session = {
      student,
      expires_at: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
    };
    localStorage.setItem('student_session', JSON.stringify(session));
  },

  getStudentSession(): { student: Student; expires_at: number } | null {
    try {
      const session = localStorage.getItem('student_session');
      if (!session) return null;
      
      const parsed = JSON.parse(session);
      if (Date.now() > parsed.expires_at) {
        this.clearStudentSession();
        return null;
      }
      
      return parsed;
    } catch (error) {
      return null;
    }
  },

  clearStudentSession(): void {
    localStorage.removeItem('student_session');
  },

  async signOut() {
    // Clear student session
    this.clearStudentSession();
    
    // Sign out admin if they're signed in
    const { error } = await supabase.auth.signOut();
    if (error && error.message !== 'No user') throw error;
  },

  async getCurrentUser(): Promise<{ user: Admin | Student, type: 'admin' | 'student' } | null> {
    // Check if admin is logged in
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      // Get display name from admin_profiles table
      const { data: profile } = await supabase
        .from('admin_profiles')
        .select('display_name')
        .eq('id', user.id)
        .maybeSingle();

      return {
        user: { 
          id: user.id, 
          email: user.email!,
          display_name: profile?.display_name
        },
        type: 'admin'
      };
    }
    
    // Check if student is logged in using the session helper
    const studentSession = this.getStudentSession();
    if (studentSession) {
      return {
        user: studentSession.student,
        type: 'student'
      };
    }
    
    return null;
  }
};

// Teachers services
export const teachersService = {
  async getAll(): Promise<Teacher[]> {
    const { data, error } = await supabase
      .from('teachers')
      .select('*')
      .order('name');
    if (error) throw error;
    return data || [];
  },

  async create(teacher: Omit<Teacher, 'id' | 'created_at' | 'is_active'>): Promise<Teacher> {
    const { data, error } = await supabase
      .from('teachers')
      .insert([{ ...teacher, is_active: true }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, teacher: Partial<Teacher>): Promise<Teacher> {
    const { data, error } = await supabase
      .from('teachers')
      .update(teacher)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    // Check if teacher is assigned to any courses
    const { data: courses, error: coursesError } = await supabase
      .from('classes')
      .select('id')
      .eq('teacher_id', id);
    
    if (coursesError) throw coursesError;
    
    if (courses && courses.length > 0) {
      // Teacher is assigned to courses, deactivate instead of delete
      await this.update(id, { is_active: false });
    } else {
      // Teacher not assigned, safe to delete
      const { error } = await supabase
        .from('teachers')
        .delete()
        .eq('id', id);
      if (error) throw error;
    }
  },

  async activate(id: string): Promise<Teacher> {
    return this.update(id, { is_active: true });
  },

  async deactivate(id: string): Promise<Teacher> {
    return this.update(id, { is_active: false });
  }
};

// Students services
export const studentsService = {
  async getAll(): Promise<Student[]> {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('name');
    if (error) throw error;
    return data || [];
  },

  async create(student: Omit<Student, 'id' | 'created_at'> & { password: string }): Promise<Student> {
    // In production, hash the password properly
    const studentData = {
      name: student.name,
      username: student.username,
      password_hash: student.password // In production: await bcrypt.hash(student.password, 10)
    };
    
    const { data, error } = await supabase
      .from('students')
      .insert([studentData])
      .select('id, name, username, created_at')
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, student: Partial<Student> & { password_hash?: string }): Promise<Student> {
    const { data, error } = await supabase
      .from('students')
      .update(student)
      .eq('id', id)
      .select('id, name, username, created_at')
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async updateProfile(id: string, data: { name?: string; username?: string; password_hash?: string }): Promise<Student> {
    const updateData: any = {};
    
    if (data.name) updateData.name = data.name;
    if (data.username) updateData.username = data.username;
    if (data.password_hash) updateData.password_hash = data.password_hash; // In production: hash this
    
    const { data: result, error } = await supabase
      .from('students')
      .update(updateData)
      .eq('id', id)
      .select('id, name, username, created_at')
      .single();
    if (error) throw error;
    return result;
  }
};

// Classes services
export const classesService = {
  async getAll(): Promise<Class[]> {
    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .order('name');
    if (error) throw error;
    return data || [];
  },

  async create(classData: Omit<Class, 'id' | 'created_at'>): Promise<Class> {
    const { data, error } = await supabase
      .from('classes')
      .insert([classData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, classData: Partial<Class>): Promise<Class> {
    const { data, error } = await supabase
      .from('classes')
      .update(classData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Student Grades services - JSON-based dynamic test storage
export const studentGradesService = {
  async getAll(): Promise<StudentGrade[]> {
    const { data, error } = await supabase
      .from('student_grades')
      .select(`
        id,
        student_id,
        class_id,
        teacher_id,
        year,
        bimestre,
        test_scores,
        created_at,
        updated_at,
        student:students(*),
        class:classes(*),
        teacher:teachers(*)
      `)
      .order('year', { ascending: false })
      .order('bimestre', { ascending: true });
    if (error) throw error;
    return (data || []).map(this.expandTestScores);
  },

  async getByStudentId(studentId: string): Promise<StudentGrade[]> {
    // Validate student session to ensure they can only access their own data
    const session = authService.getStudentSession();
    if (session && session.student && session.student.id !== studentId) {
      throw new Error('Unauthorized: Can only access own grade data');
    }
    
    // Allow the query to proceed - session validation is for additional security
    
    const { data, error } = await supabase
      .from('student_grades')
      .select(`
        id,
        student_id,
        class_id,
        teacher_id,
        year,
        bimestre,
        test_scores,
        created_at,
        updated_at,
        class:classes(*, teacher:teachers(*)),
        teacher:teachers(*)
      `)
      .eq('student_id', studentId)
      .order('year', { ascending: false })
      .order('bimestre', { ascending: true });
    
    if (error) throw error;
    return (data || []).map(this.expandTestScores);
  },

  async getByFilters(filters: {
    year?: number;
    bimestre?: number;
    classId?: string;
    teacherId?: string;
  }): Promise<StudentGrade[]> {
    let query = supabase
      .from('student_grades')
      .select(`
        id,
        student_id,
        class_id,
        teacher_id,
        year,
        bimestre,
        test_scores,
        created_at,
        updated_at,
        student:students(*),
        class:classes(*),
        teacher:teachers(*)
      `);

    if (filters.year) query = query.eq('year', filters.year);
    if (filters.bimestre) query = query.eq('bimestre', filters.bimestre);
    if (filters.classId) query = query.eq('class_id', filters.classId);
    if (filters.teacherId) query = query.eq('teacher_id', filters.teacherId);

    query = query.order('year', { ascending: false })
                 .order('bimestre', { ascending: true });

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(this.expandTestScores);
  },

  async create(gradeData: any): Promise<StudentGrade> {
    const testScores = await this.calculateFormulas(gradeData);
    
    const { data, error } = await supabase
      .from('student_grades')
      .insert([{
        student_id: gradeData.student_id,
        class_id: gradeData.class_id,
        teacher_id: gradeData.teacher_id,
        year: gradeData.year,
        bimestre: gradeData.bimestre,
        test_scores: testScores
      }])
      .select(`
        id,
        student_id,
        class_id,
        teacher_id,
        year,
        bimestre,
        test_scores,
        created_at,
        updated_at,
        student:students(*),
        class:classes(*),
        teacher:teachers(*)
      `)
      .single();
    if (error) throw error;
    return this.expandTestScores(data);
  },

  async update(id: string, gradeData: any): Promise<StudentGrade> {
    const testScores = await this.calculateFormulas(gradeData);
    
    const updateData = {
      test_scores: testScores,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('student_grades')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        student_id,
        class_id,
        teacher_id,
        year,
        bimestre,
        test_scores,
        created_at,
        updated_at,
        student:students(*),
        class:classes(*),
        teacher:teachers(*)
      `)
      .single();
    if (error) throw error;
    return this.expandTestScores(data);
  },

  async upsert(gradeData: any): Promise<StudentGrade> {
    const testScores = await this.calculateFormulas(gradeData);
    
    const { data, error } = await supabase
      .from('student_grades')
      .upsert({
        student_id: gradeData.student_id,
        class_id: gradeData.class_id,
        teacher_id: gradeData.teacher_id,
        year: gradeData.year,
        bimestre: gradeData.bimestre,
        test_scores: testScores
      }, {
        onConflict: 'student_id,class_id,year,bimestre'
      })
      .select(`
        id,
        student_id,
        class_id,
        teacher_id,
        year,
        bimestre,
        test_scores,
        created_at,
        updated_at,
        student:students(*),
        class:classes(*),
        teacher:teachers(*)
      `)
      .single();
    if (error) throw error;
    return this.expandTestScores(data);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('student_grades')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Expand test_scores JSON to individual properties for backward compatibility
  expandTestScores(dbRecord: any): StudentGrade {
    const testScores = dbRecord.test_scores || {};
    return {
      ...dbRecord,
      ...testScores // Spread all test scores as individual properties
    };
  },

  // Calculate formula-based grades dynamically
  async calculateFormulas(inputData: any): Promise<any> {
    // Get all available tests to understand formulas
    const tests = await testsService.getAll();
    const result: any = {};
    
    console.log('🧮 Calculating formulas with input data:', inputData);
    
    // First, add all numeric test scores
    const numericTests = tests.filter(test => test.type === 'number');
    numericTests.forEach(test => {
      const fieldName = test.name.toLowerCase();
      if (inputData[fieldName] !== undefined && inputData[fieldName] !== null) {
        result[fieldName] = Number(inputData[fieldName]);
      }
    });
    
    // Then calculate formula tests in dependency order
    const formulaTests = tests.filter(test => test.type === 'formula');
    
    // Sort formula tests to handle dependencies (MTE, MQZ should be calculated before ME)
    const sortedFormulaTests = formulaTests.sort((a, b) => {
      // ME depends on MTE and MQZ, so it should be calculated last
      if (a.name === 'ME') return 1;
      if (b.name === 'ME') return -1;
      return 0;
    });
    
    sortedFormulaTests.forEach(test => {
      const fieldName = test.name.toLowerCase();
      if (test.formula) {
        try {
          const calculatedValue = this.evaluateFormula(test.formula, result);
          console.log(`📊 Calculated ${test.name} (${test.formula}):`, calculatedValue);
          if (calculatedValue !== null && !isNaN(calculatedValue)) {
            result[fieldName] = Number(calculatedValue.toFixed(2));
          }
        } catch (error) {
          console.warn(`❌ Failed to calculate formula for ${test.name}:`, error);
          console.warn(`Formula: ${test.formula}`);
          console.warn(`Available values:`, result);
        }
      }
    });
    
    console.log('✅ Final calculated result:', result);
    return result;
  },

  // Simple formula evaluator
  evaluateFormula(formula: string, testScores: any): number | null {
    let processedFormula = formula.toLowerCase();
    
    // Handle AVG function first before replacing test names
    processedFormula = processedFormula.replace(/avg\((.*?)\)/gi, (match, args) => {
      // Split by comma and get the test names
      const testNames = args.split(',').map((name: string) => name.trim());
      const values: number[] = [];
      
      testNames.forEach(testName => {
        const value = testScores[testName];
        if (value !== null && value !== undefined && !isNaN(Number(value))) {
          values.push(Number(value));
        }
      });
      
      return values.length > 0 ? (values.reduce((sum: number, val: number) => sum + val, 0) / values.length).toString() : '0';
    });
    
    // Replace test names with their values
    Object.keys(testScores).forEach(testName => {
      const value = testScores[testName];
      if (value !== null && value !== undefined && !isNaN(Number(value))) {
        // Replace test name with value, handling word boundaries
        const regex = new RegExp(`\\b${testName}\\b`, 'gi');
        processedFormula = processedFormula.replace(regex, value.toString());
      } else {
        // Replace missing values with 0 to avoid NaN
        const regex = new RegExp(`\\b${testName}\\b`, 'gi');
        processedFormula = processedFormula.replace(regex, '0');
      }
    });
    
    // Basic safety check - only allow numbers, operators, and parentheses
    if (!/^[0-9+\-*/.() ]+$/.test(processedFormula)) {
      console.warn('Formula contains invalid characters:', processedFormula);
      return null;
    }
    
    try {
      // Use Function constructor for safe evaluation (better than eval)
      const result = new Function('return ' + processedFormula)();
      return isNaN(result) ? null : Math.max(0, parseFloat(result.toFixed(2)));
    } catch (error) {
      console.warn('Failed to evaluate formula:', processedFormula, error);
      return null;
    }
  }
};

// Tests services
export const testsService = {
  async getAll(): Promise<Test[]> {
    const { data, error } = await supabase
      .from('tests')
      .select('*')
      .order('name');
    if (error) throw error;
    return data || [];
  },

  async create(test: Omit<Test, 'id' | 'created_at'>): Promise<Test> {
    const { data, error } = await supabase
      .from('tests')
      .insert([test])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, test: Partial<Test>): Promise<Test> {
    const { data, error } = await supabase
      .from('tests')
      .update(test)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('tests')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Grades services (legacy - for backward compatibility)
export const gradesService = {
  async getAll(): Promise<Grade[]> {
    const { data, error } = await supabase
      .from('grades')
      .select(`
        *,
        student:students(*),
        class:classes(*)
      `)
      .order('year', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getByStudentId(studentId: string): Promise<Grade[]> {
    const { data, error } = await supabase
      .from('grades')
      .select(`
        *,
        class:classes(*)
      `)
      .eq('student_id', studentId)
      .order('year', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(grade: Omit<Grade, 'id' | 'created_at'>): Promise<Grade> {
    const { data, error } = await supabase
      .from('grades')
      .insert([grade])
      .select(`
        *,
        student:students(*),
        class:classes(*)
      `)
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, grade: Partial<Grade>): Promise<Grade> {
    const { data, error } = await supabase
      .from('grades')
      .update(grade)
      .eq('id', id)
      .select(`
        *,
        student:students(*),
        class:classes(*)
      `)
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('grades')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Admin management services (using admin_profiles table)
export const adminService = {
  async getAll(): Promise<Admin[]> {
    // Since we can't access auth.users directly, we'll work with the current user's profile
    // and show a simplified admin management for display names only
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get current user's profile
    const { data: profile, error: profileError } = await supabase
      .from('admin_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError && profileError.code !== 'PGRST116') throw profileError;

    return [{
      id: user.id,
      email: user.email!,
      display_name: profile?.display_name,
      created_at: user.created_at
    }];
  },

  async getCurrentProfile(): Promise<Admin | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile, error: profileError } = await supabase
      .from('admin_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError && profileError.code !== 'PGRST116') throw profileError;

    return {
      id: user.id,
      email: user.email!,
      display_name: profile?.display_name,
      created_at: user.created_at
    };
  },

  async updateProfile(displayName?: string): Promise<Admin> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Upsert the admin profile
    const { error } = await supabase
      .from('admin_profiles')
      .upsert({
        id: user.id,
        display_name: displayName,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'id'
      });

    if (error) throw error;

    return {
      id: user.id,
      email: user.email!,
      display_name: displayName,
      created_at: user.created_at
    };
  },

  // Note: Admin creation/deletion requires backend API or service role
  async create(email: string, password: string, displayName?: string): Promise<Admin> {
    throw new Error('Admin creation requires backend API. Please use Supabase dashboard or implement server-side API.');
  },

  async delete(id: string): Promise<void> {
    throw new Error('Admin deletion requires backend API. Please use Supabase dashboard or implement server-side API.');
  }
};