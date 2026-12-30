import React, { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './core/AuthContext';
import { SettingsProvider, useSettings } from './core/SettingsContext';
import { syncAllOfflineFirst } from './core/syncService';
import { AdminSession } from './core/supabaseClient';
import { LoginScreen } from './ui/LoginScreen';
import { SignUpScreen } from './ui/SignUpScreen';
import { DashboardScreen } from './ui/DashboardScreen';
import { ChatScreen } from './ui/ChatScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { AdminDashboardScreen } from './ui/AdminDashboardScreen';
import { HazardType } from './ui/HazardSelector';

type AppRoute = 'login' | 'signup' | 'dashboard' | 'chat' | 'settings' | 'admin';

export interface ChatLaunchOptions {
  initialHazard?: HazardType;
  autoStartVoice?: boolean;
  initialPrompt?: string;
}

const RootNavigator: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const { themeMode } = useSettings();
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('login');
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [chatLaunchOpts, setChatLaunchOpts] = useState<ChatLaunchOptions>({});

  // Silent non-blocking offline-first sync on startup when user is signed in
  useEffect(() => {
    if (currentUser) {
      void syncAllOfflineFirst();
    }
  }, [currentUser?.id]);

  // Bind native Android hardware & swipe-gesture Back button to in-app navigation
  useEffect(() => {
    const onBackPress = () => {
      if (isAdminSession && currentRoute === 'admin') {
        setIsAdminSession(false);
        setAdminSession(null);
        setCurrentRoute('login');
        return true;
      }
      if (!currentUser && currentRoute === 'signup') {
        setCurrentRoute('login');
        return true;
      }
      if (currentUser && (currentRoute === 'chat' || currentRoute === 'settings')) {
        setCurrentRoute('dashboard');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [currentRoute, currentUser, isAdminSession]);

  const openChatWithOptions = (opts: ChatLaunchOptions = {}) => {
    setChatLaunchOpts(opts);
    setCurrentRoute('chat');
  };

  return (
    <>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      {isAdminSession && currentRoute === 'admin' ? (
        <AdminDashboardScreen
          adminSession={adminSession}
          onLogout={() => {
            setIsAdminSession(false);
            setAdminSession(null);
            setCurrentRoute('login');
          }}
        />
      ) : !currentUser ? (
        currentRoute === 'signup' ? (
          <SignUpScreen
            onNavigateToLogin={() => setCurrentRoute('login')}
            onSignUpSuccess={() => setCurrentRoute('dashboard')}
          />
        ) : (
          <LoginScreen
            onNavigateToSignUp={() => setCurrentRoute('signup')}
            onLoginSuccess={() => setCurrentRoute('dashboard')}
            onAdminLoginSuccess={(session) => {
              setAdminSession(session ?? null);
              setIsAdminSession(true);
              setCurrentRoute('admin');
            }}
          />
        )
      ) : currentRoute === 'chat' ? (
        <ChatScreen
          initialHazard={chatLaunchOpts.initialHazard}
          autoStartVoice={chatLaunchOpts.autoStartVoice}
          initialPrompt={chatLaunchOpts.initialPrompt}
          onBack={() => setCurrentRoute('dashboard')}
        />
      ) : currentRoute === 'settings' ? (
        <SettingsScreen onBack={() => setCurrentRoute('dashboard')} />
      ) : (
        <DashboardScreen
          onOpenChat={(opts) => openChatWithOptions(opts)}
          onOpenSettings={() => setCurrentRoute('settings')}
          onLogout={() => {
            logout();
            setCurrentRoute('login');
          }}
        />
      )}
    </>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
