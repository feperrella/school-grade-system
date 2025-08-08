import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, BookOpen, Calendar, TrendingUp, Calculator, Printer } from 'lucide-react';
import { studentGradesService, testsService } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import type { StudentGrade, Test } from '../../types';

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

export function StudentGrades() {
  // Add print styles
  React.useEffect(() => {
    const printStyles = `
      @media print {
        @page {
          size: A4 portrait;
          margin: 0 !important;
        }
        
        /* Hide everything by default */
        * {
          visibility: hidden;
        }
        
        /* Show only the boletim card content */
        .boletim-print-container,
        .boletim-print-container * {
          visibility: visible !important;
        }
        
        /* Position the boletim card within usable A4 area */
        .boletim-print-container {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          background: white !important;
          box-shadow: none !important;
          border: none !important;
          border-radius: 0 !important;
          padding: 0 !important;
          font-size: 12px !important;
          overflow: hidden !important;
        }
        
        /* Ensure proper page layout */
        body {
          -webkit-print-color-adjust: exact !important;
          color-adjust: exact !important;
          margin: 0 !important;
          padding: 0 !important;
          background: white !important;
        }
        
        /* Main container spacing - ultra compact for A4 usable area */
        .boletim-print-container > div:first-child {
          padding: 0.4cm 0.3cm 0.2cm 0.3cm !important;
        }
        
        /* Bimestres grid - maintain 2 columns for print, ultra compact */
        .boletim-print-container .grid.grid-cols-1.lg\\:grid-cols-2 {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 0.2cm !important;
          margin-bottom: 0.2cm !important;
        }
        
        /* Individual bimestre cards - ultra compact */
        .boletim-print-container .bg-gray-50 {
          background-color: #f9f9f9 !important;
          border: 1px solid #999 !important;
          border-radius: 4px !important;
          padding: 10px !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
          font-size: 11px !important;
        }
        
        /* Header styling - ultra compact */
        .boletim-print-container .text-center.pb-6 {
          padding-bottom: 0.15cm !important;
          margin-bottom: 0.15cm !important;
        }
        
        .boletim-print-container .text-center.pb-6 h1 {
          font-size: 12px !important;
          font-weight: bold !important;
          margin-bottom: 0.05cm !important;
          color: #000 !important;
        }
        
        .boletim-print-container .text-center.pb-6 p {
          font-size: 8px !important;
          color: #333 !important;
        }
        
        /* Student info section - ultra compact */
        .boletim-print-container .grid.grid-cols-1.md\\:grid-cols-2 {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 0.4cm !important;
          margin-bottom: 0.2cm !important;
          padding-bottom: 0.2cm !important;
          border-bottom: 1px solid #999 !important;
        }

        .boletim-print-container .bimester.grid.grid-cols-1.lg\\:grid-cols-2.gap-6 {
          display: grid !important;
          grid-template-columns: 1fr 1fr 1fr 1fr !important;
          gap: 0.4cm !important;
          margin-bottom: 0.2cm !important;
          padding-bottom: 0.2cm !important;
          border-bottom: 1px solid #999 !important;
        }
        
        .boletim-print-container h3 {
          font-size: 11px !important;
          font-weight: bold !important;
          margin-bottom: 0.1cm !important;
          color: #000 !important;
        }
        
        .boletim-print-container .text-gray-600 {
          font-size: 11px !important;
          margin-bottom: 0.05cm !important;
          color: #333 !important;
        }
        
        /* Final grade box - ultra compact */
        .boletim-print-container .bg-gray-50.rounded-lg.p-4 {
          background-color: #f5f5f5 !important;
          padding: 0.2cm !important;
          border: 1px solid #999 !important;
          border-radius: 1px !important;
          text-align: center !important;
        }
        
        .boletim-print-container .bg-gray-50.rounded-lg.p-4 h4 {
          font-size: 10px !important;
          margin-bottom: 0.05cm !important;
          color: #666 !important;
        }
        
        .boletim-print-container .bg-gray-50.rounded-lg.p-4 .text-4xl {
          font-size: 12px !important;
          font-weight: bold !important;
          margin-bottom: 0.05cm !important;
        }
        
        .boletim-print-container .bg-gray-50.rounded-lg.p-4 .text-sm {
          font-size: 6px !important;
          font-weight: bold !important;
        }
        
        /* Bimestre titles - ultra compact */
        .boletim-print-container .text-xl.font-bold {
          font-size: 10px !important;
          font-weight: bold !important;
          margin-bottom: 0.05cm !important;
          color: #000 !important;
          text-align: center !important;
          border-bottom: 1px solid #999 !important;
          padding-bottom: 0.05cm !important;
        }
        
        .boletim-print-container .text-2xl.font-bold {
          font-size: 11px !important;
          font-weight: bold !important;
          text-align: center !important;
          margin-bottom: 0.1cm !important;
        }
        
        /* Grade sections - ultra compact */
        .boletim-print-container h4.text-sm {
          font-size: 10px !important;
          font-weight: bold !important;
          margin-bottom: 0.05cm !important;
          color: #333 !important;
          text-transform: uppercase !important;
        }
        
        /* Individual grade boxes - ultra small */
        .boletim-print-container .bg-white.rounded.p-3 {
          background-color: white !important;
          border: 1px solid #ccc !important;
          border-radius: 1px !important;
          padding: 0.05cm !important;
          text-align: center !important;
        }
        
        .boletim-print-container .bg-white.rounded.p-3 .text-xs {
          font-size: 9px !important;
          color: #666 !important;
          margin-bottom: 0.02cm !important;
        }
        
        .boletim-print-container .bg-white.rounded.p-3 .text-lg {
          font-size: 10px !important;
          font-weight: bold !important;
        }
        
        /* Formula items - ultra compact */
        .boletim-print-container .bg-white.border.border-purple-200 {
          background-color: white !important;
          border: 1px solid #9333ea !important;
          border-radius: 1px !important;
          padding: 0.05cm !important;
        }
        
        .boletim-print-container .text-sm.font-medium.text-purple-700 {
          font-size: 10px !important;
          color: #7c3aed !important;
        }
        
        /* Empty bimestre - ultra compact */
        .boletim-print-container .text-center.py-8 {
          text-align: center !important;
          padding: 0.2cm 0 !important;
          color: #666 !important;
        }
        
        .boletim-print-container .text-center.py-8 p {
          font-size: 10px !important;
          margin-bottom: 0.02cm !important;
        }
        
        /* Legend section - ultra compact */
        .boletim-print-container .border-t.border-gray-200.pt-6 {
          border-top: 1px solid #999 !important;
          padding-top: 0.15cm !important;
        }
        
        .boletim-print-container .border-t.border-gray-200.pt-6 h4 {
          font-size: 10px !important;
          font-weight: bold !important;
          margin-bottom: 0.08cm !important;
          color: #000 !important;
        }
        
        .boletim-print-container .border-t.border-gray-200.pt-6 .text-sm {
          font-size: 10px !important;
          line-height: 1.1 !important;
          color: #333 !important;
          margin-bottom: 0.02cm !important;
        }
        
        .boletim-print-container .border-t.border-gray-200.pt-6 .text-xs {
          font-size: 9px !important;
          color: #666 !important;
        }
        
        /* Ensure colors print correctly */
        .text-green-600 { color: #059669 !important; }
        .text-blue-600 { color: #2563eb !important; }
        .text-yellow-600 { color: #d97706 !important; }
        .text-red-600 { color: #dc2626 !important; }
        .text-purple-600 { color: #9333ea !important; }
        .text-purple-700 { color: #7c3aed !important; }
        
        /* Hide print button and other UI elements */
        .print\\:hidden {
          display: none !important;
          visibility: hidden !important;
        }
      }
    `;
    
    const styleSheet = document.createElement('style');
    styleSheet.textContent = printStyles;
    document.head.appendChild(styleSheet);
    
    return () => {
      document.head.removeChild(styleSheet);
    };
  }, []);
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [primaryGradeTests, setPrimaryGradeTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number>(2024);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  // Get filter parameters from URL
  const urlClassId = searchParams.get('class');
  const urlYear = searchParams.get('year');

  useEffect(() => {
    // Set initial filters from URL parameters
    if (urlYear) {
      setSelectedYear(parseInt(urlYear));
    }
    if (urlClassId) {
      setSelectedClass(urlClassId);
    }
  }, [urlYear, urlClassId]);

  // Get unique classes for the current grades
  const availableClasses = [...new Map(grades.map(grade => [grade.class_id, grade.class])).values()];

  useEffect(() => {
    // Auto-select first available class if none selected
    if (!selectedClass && availableClasses.length > 0 && availableClasses[0]?.id) {
      setSelectedClass(availableClasses[0].id);
    }
  }, [availableClasses, selectedClass]);

  useEffect(() => {
    loadTests();
  }, []);

  useEffect(() => {
    if (user) {
      loadGrades();
    }
  }, [user, selectedYear, selectedClass]);

  const loadTests = async () => {
    try {
      const testsData = await testsService.getAll();
      setTests(testsData);
      
      // Separate primary grade tests
      const primaryTests = testsData.filter(test => test.is_primary_grade === true);
      setPrimaryGradeTests(primaryTests);
    } catch (error) {
      console.error('Error loading tests:', error);
    }
  };

  const loadGrades = async () => {
    try {
      const studentId = (user as any)?.id;
      if (!studentId) return;

      let allGrades = await studentGradesService.getByStudentId(studentId);
      
      // Filter by year
      if (selectedYear) {
        allGrades = allGrades.filter(grade => grade.year === selectedYear);
      }
      
      // Filter by class if specified
      if (selectedClass) {
        allGrades = allGrades.filter(grade => grade.class_id === selectedClass);
      }
      
      setGrades(allGrades);
    } catch (error) {
      console.error('Error loading grades:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get unique years for filter dropdown
  const allYears = [...new Set(grades.map(grade => grade.year))].sort((a, b) => b - a);

  // Format grade helper
  const formatGrade = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '--';
    return value.toFixed(1);
  };

  // Get grade color helper
  const getGradeColor = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return 'text-gray-400';
    if (value >= 9) return 'text-green-600 font-semibold';
    if (value >= 7) return 'text-blue-600 font-semibold';
    if (value >= 6) return 'text-yellow-600 font-semibold';
    return 'text-red-600 font-semibold';
  };

  // Calculate overall average for displayed grades
  const calculateAverage = (): number => {
    const meScores = grades
      .filter(grade => grade.me !== null && grade.me !== undefined)
      .map(grade => grade.me!);
    
    if (meScores.length === 0) return 0;
    return meScores.reduce((sum, score) => sum + score, 0) / meScores.length;
  };

  const overallAverage = calculateAverage();

  // Group grades by bimestre for the selected class
  const getGradesByBimestre = () => {
    if (!selectedClass) return {};
    
    const classGrades = grades.filter(grade => grade.class_id === selectedClass);
    const grouped: { [key: number]: StudentGrade } = {};
    
    classGrades.forEach(grade => {
      grouped[grade.bimestre] = grade;
    });
    
    return grouped;
  };

  // Calculate individual averages for each primary grade test
  const calculatePrimaryGradeAverages = (): Array<{ test: Test; average: number }> => {
    const gradesByBimestre = getGradesByBimestre();
    const allGrades = Object.values(gradesByBimestre);
    const primaryGradeAverages: Array<{ test: Test; average: number }> = [];
    
    if (primaryGradeTests.length > 0) {
      // Calculate average for each primary test individually
      primaryGradeTests.forEach((test) => {
        const testScores: number[] = [];
        
        allGrades.forEach((grade) => {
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
        const meScores = allGrades
          .filter(grade => grade.me !== null && grade.me !== undefined)
          .map(grade => grade.me!);
        
        const average = meScores.length > 0 
          ? meScores.reduce((sum, score) => sum + score, 0) / meScores.length
          : 0;
        
        primaryGradeAverages.push({
          test: meTest || { name: 'ME', type: 'formula' } as Test,
          average: Number(average.toFixed(1))
        });
      }
    }
    
    return primaryGradeAverages;
  };

  // Calculate semester averages for primary grades only
  const calculateSemesterAverages = (semester: 1 | 2): Array<{ test: Test; average: number }> => {
    const gradesByBimestre = getGradesByBimestre();
    const semesterBimestres = semester === 1 ? [1, 2] : [3, 4];
    const semesterGrades = semesterBimestres.map(b => gradesByBimestre[b]).filter(Boolean);
    const semesterPrimaryAverages: Array<{ test: Test; average: number }> = [];
    
    if (semesterGrades.length === 0) return semesterPrimaryAverages;
    
    if (primaryGradeTests.length > 0) {
      // Calculate semester average for each primary test individually
      primaryGradeTests.forEach((test) => {
        const testScores: number[] = [];
        
        semesterGrades.forEach((grade) => {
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
        
        if (average > 0) {
          semesterPrimaryAverages.push({
            test,
            average: Number(average.toFixed(1))
          });
        }
      });
    } else {
      // Fallback: use ME scores if no primary grades defined
      const meTest = tests.find(t => t.name.toLowerCase() === 'me');
      if (meTest) {
        const meScores = semesterGrades
          .filter(grade => grade.me !== null && grade.me !== undefined)
          .map(grade => grade.me!);
        
        const average = meScores.length > 0 
          ? meScores.reduce((sum, score) => sum + score, 0) / meScores.length
          : 0;
        
        if (average > 0) {
          semesterPrimaryAverages.push({
            test: meTest || { name: 'ME', type: 'formula' } as Test,
            average: Number(average.toFixed(1))
          });
        }
      }
    }
    
    return semesterPrimaryAverages;
  };

  // Print handler
  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 print:bg-white print:py-0">
      <div className="max-w-4xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="mb-8 md:flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {selectedClass && availableClasses.length > 0 ? `Boletim | ${availableClasses[0]?.name}` : 'Minhas Notas'}
            </h1>
            <p className="text-gray-600">
              {selectedClass ? 'Detalhamento de todas as notas deste curso' : 'Acompanhe seu desempenho acadêmico'}
            </p>
          </div>
          
          {selectedClass && (
            <button
              onClick={handlePrint}
              className="flex items-center mt-2 md:mt-0 space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 print:hidden"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir</span>
            </button>
          )}
        </div>

        {/* Boletim Escolar (Report Card) */}
        {selectedClass && grades.length > 0 ? (
          <div className="bg-white rounded-lg shadow-lg boletim-print-container">
            <div className="p-4 md:p-8 space-y-6">
            {/* Student Info Header - for print */}
            <div className="text-center mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">BOLETIM ESCOLAR</h1>
            </div>
              
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 border-b border-gray-200 pb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Informações do Aluno</h3>
                <p className="text-gray-600"><span className="font-medium">Nome:</span> <b>{(user as any)?.name || 'Aluno'}</b></p>
                <p className="text-gray-600"><span className="font-medium">Curso:</span> <b>{availableClasses.find(c => c?.id === selectedClass)?.name}</b></p>
                <p className="text-gray-600"><span className="font-medium">Ano Letivo:</span> <b>{selectedYear}</b></p>
              </div>
              <div className="text-right">
                {(() => {
                  const primaryGradeAverages = calculatePrimaryGradeAverages();
                  return primaryGradeAverages.length > 0 ? (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="text-sm text-center md:text-right font-medium text-gray-500 mb-3">MÉDIAS FINAIS</h4>
                      <div className="flex gap-3 justify-center md:justify-end">
                        {primaryGradeAverages.map((gradeData, gradeIndex) => (
                          <div key={gradeIndex} className="flex flex-col items-end">
                            <Tooltip content={gradeData.test.description || `${gradeData.test.name} - ${gradeData.test.type === 'formula' ? 'Calculated Grade' : 'Numeric Grade'}`}>
                              <p className="text-xs text-gray-500 cursor-help">
                                {gradeData.test.name}
                              </p>
                            </Tooltip>
                            <p className={`text-lg font-bold ${getGradeColor(gradeData.average)}`}>
                              {gradeData.average > 0 ? gradeData.average.toFixed(1) : '--'}
                            </p>
                          </div>
                        ))}
                      </div>
                      <p className={`text-sm text-center md:text-right font-medium mt-2 ${
                        primaryGradeAverages.some(g => g.average >= 6) ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {primaryGradeAverages.some(g => g.average >= 6) ? 'APROVADO' : 'REPROVADO'}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-1">MÉDIA FINAL</h4>
                      <p className="text-4xl font-bold text-gray-400">--</p>
                      <p className="text-sm font-medium text-gray-400">SEM DADOS</p>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Bimestres Grid */}
            <div className="bimester grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map(bimestre => {
                const gradesByBimestre = getGradesByBimestre();
                const bimestreGrade = gradesByBimestre[bimestre];
                
                return (
                  <div key={bimestre} className="bg-gray-50 rounded-lg p-6 print:break-inside-avoid">
                    <div className="border-b border-gray-200 pb-4 mb-4 flex justify-between items-center">
							<h3 className="text-xl font-bold text-gray-800">
								{bimestre}º BIMESTRE<br />
								<span className="text-xs text-gray-600 font-normal">
									Professor(a): {bimestreGrade?.teacher?.name || bimestreGrade?.class?.teacher?.name || '--'}
								</span>
							</h3>
                      {bimestreGrade && (() => {
                        // Calculate primary grade averages for this specific bimestre
                        const bimestrePrimaryAverages: Array<{ test: Test; average: number }> = [];
                        
                        if (primaryGradeTests.length > 0) {
                          primaryGradeTests.forEach((test) => {
                            let value: number | null = null;
                            
                            if (test.type === 'formula') {
                              // For formula tests, try direct field first, then test_scores JSON
                              const fieldName = test.name.toLowerCase();
                              value = (bimestreGrade as any)[fieldName];
                              if (value === null || value === undefined) {
                                value = bimestreGrade.test_scores?.[fieldName];
                              }
                            } else {
                              // For numeric tests, get from test_scores JSON
                              const fieldName = test.name.toLowerCase();
                              value = bimestreGrade.test_scores?.[fieldName];
                            }
                            
                            if (value !== null && value !== undefined) {
                              bimestrePrimaryAverages.push({
                                test,
                                average: Number(value)
                              });
                            }
                          });
                        } else {
                          // Fallback: use ME if no primary grades defined
                          if (bimestreGrade.me !== null && bimestreGrade.me !== undefined) {
                            const meTest = tests.find(t => t.name.toLowerCase() === 'me');
                            bimestrePrimaryAverages.push({
                              test: meTest || { name: 'ME', type: 'formula' } as Test,
                              average: Number(bimestreGrade.me)
                            });
                          }
                        }
                        
                        return bimestrePrimaryAverages.length > 0 ? (
                          <div>
                            <div className="flex gap-3 flex-wrap">
                              {bimestrePrimaryAverages.map((gradeData, gradeIndex) => (
                                <div key={gradeIndex} className="flex flex-col items-center">
                                  <Tooltip content={gradeData.test.description || `${gradeData.test.name} - ${gradeData.test.type === 'formula' ? 'Calculated Grade' : 'Numeric Grade'}`}>
                                    <p className="text-xs text-gray-500 cursor-help mb-1">
                                      {gradeData.test.name}
                                    </p>
                                  </Tooltip>
                                  <p className={`text-lg font-bold ${getGradeColor(gradeData.average)}`}>
                                    {formatGrade(gradeData.average)}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : null;
                      })()}
                    </div>
                    
                    {bimestreGrade ? (
                      <div className="space-y-3">
                        {/* Individual Tests */}
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">Avaliações</h4>
                          <div className="grid grid-cols-4 gap-3">
                            {tests.filter(test => test.type === 'number').map((test) => {
                              const fieldName = test.name.toLowerCase();
                              const value = (bimestreGrade as any)[fieldName];
                              return (
                                <div key={test.id} className="bg-white rounded p-3">
                                  <p className="text-xs font-medium text-gray-500 uppercase">{test.name}</p>
                                  <p className={`text-lg font-bold ${getGradeColor(value)}`}>
                                    {formatGrade(value)}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        
                        {/* Formula Tests */}
                        <div>
                          <h4 className="text-sm font-semibold text-purple-700 mb-2 uppercase tracking-wide">Médias</h4>
                          <div className="grid grid-cols-3 gap-2">
                            {tests.filter(test => test.type === 'formula').map((test) => {
                              const fieldName = test.name.toLowerCase();
                              const value = (bimestreGrade as any)[fieldName];
                              return (
                                <div key={test.id} className="bg-white border border-purple-200 rounded p-3 flex flex-col justify-between">
                                  <div className="flex">
                                    <Calculator className="h-4 w-4 text-purple-600 mr-2" />
                                    <p className="text-sm font-medium text-purple-700">{test.name}</p>
                                  </div>
                                  <p className={`text-lg text-center font-bold ${getGradeColor(value)}`}>
                                    {formatGrade(value)}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="text-gray-400 mb-2">
                          <BookOpen className="h-12 w-12 mx-auto" />
                        </div>
                        <p className="text-gray-500 font-medium">Sem notas registradas</p>
                        <p className="text-sm text-gray-400">Este bimestre ainda não possui avaliações</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Semestres Grid */}
            <div className="semester grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              {[1, 2].map(semester => {
                const semesterAverages = calculateSemesterAverages(semester as 1 | 2);
                const semesterName = semester === 1 ? '1º SEMESTRE' : '2º SEMESTRE';
                const bimestresRange = semester === 1 ? '1º e 2º Bimestres' : '3º e 4º Bimestres';
                
                return (
                  <div key={semester} className="bg-blue-50 rounded-lg p-3 md:p-6 print:break-inside-avoid border-2 border-blue-200">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-bold text-blue-800">{semesterName}</h3>
                        <p className="text-sm text-blue-600">{bimestresRange}</p>
                      </div>
							{semesterAverages.length > 0 && (
								<div>
									<div className="flex gap-2 flex-nowrap">
										{semesterAverages.map((gradeData, gradeIndex) => (
											<div key={gradeIndex} className="flex flex-col items-center bg-white border border-blue-200 rounded-lg p-2 flex items-center justify-between">
												<p className="text-[10px] md:text-xs text-blue-600 cursor-help mb-1">
													{gradeData.test.description}
												</p>
												<p className={`text-lg font-bold ${getGradeColor(gradeData.average)}`}>
													{formatGrade(gradeData.average)}
												</p>
											</div>
										))}
									</div>
								</div>
							)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Legend and Footer */}
            <div className="border-t border-gray-200 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">Legenda de Notas</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Excelente:</span>
                      <span className="font-bold text-green-600">9.0 - 10.0</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Bom:</span>
                      <span className="font-bold text-blue-600">7.0 - 8.9</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Aprovado:</span>
                      <span className="font-bold text-yellow-600">6.0 - 6.9</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Reprovado:</span>
                      <span className="font-bold text-red-600">0.0 - 5.9</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">Observações</h4>
                  <p className="text-sm text-gray-600">
                    Este boletim apresenta as notas do aluno organizadas por bimestre. 
                    A média final é calculada com base nas médias dos quatro bimestres letivos.
                  </p>
                  <div className="mt-4 pt-4 border-t border-gray-200 print:mt-8">
                    <p className="text-xs text-gray-500">
                      Documento gerado em {new Date().toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>
        ) : selectedClass ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Award className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhuma nota encontrada
            </h3>
            <p className="text-gray-600">
              Não há notas registradas para este curso e ano.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Selecione um curso
            </h3>
            <p className="text-gray-600">
              Escolha um curso acima para visualizar o boletim escolar detalhado.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}