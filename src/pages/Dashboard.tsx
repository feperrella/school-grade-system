import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, Award, TrendingUp, GraduationCap, ClipboardList, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { studentsService, classesService, studentGradesService, teachersService, testsService } from '../services/supabase';

// Tooltip component
const Tooltip: React.FC<{ content: string; children: React.ReactNode; className?: string; inTable?: boolean }> = ({ content, children, className = '', inTable = false }) => {
  return (
    <div className={`group relative inline-block ${className}`}>
      {children}
      <div className={`absolute ${inTable ? 'top-full mt-2' : 'bottom-full mb-2'} left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${inTable ? 'z-[9999]' : 'z-50'}`}>
        <div className="bg-gray-900 text-white text-sm rounded px-2 py-1 whitespace-nowrap max-w-xs shadow-lg">
          {content}
          <div className={`absolute ${inTable ? 'bottom-full' : 'top-full'} left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 ${inTable ? 'border-b-4 border-transparent border-b-gray-900' : 'border-t-4 border-transparent border-t-gray-900'}`}></div>
        </div>
      </div>
    </div>
  );
};

export function Dashboard() {
  const { user, userType } = useAuth();
  
  // Year filter state
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(new Date().getFullYear());
  
  // Dashboard statistics state
  const [stats, setStats] = useState({
    studentsCount: 0,
    classesCount: 0,
    gradesCount: 0,
    averageGrade: 0,
    teachersCount: 0,
    loading: true
  });

  // Student statistics state
  const [studentStats, setStudentStats] = useState({
    totalGrades: 0,
    averageGrade: 0,
    bestGrade: 0,
    coursesEnrolled: 0,
    loading: true
  });

  // Student class overview state
  const [studentClasses, setStudentClasses] = useState<Array<{
    class: any;
    year: number;
    primaryGradeAverages: Array<{ test: any; average: number }>;
    totalGrades: number;
    latestBimestre: number;
  }>>([]);
  const [primaryGradeTests, setPrimaryGradeTests] = useState<any[]>([]);

  // Student detailed grades state
  const [studentGrades, setStudentGrades] = useState<any[]>([]);
  const [dashboardTests, setDashboardTests] = useState<any[]>([]);

  // Load dashboard statistics
  useEffect(() => {
    if (userType === 'admin') {
      loadDashboardStats();
    } else if (userType === 'student' && user) {
      loadStudentStats();
    }
  }, [userType, user, selectedYear]);

  const loadDashboardStats = async () => {
    try {
      setStats(prev => ({ ...prev, loading: true }));
      
      const [students, classes, allGrades, teachers] = await Promise.all([
        studentsService.getAll(),
        classesService.getAll(),
        studentGradesService.getAll(),
        teachersService.getAll()
      ]);

      // Filter grades by selected year
      const grades = selectedYear === 'all' ? allGrades : allGrades.filter(grade => grade.year === selectedYear);

      // Calculate average grade from filtered ME (Mean Everything) scores
      const meScores = grades
        .filter(grade => grade.me !== null && grade.me !== undefined)
        .map(grade => grade.me!);
      
      const averageGrade = meScores.length > 0 
        ? meScores.reduce((sum, score) => sum + score, 0) / meScores.length 
        : 0;

      setStats({
        studentsCount: students.length,
        classesCount: classes.length,
        gradesCount: grades.length,
        averageGrade: Number(averageGrade.toFixed(1)),
        teachersCount: teachers.filter(t => t.is_active).length,
        loading: false
      });
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
      setStats(prev => ({ ...prev, loading: false }));
    }
  };

  const loadStudentStats = async () => {
    try {
      setStudentStats(prev => ({ ...prev, loading: true }));
      
      const studentId = (user as any)?.id;
      if (!studentId) return;

      // Load tests and grades simultaneously
      const [allGrades, tests] = await Promise.all([
        studentGradesService.getByStudentId(studentId),
        testsService.getAll()
      ]);
      
      // Separate tests for dashboard display vs primary grade calculation
      const primaryTests = tests.filter(test => test.is_primary_grade === true);
      setPrimaryGradeTests(primaryTests);

      // Filter tests that should appear in dashboard (display_order is not null)
      const visibleTests = tests
        .filter(test => test.display_order !== null && test.display_order !== undefined)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
      
      setDashboardTests(visibleTests);
      
      // For the detailed table, show all grades regardless of year filter
      setStudentGrades(allGrades);
      
      // For statistics, always use all grades (no year filter for student dashboard)
      const grades = allGrades;
      
      // Calculate student statistics - try ME field first, then fallback to test_scores JSON
      let meScores: number[] = [];
      
      // Try to get ME values from direct fields
      const directMeScores = grades
        .filter(grade => grade.me !== null && grade.me !== undefined)
        .map(grade => grade.me!);
      
      if (directMeScores.length > 0) {
        meScores = directMeScores;
      } else {
        // Fallback: try to get ME from test_scores JSON field
        meScores = grades
          .map(grade => {
            if (grade.test_scores && typeof grade.test_scores === 'object') {
              const meValue = (grade.test_scores as any).me;
              return meValue !== undefined && meValue !== null ? Number(meValue) : null;
            }
            return null;
          })
          .filter((value): value is number => value !== null);
      }
      
      const averageGrade = meScores.length > 0 
        ? meScores.reduce((sum, score) => sum + score, 0) / meScores.length 
        : 0;

      const bestGrade = meScores.length > 0 ? Math.max(...meScores) : 0;
      
      // Count unique courses
      const uniqueCourses = new Set(grades.map(grade => grade.class_id));

      // Group grades by class and year for overview
      const classGroups = grades.reduce((acc: any, grade) => {
        const key = `${grade.class_id}-${grade.year}`;
        if (!acc[key]) {
          acc[key] = {
            class: grade.class,
            year: grade.year,
            grades: [],
            latestBimestre: grade.bimestre
          };
        }
        acc[key].grades.push(grade);
        acc[key].latestBimestre = Math.max(acc[key].latestBimestre, grade.bimestre);
        return acc;
      }, {});

      const classOverview = Object.values(classGroups).map((group: any) => {
        // Calculate individual averages for each primary grade test
        const primaryGradeAverages: Array<{ test: any; average: number }> = [];
        
        if (primaryTests.length > 0) {
          // Calculate average for each primary test individually
          primaryTests.forEach((test) => {
            const testScores: number[] = [];
            
            group.grades.forEach((grade: any) => {
              let value: number | null = null;
              
              if (test.type === 'formula') {
                // For formula tests, try direct field first, then test_scores JSON
                const fieldName = test.name.toLowerCase();
                value = (grade as any)[fieldName];
                if (value === null || value === undefined) {
                  value = grade.test_scores?.[fieldName];
                }
              } else {
                // For numeric tests, get from test_scores JSON
                const fieldName = test.name.toLowerCase();
                value = grade.test_scores?.[fieldName];
              }
              
              if (value !== null && value !== undefined) {
                testScores.push(Number(value));
              }
            });
            
            const average = testScores.length > 0 
              ? testScores.reduce((sum, score) => sum + score, 0) / testScores.length
              : 0;
            
            primaryGradeAverages.push({
              test,
              average: Number(average.toFixed(1))
            });
          });
        } else {
          // Fallback: use ME scores if no primary grades defined
          const meTest = tests.find(t => t.name.toLowerCase() === 'me');
          if (meTest) {
            const meScores = group.grades
              .filter((g: any) => g.me !== null && g.me !== undefined)
              .map((g: any) => g.me);
            
            const average = meScores.length > 0 
              ? meScores.reduce((sum: number, score: number) => sum + score, 0) / meScores.length
              : 0;
            
            primaryGradeAverages.push({
              test: meTest || { name: 'ME', type: 'formula' },
              average: Number(average.toFixed(1))
            });
          }
        }

        return {
          class: group.class,
          year: group.year,
          primaryGradeAverages,
          totalGrades: group.grades.length,
          latestBimestre: group.latestBimestre
        };
      }).sort((a, b) => b.year - a.year || (a.class?.name || '').localeCompare(b.class?.name || ''));

      setStudentClasses(classOverview);
      setStudentStats({
        totalGrades: grades.length,
        averageGrade: Number(averageGrade.toFixed(1)),
        bestGrade: Number(bestGrade.toFixed(1)),
        coursesEnrolled: uniqueCourses.size,
        loading: false
      });
    } catch (error) {
      console.error('Error loading student stats:', error);
      setStudentStats(prev => ({ ...prev, loading: false }));
    }
  };

  // Helper function to get year label for statistics
  const getYearLabel = () => {
    return selectedYear === 'all' ? '' : ` (${selectedYear})`;
  };

  // Helper function to get test value from JSON
  const getTestValue = (grade: any, testName: string): number | null => {
    if (!grade.test_scores) return null;
    const fieldName = testName.toLowerCase();
    const value = grade.test_scores[fieldName];
    return value !== undefined && value !== null ? Number(value) : null;
  };

  const adminLinks = [
    {
      to: '/admin/students',
      icon: Users,
      title: 'Gerenciar Estudantes',
      description: 'Cadastrar, editar e remover estudantes',
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      to: '/admin/teachers',
      icon: GraduationCap,
      title: 'Gerenciar Professores',
      description: 'Cadastrar e organizar professores',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    {
      to: '/admin/classes',
      icon: BookOpen,
      title: 'Gerenciar Cursos',
      description: 'Organizar cursos e níveis de inglês',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    },
    {
      to: '/admin/grades',
      icon: Award,
      title: 'Gerenciar Notas',
      description: 'Lançar e acompanhar notas dos estudantes',
      color: 'bg-emerald-500 hover:bg-emerald-600'
    },
    {
      to: '/admin/tests',
      icon: ClipboardList,
      title: 'Gerenciar Testes',
      description: 'Controlar todas as avaliações e testes',
      color: 'bg-orange-500 hover:bg-orange-600'
    },
    {
      to: '/admin/admins',
      icon: User,
      title: 'Perfil',
      description: 'Editar perfil de administrador',
      color: 'bg-gray-500 hover:bg-gray-600'
    }
  ];

  const links = userType === 'admin' ? adminLinks : [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Painel {userType === 'admin' ? 'Administrativo' : 'do Estudante'}
          </h1>
          <p className="mt-2 text-gray-600">
            Bem-vindo, {userType === 'admin' ? ((user as any)?.display_name || (user as any)?.email) : (user as any)?.name}!{userType === 'admin' ? ' Selecione uma opção abaixo para começar.' : ''}
          </p>
		</div>
			  
		{userType === 'student' && studentClasses.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Meus Cursos
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {studentClasses.map((classItem, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg">
                        {classItem.class?.name || 'Curso não identificado'}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {classItem.year} • {classItem.latestBimestre}º Bimestre
                      </p>
                    </div>
                    <div className="text-right">
                      {classItem.primaryGradeAverages.length > 0 ? (
                        <div className="flex gap-3">
                          {classItem.primaryGradeAverages.map((gradeData, gradeIndex) => (
                            <div key={gradeIndex} className="flex flex-col items-end">
								<Tooltip content={gradeData.test.description || `${gradeData.test.name} - ${gradeData.test.type === 'formula' ? 'Calculated Grade' : 'Numeric Grade'}`}>
									<p className="text-xs text-gray-500 cursor-help">
										{gradeData.test.name}
									</p>
								</Tooltip>
                              <p className={`text-lg font-bold ${
                                gradeData.average >= 9 ? 'text-green-600' :
                                gradeData.average >= 7 ? 'text-blue-600' :
                                gradeData.average >= 6 ? 'text-yellow-600' :
                                'text-red-600'
                              }`}>
                                {gradeData.average > 0 ? gradeData.average.toFixed(1) : '--'}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div>
                          <p className="text-2xl font-bold text-gray-400">--</p>
                          <p className="text-xs text-gray-500">Média</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-gray-600">
                      {classItem.totalGrades} registro{classItem.totalGrades !== 1 ? 's' : ''} de nota
                    </p>
                    <Link
                      to={`/student/grades?class=${classItem.class?.id}&year=${classItem.year}`}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
                    >
                      Ver Boletim
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {userType === 'admin' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="group block"
                >
                  <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200 hover:border-gray-300">
                    <div className={`w-12 h-12 rounded-lg ${link.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {link.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      {link.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {userType === 'admin' && (
          <div className="mt-12 bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Estatísticas Rápidas
              </h2>
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Ano:</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                  className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                >
                  <option value="all">Todos os anos</option>
                  <option value={2025}>2025</option>
                  <option value={2024}>2024</option>
                  <option value={2023}>2023</option>
                  <option value={2022}>2022</option>
                  <option value={2021}>2021</option>
                  <option value={2020}>2020</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-blue-600">
                  {stats.loading ? '...' : stats.studentsCount.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Estudantes</p>
              </div>
              <div className="text-center p-4 bg-indigo-50 rounded-lg">
                <BookOpen className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-indigo-600">
                  {stats.loading ? '...' : stats.classesCount.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Cursos</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <GraduationCap className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-purple-600">
                  {stats.loading ? '...' : stats.teachersCount.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Professores</p>
              </div>
              <div className="text-center p-4 bg-emerald-50 rounded-lg">
                <Award className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-emerald-600">
                  {stats.loading ? '...' : stats.gradesCount.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Registros de Notas{getYearLabel()}</p>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <TrendingUp className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-orange-600">
                  {stats.loading ? '...' : stats.averageGrade || '--'}
                </p>
                <p className="text-sm text-gray-600">Média Geral (ME){getYearLabel()}</p>
              </div>
            </div>
          </div>
        )}

        {userType === 'student' && (
          <div className="mt-12 bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Meu Desempenho Acadêmico
              </h2>
            </div>			
            
            {/* Desktop Table View */}
            {studentGrades.length > 0 && dashboardTests.length > 0 && (
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Curso
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Professor
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ano
                      </th>
                      <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Período
                      </th>
                      {dashboardTests.map((test) => (
                        <th key={test.id} className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider relative">
                          <Tooltip content={test.description || `${test.name} - ${test.type === 'formula' ? 'Calculated Grade' : 'Numeric Grade'}`} inTable={true}>
                            <span className="cursor-help">{test.name}</span>
                          </Tooltip>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {studentGrades
                      .sort((a, b) => 
                        b.year - a.year || 
                        (a.class?.name || '').localeCompare(b.class?.name || '') ||
                        a.bimestre - b.bimestre
                      )
                      .map((grade) => (
                      <tr key={`${grade.class_id}-${grade.year}-${grade.bimestre}`} className="hover:bg-gray-50">
                        <td className="px-3 py-4 text-sm text-gray-900 font-medium">
                          {grade.class?.name || 'Curso não identificado'}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-600">
                          {grade.teacher?.name || grade.class?.teacher?.name || '--'}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-600 text-center">
                          {grade.year}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-600 text-center">
                          {grade.bimestre}º
                        </td>
                        {dashboardTests.map((test) => {
                          const testValue = getTestValue(grade, test.name);
                          return (
                            <td key={test.id} className="px-3 py-4 text-sm text-center">
                              {testValue !== null ? (
                                <span className={`font-medium ${
                                  test.type === 'formula' 
                                    ? testValue >= 9 ? 'text-green-600' :
                                      testValue >= 7 ? 'text-blue-600' :
                                      testValue >= 6 ? 'text-yellow-600' :
                                      'text-red-600'
                                    : testValue >= (test.max_value || 10) * 0.9 ? 'text-green-600' :
                                      testValue >= (test.max_value || 10) * 0.7 ? 'text-blue-600' :
                                      testValue >= (test.max_value || 10) * 0.6 ? 'text-yellow-600' :
                                      'text-red-600'
                                }`}>
                                  {testValue.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-gray-400">--</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Mobile Card View */}
            {studentGrades.length > 0 && dashboardTests.length > 0 && (
              <div className="md:hidden space-y-4">
                {studentGrades
                  .sort((a, b) => 
                    b.year - a.year || 
                    (a.class?.name || '').localeCompare(b.class?.name || '') ||
                    a.bimestre - b.bimestre
                  )
                  .map((grade) => (
                  <div key={`${grade.class_id}-${grade.year}-${grade.bimestre}`} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                    {/* Card Header */}
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg">
                          {grade.class?.name || 'Curso não identificado'}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Professor: {grade.teacher?.name || grade.class?.teacher?.name || '--'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-700">{grade.year}</p>
                        <p className="text-xs text-gray-500">{grade.bimestre}º Bimestre</p>
                      </div>
                    </div>

                    {/* Grades Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-3 gap-3">
                      {dashboardTests.map((test) => {
                        const testValue = getTestValue(grade, test.name);
                        return (
                          <div key={test.id} className="text-center p-2 bg-gray-50 rounded">
                            <Tooltip content={test.description || `${test.name} - ${test.type === 'formula' ? 'Calculated Grade' : 'Numeric Grade'}`}>
                              <p className="text-xs text-gray-500 cursor-help mb-1">
                                {test.name}
                              </p>
                            </Tooltip>
                            {testValue !== null ? (
                              <p className={`text-lg font-bold ${
                                test.type === 'formula' 
                                  ? testValue >= 9 ? 'text-green-600' :
                                    testValue >= 7 ? 'text-blue-600' :
                                    testValue >= 6 ? 'text-yellow-600' :
                                    'text-red-600'
                                  : testValue >= (test.max_value || 10) * 0.9 ? 'text-green-600' :
                                    testValue >= (test.max_value || 10) * 0.7 ? 'text-blue-600' :
                                    testValue >= (test.max_value || 10) * 0.6 ? 'text-yellow-600' :
                                    'text-red-600'
                              }`}>
                                {testValue.toFixed(1)}
                              </p>
                            ) : (
                              <p className="text-lg font-bold text-gray-400">--</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}