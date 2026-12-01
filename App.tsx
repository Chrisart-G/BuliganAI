import React, { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './core/AuthContext';
import { LoginScreen } from './ui/LoginScreen';
import { SignUpScreen } from './ui/SignUpScreen';
import { DashboardScreen } from './ui/DashboardScreen';
import { ChatScreen } from './ui/ChatScreen';

type AppRoute = 'login' | 'signup' | 'dashboard' | 'chat';

const RootNavigator: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('login');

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
      />
    );
  }

  if (currentRoute === 'chat') {
    return <ChatScreen onBack={() => setCurrentRoute('dashboard')} />;
  }

  return (
    <DashboardScreen
      onOpenChat={() => setCurrentRoute('chat')}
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
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
