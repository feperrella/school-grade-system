import React, { createContext, useEffect, useState } from 'react';
import { authService, supabase } from '../services/supabase';
import type { AuthContextType, Admin, Student } from '../types';

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<Admin | Student | null>(null);
  const [userType, setUserType] = useState<'admin' | 'student' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCurrentUser();
  }, []);

  async function getCurrentUser() {
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser.user);
        setUserType(currentUser.type);
      } else {
        setUser(null);
        setUserType(null);
      }
    } catch (error) {
      // If user from JWT doesn't exist, clear the session
      if (error instanceof Error && error.message.includes('User from sub claim in JWT does not exist')) {
        await supabase.auth.signOut();
        // Don't clear student session here - let authService handle it
      }
      console.error('Error getting current user:', error);
      setUser(null);
      setUserType(null);
    } finally {
      setLoading(false);
    }
  }

  async function signInAdmin(email: string, password: string) {
    const admin = await authService.signInAdmin(email, password);
    setUser(admin);
    setUserType('admin');
  }

  async function signInStudent(username: string, password: string) {
    const student = await authService.signInStudent(username, password);
    // The authService already handles session storage
    setUser(student);
    setUserType('student');
  }

  async function signOut() {
    await authService.signOut();
    // The authService handles clearing student sessions
    setUser(null);
    setUserType(null);
  }

  const value: AuthContextType = {
    user,
    userType,
    loading,
    signInAdmin,
    signInStudent,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}