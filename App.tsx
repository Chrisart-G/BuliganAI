import React, { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './core/AuthContext';
import { SettingsProvider } from './core/SettingsContext';
import { LoginScreen } from './ui/LoginScreen';
import { SignUpScreen } from './ui/SignUpScreen';
import { DashboardScreen } from './ui/DashboardScreen';
import { ChatScreen } from './ui/ChatScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { AdminDashboardScreen } from './ui/AdminDashboardScreen';

type AppRoute = 'login' | 'signup' | 'dashboard' | 'chat' | 'settings' | 'admin';

const RootNavigator: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('login');
  const [isAdminSession, setIsAdminSession] = useState(false);

  if (isAdminSession && currentRoute === 'admin') {
    return (
      <AdminDashboardScreen
        onLogout={() => {
          setIsAdminSession(false);
          setCurrentRoute('login');
        }}
      />
    );
  }

  if (!currentUser) {
    if (currentRoute === 'signup') {
      return (
        <SignUpScreen
          onNavigateToLogin={() => setCurrentRoute('login')}
          onSignUpSuccess={() => setCurrentRoute('dashboard')}
        />
      );
    }
    return (
      <LoginScreen
        onNavigateToSignUp={() => setCurrentRoute('signup')}
        onLoginSuccess={() => setCurrentRoute('dashboard')}
        onAdminLoginSuccess={() => {
          setIsAdminSession(true);
          setCurrentRoute('admin');
        }}
      />
    );
  }

  if (currentRoute === 'chat') {
    return <ChatScreen onBack={() => setCurrentRoute('dashboard')} />;
  }

  if (currentRoute === 'settings') {
    return <SettingsScreen onBack={() => setCurrentRoute('dashboard')} />;
  }

  return (
    <DashboardScreen
      onOpenChat={() => setCurrentRoute('chat')}
      onOpenSettings={() => setCurrentRoute('settings')}
      onLogout={() => {
        logout();
        setCurrentRoute('login');
      }}
    />
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SettingsProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
