import React, { useMemo } from 'react';
import { AbilityProvider } from '@casl/react';
import { useAuth } from '../context/AuthContext';
import { defineAbilityFor } from './ability';

/**
 * Provides the reactive CASL ability instance derived from AuthContext
 * to the entire React component tree via @casl/react's AbilityProvider.
 */
export function AppAbilityProvider({ children }) {
  const { auth } = useAuth();

  const ability = useMemo(() => {
    if (!auth?.accessToken && !auth?.user && !auth?.role) {
      return defineAbilityFor(null);
    }
    const normalizedUser = {
      ...(auth.user || {}),
      role: auth.role || auth.user?.role,
    };
    return defineAbilityFor(normalizedUser);
  }, [auth]);

  return <AbilityProvider value={ability}>{children}</AbilityProvider>;
}
