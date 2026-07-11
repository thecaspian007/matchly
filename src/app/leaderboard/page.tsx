'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

interface LeaderboardEntry {
    rank: number;
    user_id: string;
    name: string;
    email: string;
    avatar_url: string | null;
    total_points: number;
    matches_scored: number;
    exact_matches: number;
    total_predictions: number;
}

const PERIODS = [
    { key: 'all', label: 'All Time' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'daily', label: 'Daily' },
];

const RANK_MEDALS: Record<number, string> = {
    1: '🥇',
    2: '🥈',
    3: '🥉',
};

export default function LeaderboardPage() {
    const { user, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [activePeriod, setActivePeriod] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchLeaderboard = useCallback(async (period: string) => {
        try {
            setLoading(true);
            setError('');
            const res = await fetch(`/api/leaderboard?period=${period}`);
            const data = await res.json();

            if (!res.ok) throw new Error(data.error);
            setLeaderboard(data.leaderboard || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (user) fetchLeaderboard(activePeriod);
    }, [user, authLoading, router, activePeriod, fetchLeaderboard]);

    const handlePeriodChange = (period: string) => {
        setActivePeriod(period);
    };

    if (authLoading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>🏆 Leaderboard</h1>
                <p>See who&apos;s leading the prediction game</p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {/* Period filters */}
            <div className="leaderboard-filters">
                {PERIODS.map((period) => (
                    <button
                        key={period.key}
                        className={`filter-btn ${activePeriod === period.key ? 'active' : ''}`}
                        onClick={() => handlePeriodChange(period.key)}
                    >
                        {period.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="loading-container">
                    <div className="loading-spinner" />
                    <div className="loading-text">Loading rankings...</div>
                </div>
            ) : leaderboard.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">🏆</div>
                    <div className="empty-state-text">No scores yet</div>
                    <div className="empty-state-sub">
                        The leaderboard will populate once matches are evaluated
                    </div>
                </div>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table className="leaderboard-table">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>Player</th>
                                <th>Points</th>
                                <th>Exact</th>
                                <th>Predicted</th>
                            </tr>
                        </thead>
                        <tbody>
                            {leaderboard.map((entry) => {
                                const isCurrentUser = user && entry.user_id === user.id;
                                const medal = RANK_MEDALS[entry.rank];

                                return (
                                    <tr
                                        key={entry.user_id}
                                        className={isCurrentUser ? 'current-user' : ''}
                                    >
                                        <td>
                                            {medal ? (
                                                <span className="rank-medal">{medal}</span>
                                            ) : (
                                                <span className="rank-number">{entry.rank}</span>
                                            )}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                {entry.avatar_url ? (
                                                    <img
                                                        src={entry.avatar_url}
                                                        alt={entry.name}
                                                        style={{
                                                            width: '32px',
                                                            height: '32px',
                                                            borderRadius: '50%',
                                                            objectFit: 'cover',
                                                            border: '2px solid rgba(255,255,255,0.1)',
                                                        }}
                                                    />
                                                ) : (
                                                    <div style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '50%',
                                                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontSize: '0.8rem',
                                                        fontWeight: 700,
                                                        color: '#fff',
                                                        flexShrink: 0,
                                                    }}>
                                                        {entry.name.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <span style={{ fontWeight: isCurrentUser ? 700 : 400 }}>
                                                    {entry.name}
                                                    {isCurrentUser && (
                                                        <span style={{ color: 'var(--gold)', fontSize: '0.75rem', marginLeft: '0.5rem' }}>
                                                            (You)
                                                        </span>
                                                    )}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="points-value">{entry.total_points}</span>
                                        </td>
                                        <td>
                                            {entry.exact_matches > 0 && (
                                                <span className="exact-badge">{entry.exact_matches} 🎯</span>
                                            )}
                                        </td>
                                        <td style={{ color: 'var(--text-secondary)' }}>
                                            {entry.total_predictions || entry.matches_scored}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
