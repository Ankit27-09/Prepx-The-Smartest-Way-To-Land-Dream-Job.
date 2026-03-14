/**
 * AuthContext - Wrapper around Redux auth state for components that expect Context API
 * This bridges the gap between Redux state and components that use useAuth() hook
 */

import { createContext, useContext, type ReactNode } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store/store';
import type { User } from '@/types';

interface AuthContextType {
    token: string | null;
    isLoggedIn: boolean;
    user: User | null;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const { accessToken, isLoggedIn, user, loading } = useSelector(
        (state: RootState) => state.auth
    );

    const value: AuthContextType = {
        token: accessToken,
        isLoggedIn,
        user,
        loading,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);

    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }

    return context;
}

export default AuthContext;
