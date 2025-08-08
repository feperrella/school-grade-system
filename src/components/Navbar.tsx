import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Home, BookOpen, Users, Award, GraduationCap, ClipboardList, User, Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function Navbar() {
  const { user, userType, signOut } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2">
              <BookOpen className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">EduSystem</span>
            </Link>

            {user && (
              <div className="hidden md:flex items-center space-x-6">
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                >
                  <Home className="h-4 w-4" />
                  <span>Painel</span>
                </Link>

                {userType === 'admin' && (
                  <>
                    <Link
                      to="/admin/students"
                      className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <Users className="h-4 w-4" />
                      <span>Estudantes</span>
                    </Link>
                    <Link
                      to="/admin/teachers"
                      className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <GraduationCap className="h-4 w-4" />
                      <span>Professores</span>
                    </Link>
                    <Link
                      to="/admin/classes"
                      className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Cursos</span>
                    </Link>
                    <Link
                      to="/admin/grades"
                      className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <Award className="h-4 w-4" />
                      <span>Notas</span>
                    </Link>
                    <Link
                      to="/admin/tests"
                      className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <ClipboardList className="h-4 w-4" />
                      <span>Testes</span>
                    </Link>
                    <Link
                      to="/admin/admins"
                      className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                    >
                      <User className="h-4 w-4" />
                      <span>Perfil</span>
                    </Link>
                  </>
                )}

                {userType === 'student' && (
                  <Link
                    to="/student/profile"
                    className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors"
                  >
                    <User className="h-4 w-4" />
                    <span>Perfil</span>
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="hidden sm:block text-sm text-gray-700">
                  {userType === 'admin' ? ((user as any)?.display_name || (user as any)?.email) : (user as any)?.name} ({userType})
                </span>
                <button
                  onClick={handleSignOut}
                  className="hidden sm:flex items-center space-x-1 text-gray-700 hover:text-red-600 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sair</span>
                </button>
                
                {/* Mobile menu button */}
                <button
                  onClick={toggleMobileMenu}
                  className="md:hidden p-2 rounded-lg text-gray-700 hover:text-blue-600 hover:bg-gray-100 transition-colors"
                >
                  {isMobileMenuOpen ? (
                    <X className="h-6 w-6" />
                  ) : (
                    <Menu className="h-6 w-6" />
                  )}
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && user && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-4 pt-4 pb-6 space-y-3">
              {/* User info */}
              <div className="px-3 py-2 border-b border-gray-200 mb-3">
                <p className="text-sm font-medium text-gray-900">
                  {userType === 'admin' ? ((user as any)?.display_name || (user as any)?.email) : (user as any)?.name}
                </p>
                <p className="text-xs text-gray-500 capitalize">{userType}</p>
              </div>

              {/* Navigation links */}
              <Link
                to="/dashboard"
                onClick={closeMobileMenu}
                className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Home className="h-5 w-5" />
                <span>Painel</span>
              </Link>

              {userType === 'admin' && (
                <>
                  <Link
                    to="/admin/students"
                    onClick={closeMobileMenu}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <Users className="h-5 w-5" />
                    <span>Estudantes</span>
                  </Link>
                  <Link
                    to="/admin/teachers"
                    onClick={closeMobileMenu}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <GraduationCap className="h-5 w-5" />
                    <span>Professores</span>
                  </Link>
                  <Link
                    to="/admin/classes"
                    onClick={closeMobileMenu}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <BookOpen className="h-5 w-5" />
                    <span>Cursos</span>
                  </Link>
                  <Link
                    to="/admin/grades"
                    onClick={closeMobileMenu}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <Award className="h-5 w-5" />
                    <span>Notas</span>
                  </Link>
                  <Link
                    to="/admin/tests"
                    onClick={closeMobileMenu}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <ClipboardList className="h-5 w-5" />
                    <span>Testes</span>
                  </Link>
                  <Link
                    to="/admin/admins"
                    onClick={closeMobileMenu}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <User className="h-5 w-5" />
                    <span>Perfil</span>
                  </Link>
                </>
              )}

              {userType === 'student' && (
                <Link
                  to="/student/profile"
                  onClick={closeMobileMenu}
                  className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <User className="h-5 w-5" />
                  <span>Perfil</span>
                </Link>
              )}

              {/* Sign out button */}
              <button
                onClick={() => {
                  closeMobileMenu();
                  handleSignOut();
                }}
                className="flex items-center space-x-3 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors w-full text-left mt-4 border-t border-gray-200 pt-4"
              >
                <LogOut className="h-5 w-5" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}