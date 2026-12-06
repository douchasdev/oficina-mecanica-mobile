import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { LoadingView } from '../components/StateViews';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';

/** Alterna entre fluxo autenticado e não autenticado (RT2, RT3). */
export function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingView message="Inicializando..." />;

  return (
    <NavigationContainer>
      {user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
