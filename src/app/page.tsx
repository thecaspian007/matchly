'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import Image from 'next/image';

export default function LandingPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    // Refactor to not redirect, but render sport selector if logged in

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

    const SPORTS = [
        { id: 'soccer', name: 'Football (Soccer)', image: '/assets/sports/soccer.png' },
        { id: 'cricket', name: 'Cricket', image: '/assets/sports/cricket.png' },
        { id: 'formula-1', name: 'Formula 1', image: '/assets/sports/formula-1.png' },
        { id: 'basketball', name: 'Basketball', image: '/assets/sports/basketball.png' },
        { id: 'field-hockey', name: 'Field Hockey', image: '/assets/sports/field-hockey.png' },
        { id: 'tennis', name: 'Tennis', image: '/assets/sports/tennis.png' },
        { id: 'volleyball', name: 'Volleyball', image: '/assets/sports/volleyball.png' },
        { id: 'table-tennis', name: 'Table Tennis', image: '/assets/sports/table-tennis.png' },
        { id: 'baseball', name: 'Baseball', image: '/assets/sports/baseball.png' },
        { id: 'golf', name: 'Golf', image: '/assets/sports/golf.png' },
        { id: 'rugby', name: 'Rugby', image: '/assets/sports/rugby.png' },
    ];

    if (isLoading) {
        return (
            <div className="loading-container" style={{ minHeight: '100vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    if (user) {
        return (
            <div className="page-container" style={{ maxWidth: '1200px' }}>
                <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem', background: 'var(--gradient-gold)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>🎯 Pick the sport you like</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Select a category to start predicting and climb the global leaderboards</p>
                </div>

                <div className="sports-grid">
                    {SPORTS.map(sport => (
                        <div
                            key={sport.id}
                            className="sport-card"
                            onClick={() => router.push(`/fixtures?sport=${sport.id}`)}
                        >
                            <Image
                                src={sport.image}
                                alt={sport.name}
                                fill
                                priority={true}
                                unoptimized={true}
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                className="sport-card-bg"
                                style={{ objectFit: 'cover' }}
                            />
                            <div className="sport-card-overlay" />
                            <div className="sport-card-content">
                                <h3 className="sport-card-title">{sport.name}</h3>
                            </div>
                        </div>
                    ))}
                </div>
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
                <div className="landing-trophy">🎯</div>
                <div className="landing-year">MATCHLY SPORTS PREDICTION</div>
                <h1 className="landing-title">
                    Predict. Compete. Glory.
                </h1>
                <p className="landing-subtitle">
                    Think you know sports? Predict match scores, earn points for accuracy,
                    and climb the global leaderboard across 10 major global sports. Prove you&apos;re
                    the ultimate oracle.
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
                        <div className="landing-stat-value">10</div>
                        <div className="landing-stat-label">Global Sports</div>
                    </div>
                    <div className="landing-stat">
                        <div className="landing-stat-value">24/7</div>
                        <div className="landing-stat-label">Live Action</div>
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
