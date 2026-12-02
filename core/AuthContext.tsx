import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile, BarangayHinigaran } from '../core/userTypes';
import {
  registerUserOffline,
  loginUserOffline,
  saveActiveSession,
  clearActiveSession,
  restoreActiveSession,
  updateUserProfile,
} from '../core/userAuth';

interface AuthContextType {
  currentUser: UserProfile | null;
  isLoading: boolean;
  login: (phone: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (
    fullName: string,
    phone: string,
    barangay: BarangayHinigaran,
    pin: string,
    purok?: string
  ) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: {
    fullName: string;
    barangay: BarangayHinigaran;
    purok?: string;
    newPin?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore saved offline login session on app startup
  useEffect(() => {
    restoreActiveSession()
      .then((user) => {
        if (user) setCurrentUser(user);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (phone: string, pin: string) => {
    setIsLoading(true);
    try {
      const user = await loginUserOffline(phone, pin);
      if (!user) {
        setIsLoading(false);
        return { success: false, error: 'Incorrect phone number or 4-digit PIN.' };
      }
      await saveActiveSession(user.id);
      setCurrentUser(user);
      setIsLoading(false);
      return { success: true };
    } catch (err: unknown) {
      setIsLoading(false);
      return { success: false, error: (err as Error).message || 'Login failed.' };
    }
  };

  const signUp = async (
    fullName: string,
    phone: string,
    barangay: BarangayHinigaran,
    pin: string,
    purok?: string
  ) => {
    setIsLoading(true);
    try {
      const user = await registerUserOffline(fullName, phone, barangay, pin, purok);
      await saveActiveSession(user.id);
      setCurrentUser(user);
      setIsLoading(false);
      return { success: true };
    } catch (err: unknown) {
      setIsLoading(false);
      return { success: false, error: (err as Error).message || 'Registration failed.' };
    }
  };

  const updateProfile = async (updates: {
    fullName: string;
    barangay: BarangayHinigaran;
    purok?: string;
    newPin?: string;
  }) => {
    if (!currentUser) return { success: false, error: 'No active user session.' };
    setIsLoading(true);
    try {
      const updated = await updateUserProfile(currentUser.id, updates);
      if (updated) setCurrentUser(updated);
      setIsLoading(false);
      return { success: true };
    } catch (err: unknown) {
      setIsLoading(false);
      return { success: false, error: (err as Error).message || 'Failed to update profile.' };
    }
  };

  const logout = () => {
    clearActiveSession().catch(() => {});
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, login, signUp, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
