'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
    const [activeSport, setActiveSport] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    const [filterMenuMode, setFilterMenuMode] = useState<'main' | 'sports' | 'period'>('main');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close options dropdown if clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowFilters(false);
                setFilterMenuMode('main');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const fetchLeaderboard = useCallback(async (period: string, sport: string) => {
        try {
            setLoading(true);
            setError('');
            const res = await fetch(`/api/leaderboard?period=${period}&sport=${sport}`);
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
        if (user) {
            fetchLeaderboard(activePeriod, activeSport);
        }
    }, [user, authLoading, activePeriod, activeSport, router, fetchLeaderboard]);

    const handleResetFilter = () => {
        setActivePeriod('all');
        setActiveSport('all');
        setShowFilters(false);
        setFilterMenuMode('main');
    };

    const hasActiveFilters = activePeriod !== 'all' || activeSport !== 'all';

    if (authLoading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    return (
        <div className="page-container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '1rem' }}>
            <div className="leaderboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h1>🌟 Global Leaderboard</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>See who&apos;s leading the prediction game</p>
                </div>

                {/* Table Top Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', position: 'relative' }} ref={dropdownRef}>
                    <button
                        className={`btn ${hasActiveFilters ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setShowFilters(!showFilters)}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}
                    >
                        <img
                            src="/assets/icons/filter.png"
                            alt="Filter"
                            style={{ height: '20px', width: '20px', objectFit: 'contain' }}
                        />
                        {hasActiveFilters ? '(Active)' : ''}
                    </button>

                    <button
                        className="btn btn-outline"
                        onClick={handleResetFilter}
                        style={{ display: 'flex', alignItems: 'center', padding: '0.5rem' }}
                        title="Reset Filters"
                    >
                        <img
                            src="/assets/icons/reset.png"
                            alt="Reset"
                            style={{ height: '20px', width: '20px', objectFit: 'contain' }}
                        />
                    </button>

                    {showFilters && (
                        <div style={{ position: 'absolute', right: '3rem', top: '100%', marginTop: '0.5rem', background: '#16181f', color: '#f1f5f9', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(212, 162, 74, 0.4)', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', zIndex: 10, width: '250px' }}>
                            {filterMenuMode === 'main' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <button onClick={() => setFilterMenuMode('sports')} style={{ background: 'transparent', color: '#f1f5f9', textAlign: 'left', padding: '0.5rem', borderBottom: '1px solid rgba(212, 162, 74, 0.2)', fontSize: '1rem', fontWeight: 600 }}>Sports</button>
                                    <button onClick={() => setFilterMenuMode('period')} style={{ background: 'transparent', color: '#f1f5f9', textAlign: 'left', padding: '0.5rem', fontSize: '1rem', fontWeight: 600 }}>Time Period</button>
                                </div>
                            )}
                            {filterMenuMode === 'sports' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <button onClick={() => setFilterMenuMode('main')} style={{ background: 'transparent', color: '#d4a24a', textAlign: 'left', padding: '0.25rem 0.5rem', fontSize: '0.8rem', opacity: 0.8 }}>← Back</button>
                                    {[
                                        { value: 'all', label: 'All Sports' },
                                        { value: 'soccer', label: 'Football' },
                                        { value: 'cricket', label: 'Cricket' },
                                        { value: 'formula-1', label: 'Formula 1' }
                                    ].map(s => (
                                        <button key={s.value} onClick={() => { setActiveSport(s.value); setShowFilters(false); setFilterMenuMode('main'); }} style={{ background: 'transparent', color: activeSport === s.value ? '#d4a24a' : '#f1f5f9', textAlign: 'left', padding: '0.5rem', fontWeight: activeSport === s.value ? 700 : 400 }}>{s.label}</button>
                                    ))}
                                </div>
                            )}
                            {filterMenuMode === 'period' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <button onClick={() => setFilterMenuMode('main')} style={{ background: 'transparent', color: '#d4a24a', textAlign: 'left', padding: '0.25rem 0.5rem', fontSize: '0.8rem', opacity: 0.8 }}>← Back</button>
                                    {PERIODS.map(p => (
                                        <button key={p.key} onClick={() => { setActivePeriod(p.key); setShowFilters(false); setFilterMenuMode('main'); }} style={{ background: 'transparent', color: activePeriod === p.key ? '#d4a24a' : '#f1f5f9', textAlign: 'left', padding: '0.5rem', fontWeight: activePeriod === p.key ? 700 : 400 }}>{p.label}</button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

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
