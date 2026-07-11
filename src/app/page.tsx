'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';

export default function LandingPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && user) {
            router.push('/fixtures');
        }
    }, [user, isLoading, router]);

    // Generate particle positions deterministically
    const particles = useMemo(() => {
        return Array.from({ length: 30 }, (_, i) => ({
            id: i,
            left: `${(i * 3.33) % 100}%`,
            animationDelay: `${(i * 0.2) % 6}s`,
            animationDuration: `${4 + (i % 4)}s`,
            size: `${2 + (i % 4)}px`,
            opacity: 0.3 + (i % 5) * 0.15,
        }));
    }, []);

    if (isLoading) {
        return (
            <div className="loading-container" style={{ minHeight: '100vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    return (
        <div className="landing-page">
            <div className="landing-bg" />

            {/* Floating particles */}
            <div className="landing-particles">
                {particles.map((p) => (
                    <div
                        key={p.id}
                        className="particle"
                        style={{
                            left: p.left,
                            animationDelay: p.animationDelay,
                            animationDuration: p.animationDuration,
                            width: p.size,
                            height: p.size,
                        }}
                    />
                ))}
            </div>

            <div className="landing-content">
                <div className="landing-trophy">🏆</div>
                <div className="landing-year">FIFA WORLD CUP 2026</div>
                <h1 className="landing-title">
                    Predict. Compete. Glory.
                </h1>
                <p className="landing-subtitle">
                    Think you know football? Predict match scores, earn points for accuracy,
                    and climb the global leaderboard. Challenge your friends and prove you&apos;re
                    the ultimate football oracle.
                </p>

                <div className="landing-buttons">
                    <Link href="/register" className="btn btn-primary btn-lg">
                        🚀 Start Predicting
                    </Link>
                    <Link href="/login" className="btn btn-secondary btn-lg">
                        Sign In
                    </Link>
                </div>

                <div className="landing-stats">
                    <div className="landing-stat">
                        <div className="landing-stat-value">48</div>
                        <div className="landing-stat-label">Teams</div>
                    </div>
                    <div className="landing-stat">
                        <div className="landing-stat-value">104</div>
                        <div className="landing-stat-label">Matches</div>
                    </div>
                    <div className="landing-stat">
                        <div className="landing-stat-value">16</div>
                        <div className="landing-stat-label">Stadiums</div>
                    </div>
                    <div className="landing-stat">
                        <div className="landing-stat-value">10</div>
                        <div className="landing-stat-label">Max Points</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
