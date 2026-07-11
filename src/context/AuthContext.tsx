'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface User {
    id: string;
    name: string;
    email: string;
    age: number;
    avatar_url?: string | null;
    current_streak?: number;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, age: number, password: string) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Restore session from localStorage
        const savedToken = localStorage.getItem('wc_token');
        const savedUser = localStorage.getItem('wc_user');
        if (savedToken && savedUser) {
            setToken(savedToken);
            setUser(JSON.parse(savedUser));

            // Re-sync fresh payload (especially streaks!) silently in the background
            fetch('/api/user/profile', {
                headers: { Authorization: `Bearer ${savedToken}` }
            })
                .then(res => res.ok ? res.json() : null)
                .then(data => {
                    if (data && data.user) {
                        setUser(prev => {
                            const next = { ...prev, ...data.user };
                            localStorage.setItem('wc_user', JSON.stringify(next));
                            return next;
                        });
                    }
                })
                .catch(() => { }); // silent fail
        }
        setIsLoading(false);
    }, []);

    const refreshUser = useCallback(async () => {
        const currentToken = localStorage.getItem('wc_token');
        if (!currentToken) return;
        try {
            const res = await fetch('/api/user/profile', {
                headers: { Authorization: `Bearer ${currentToken}` }
            });
            if (res.ok) {
                const { user: dbUser } = await res.json();
                setUser(prev => {
                    const next = { ...prev, ...dbUser };
                    localStorage.setItem('wc_user', JSON.stringify(next));
                    return next as User;
                });
            }
        } catch (e) {
            console.error('Failed to refresh user', e);
        }
    }, []);

    // Sync on initial load
    useEffect(() => {
        if (!isLoading && token) {
            refreshUser();
        }
    }, [isLoading, token, refreshUser]);

    const saveSession = useCallback((userData: User, authToken: string) => {
        setUser(userData);
        setToken(authToken);
        localStorage.setItem('wc_token', authToken);
        localStorage.setItem('wc_user', JSON.stringify(userData));
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');

        saveSession(data.user, data.token);
    }, [saveSession]);

    const register = useCallback(async (name: string, email: string, age: number, password: string) => {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, age, password }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');

        saveSession(data.user, data.token);
    }, [saveSession]);

    const logout = useCallback(() => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('wc_token');
        localStorage.removeItem('wc_user');
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout, refreshUser, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
