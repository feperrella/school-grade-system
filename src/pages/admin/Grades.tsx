import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Search, Calculator, Save, X, ChevronDown, Check } from 'lucide-react';
import { studentGradesService, studentsService, classesService, teachersService, testsService } from '../../services/supabase';
import type { StudentGrade, Student, Class, Teacher, Test } from '../../types';

const BIMESTRES = [
  { value: 1, label: '1º Bimestre' },
  { value: 2, label: '2º Bimestre' },
  { value: 3, label: '3º Bimestre' },
  { value: 4, label: '4º Bimestre' }
];

const CURRENT_YEAR = new Date().getFullYear();

export function Grades() {
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<StudentGrade | null>(null);
  
  // Searchable student select state
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const studentDropdownRef = useRef<HTMLDivElement>(null);
  
  // Filters
  const [selectedYear, setSelectedYear] = useState(2024);
  const [selectedBimestre, setSelectedBimestre] = useState<number | null>(null);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');

  // Form data - dynamic based on available tests
  const [formData, setFormData] = useState<{
    student_id: string;
    class_id: string;
    teacher_id: string;
    year: number;
    bimestre: 1 | 2 | 3 | 4;
    [key: string]: string | number; // For dynamic test fields
  }>({
    student_id: '',
    class_id: '',
    teacher_id: '',
    year: 2024,
    bimestre: 1
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadGrades();
  }, [selectedYear, selectedBimestre, selectedClass, selectedTeacher]);

  // Close student dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (studentDropdownRef.current && !studentDropdownRef.current.contains(event.target as Node)) {
        setShowStudentDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = async () => {
    try {
      const [studentsData, classesData, teachersData, testsData] = await Promise.all([
        studentsService.getAll(),
        classesService.getAll(),
        teachersService.getAll(),
        testsService.getAll()
      ]);
      setStudents(studentsData);
      setClasses(classesData);
      setTeachers(teachersData.filter(t => t.is_active));
      setTests(testsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGrades = async () => {
    try {
      const filters: any = {};
      if (selectedYear) filters.year = selectedYear;
      if (selectedBimestre) filters.bimestre = selectedBimestre;
      if (selectedClass) filters.classId = selectedClass;
      if (selectedTeacher) filters.teacherId = selectedTeacher;

      const data = await studentGradesService.getByFilters(filters);
      setGrades(data);
    } catch (error) {
      console.error('Error loading grades:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const gradeData: any = {
        student_id: formData.student_id,
        class_id: formData.class_id,
        teacher_id: formData.teacher_id || undefined,
        year: formData.year,
        bimestre: formData.bimestre
      };
      
      // Add test fields dynamically
      tests.filter(test => test.type === 'number').forEach(test => {
        const fieldName = test.name.toLowerCase();
        const value = formData[fieldName];
        gradeData[fieldName] = value ? parseFloat(value as string) : undefined;
      });

      if (editingGrade) {
        await studentGradesService.update(editingGrade.id, gradeData);
      } else {
        await studentGradesService.upsert(gradeData);
      }

      setShowModal(false);
      setEditingGrade(null);
      resetForm();
      loadGrades();
    } catch (error) {
      console.error('Error saving grade:', error);
      alert('Erro ao salvar notas: ' + (error as Error).message);
    }
  };

  const handleEdit = (grade: StudentGrade) => {
    setEditingGrade(grade);
    
    // Build dynamic form data based on available tests
    const dynamicFormData: any = {
      student_id: grade.student_id,
      class_id: grade.class_id,
      teacher_id: grade.teacher_id || '',
      year: grade.year,
      bimestre: grade.bimestre
    };
    
    // Add test fields dynamically
    tests.filter(test => test.type === 'number').forEach(test => {
      const fieldName = test.name.toLowerCase();
      dynamicFormData[fieldName] = (grade as any)[fieldName]?.toString() || '';
    });
    
    setFormData(dynamicFormData);
    setStudentSearchTerm('');
    setShowStudentDropdown(false);
    setShowModal(true);
  };

  const resetForm = () => {
    const dynamicFormData: any = {
      student_id: '',
      class_id: '',
      teacher_id: '',
      year: 2024,
      bimestre: 1
    };
    
    // Add test fields dynamically
    tests.filter(test => test.type === 'number').forEach(test => {
      const fieldName = test.name.toLowerCase();
      dynamicFormData[fieldName] = '';
    });
    
    setFormData(dynamicFormData);
    setStudentSearchTerm('');
    setShowStudentDropdown(false);
  };

  const filteredGrades = grades.filter(grade => {
    const student = grade.student;
    const className = grade.class;
    const teacher = grade.teacher;
    const searchLower = searchTerm.toLowerCase();
    
    return (
      student?.name.toLowerCase().includes(searchLower) ||
      className?.name.toLowerCase().includes(searchLower) ||
      teacher?.name.toLowerCase().includes(searchLower)
    );
  });

  const formatGrade = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '--';
    return value.toFixed(1);
  };

  const getGradeColor = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return 'text-gray-400';
    if (value >= 9) return 'text-green-600 font-semibold';
    if (value >= 7) return 'text-blue-600 font-semibold';
    if (value >= 6) return 'text-yellow-600 font-semibold';
    return 'text-red-600 font-semibold';
  };

  const getTestMaxValue = (testName: string): number => {
    const test = tests.find(t => t.name.toLowerCase() === testName.toLowerCase());
    return test?.max_value || 10.0;
  };

  // Filter students based on search term
  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) ||
    student.username.toLowerCase().includes(studentSearchTerm.toLowerCase())
  );

  // Get selected student name for display
  const getSelectedStudentName = () => {
    const student = students.find(s => s.id === formData.student_id);
    return student ? student.name : '';
  };

  // Handle student selection
  const handleStudentSelect = (student: Student) => {
    setFormData({ ...formData, student_id: student.id });
    setStudentSearchTerm('');
    setShowStudentDropdown(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Gerenciar Notas</h1>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Nova Nota</span>
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md mb-8">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Filtros</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ano</label>
                <input
                  type="number"
                  min="2020"
                  max="2030"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ex: 2024"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bimestre</label>
                <select
                  value={selectedBimestre || ''}
                  onChange={(e) => setSelectedBimestre(e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Todos os bimestres</option>
                  {BIMESTRES.map((bim) => (
                    <option key={bim.value} value={bim.value}>{bim.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Curso</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Todos os cursos</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Professor</label>
                <select
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Todos os professores</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Buscar</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Estudante, curso..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Grades Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estudante
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Curso
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Professor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ano/Bim
                  </th>
                  {/* Dynamic test headers */}
                  {tests.filter(test => test.type === 'number').map((test) => (
                    <th key={test.id} className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {test.name}
                    </th>
                  ))}
                  {/* Formula test headers */}
                  {tests.filter(test => test.type === 'formula').map((test) => (
                    <th key={test.id} className="px-2 py-3 text-center text-xs font-medium text-purple-600 uppercase tracking-wider bg-purple-50">
                      {test.name}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredGrades.map((grade) => (
                  <tr key={grade.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {grade.student?.name}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      {grade.class?.name}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      {grade.teacher?.name || '--'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      {grade.year}/{grade.bimestre}º
                    </td>
                    {/* Dynamic test columns */}
                    {tests.filter(test => test.type === 'number').map((test) => {
                      const fieldName = test.name.toLowerCase();
                      const value = (grade as any)[fieldName];
                      return (
                        <td key={test.id} className={`px-2 py-4 whitespace-nowrap text-sm text-center ${getGradeColor(value)}`}>
                          {formatGrade(value)}
                        </td>
                      );
                    })}
                    {/* Formula test columns */}
                    {tests.filter(test => test.type === 'formula').map((test) => {
                      const fieldName = test.name.toLowerCase();
                      const value = (grade as any)[fieldName];
                      return (
                        <td key={test.id} className={`px-2 py-4 whitespace-nowrap text-sm text-center bg-purple-50 ${getGradeColor(value)}`}>
                          <div className="flex items-center justify-center">
                            <Calculator className="h-3 w-3 text-purple-600 mr-1" />
                            {formatGrade(value)}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(grade)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredGrades.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Nenhuma nota encontrada
              </div>
            )}
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">
                  {editingGrade ? 'Editar Notas' : 'Nova Nota'}
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingGrade(null);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="relative" ref={studentDropdownRef}>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Estudante *
                    </label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => !editingGrade && setShowStudentDropdown(!showStudentDropdown)}
                        disabled={!!editingGrade}
                        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-left flex items-center justify-between ${
                          editingGrade ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:border-gray-400'
                        }`}
                      >
                        <span className={formData.student_id ? 'text-gray-900' : 'text-gray-500'}>
                          {formData.student_id ? getSelectedStudentName() : 'Selecione um estudante'}
                        </span>
                        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${showStudentDropdown ? 'rotate-180' : ''}`} />
                      </button>
                      
                      {showStudentDropdown && !editingGrade && (
                        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
                          <div className="p-2 border-b border-gray-200">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                              <input
                                type="text"
                                placeholder="Buscar estudante..."
                                value={studentSearchTerm}
                                onChange={(e) => setStudentSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                autoFocus
                              />
                            </div>
                          </div>
                          <div className="max-h-48 overflow-y-auto">
                            {filteredStudents.length > 0 ? (
                              filteredStudents.map((student) => (
                                <button
                                  key={student.id}
                                  type="button"
                                  onClick={() => handleStudentSelect(student)}
                                  className={`w-full px-4 py-2 text-left hover:bg-blue-50 flex items-center justify-between ${
                                    formData.student_id === student.id ? 'bg-blue-100 text-blue-700' : 'text-gray-900'
                                  }`}
                                >
                                  <div>
                                    <div className="font-medium">{student.name}</div>
                                    <div className="text-sm text-gray-500">@{student.username}</div>
                                  </div>
                                  {formData.student_id === student.id && (
                                    <Check className="h-4 w-4 text-blue-600" />
                                  )}
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-3 text-gray-500 text-center">
                                Nenhum estudante encontrado
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {/* Hidden input for form validation */}
                    <input
                      type="hidden"
                      name="student_id"
                      value={formData.student_id}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Curso *
                    </label>
                    <select
                      required
                      value={formData.class_id}
                      onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      disabled={!!editingGrade}
                    >
                      <option value="">Selecione um curso</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>{cls.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Professor
                    </label>
                    <select
                      value={formData.teacher_id}
                      onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Selecione um professor</option>
                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ano *
                    </label>
                    <input
                      type="number"
                      min="2020"
                      max="2030"
                      required
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      disabled={!!editingGrade}
                      placeholder="Ex: 2024"
                    />
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bimestre *
                  </label>
                  <div className="grid grid-cols-4 gap-3">
                    {BIMESTRES.map((bim) => (
                      <div key={bim.value}>
                        <input
                          type="radio"
                          id={`bimestre-${bim.value}`}
                          name="bimestre"
                          value={bim.value}
                          checked={formData.bimestre === bim.value}
                          onChange={(e) => setFormData({ ...formData, bimestre: parseInt(e.target.value) as 1 | 2 | 3 | 4 })}
                          className="sr-only"
                          disabled={!!editingGrade}
                        />
                        <label
                          htmlFor={`bimestre-${bim.value}`}
                          className={`flex items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                            formData.bimestre === bim.value
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-gray-300 hover:border-gray-400'
                          } ${editingGrade ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {bim.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Notas dos Testes</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {tests.filter(test => test.type === 'number').map((test) => {
                      const fieldName = test.name.toLowerCase();
                      const maxValue = test.max_value || 10.0;
                      return (
                        <div key={test.id}>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {test.name}
                            <span className="text-xs text-gray-500 ml-1">(0-{maxValue})</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={maxValue}
                            step="0.1"
                            value={formData[fieldName] || ''}
                            onChange={(e) => setFormData({ ...formData, [fieldName]: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                            placeholder={`0-${maxValue}`}
                            title={test.description || test.name}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-purple-50 p-4 rounded-lg mb-6">
                  <div className="flex items-center space-x-2 mb-2">
                    <Calculator className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium text-purple-800">Notas Calculadas</span>
                  </div>
                  <p className="text-sm text-purple-700">
                    As notas MTE, MQZ e ME serão calculadas automaticamente com base nas notas inseridas.
                  </p>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingGrade(null);
                      resetForm();
                    }}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                  >
                    <Save className="h-4 w-4" />
                    <span>{editingGrade ? 'Atualizar' : 'Salvar'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}