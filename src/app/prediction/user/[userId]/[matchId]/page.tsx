'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

interface Team {
    id: string;
    name: string;
    fifaCode: string;
    flagUrl: string | null;
}

interface Match {
    id: string;
    homeTeam: Team;
    awayTeam: Team;
    group: string;
    date: string;
    dateUTC: string;
    type: string;
    finished: boolean;
    competition: {
        id: string;
        name: string;
    };
}

export default function PredictPage() {
    const { user, token, isLoading: authLoading, refreshUser } = useAuth();
    const searchParams = useSearchParams();
    const router = useRouter();
    const params = useParams();
    const matchId = params.matchId as string;
    const sport = searchParams.get('sport') || 'soccer';

    const [match, setMatch] = useState<Match | null>(null);
    const [homeScore, setHomeScore] = useState(0);
    const [awayScore, setAwayScore] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // F1 specific
    const [predictedWinner, setPredictedWinner] = useState('');
    const [drivers, setDrivers] = useState<any[]>([]);

    const fetchMatch = useCallback(async () => {
        try {
            const res = await fetch(`/api/matches?sport=${sport}`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            const found = (data.matches || []).find(
                (m: Match) => String(m.id) === String(matchId)
            );
            if (!found) throw new Error('Match not found');
            setMatch(found);

            if (sport === 'formula-1') {
                const driverRes = await fetch('https://api.jolpi.ca/ergast/f1/2026/drivers.json');
                const driverData = await driverRes.json();
                setDrivers(driverData.MRData?.DriverTable?.Drivers || []);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load match');
        } finally {
            setLoading(false);
        }
    }, [matchId, sport]);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (user) fetchMatch();
    }, [user, authLoading, router, fetchMatch]);

    const handleSubmit = async () => {
        if (!token || !matchId || !match) return;
        setSubmitting(true);
        setError('');

        try {
            const res = await fetch('/api/predictions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    matchId: matchId,
                    predictedHomeScore: homeScore,
                    predictedAwayScore: awayScore,
                    predictedWinner: sport === 'formula-1' ? predictedWinner : null,
                    competitionId: match.competition.id,
                    competitionName: match.competition.name,
                    sportCategory: sport,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            setSuccess('Prediction submitted successfully! 🎉');

            // Instantly refresh the parent context profile to fetch the new streak
            await refreshUser();

            setTimeout(() => router.push(`/fixtures?sport=${sport}`), 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to submit prediction');
        } finally {
            setSubmitting(false);
        }
    };

    const adjustScore = (team: 'home' | 'away', delta: number) => {
        if (team === 'home') {
            setHomeScore((prev) => Math.max(0, Math.min(20, prev + delta)));
        } else {
            setAwayScore((prev) => Math.max(0, Math.min(20, prev + delta)));
        }
    };

    const formatDate = (dateUtcStr: string) => {
        const matchDate = new Date(dateUtcStr);
        return matchDate.toLocaleString(undefined, {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: 'numeric', minute: '2-digit', hour12: true,
        });
    };

    if (authLoading || loading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
                <div className="loading-text">Loading match...</div>
            </div>
        );
    }

    if (!match) {
        return (
            <div className="predict-page">
                <div className="predict-card" style={{ textAlign: 'center' }}>
                    <h2>Match not found</h2>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
                        This match doesn&apos;t exist or hasn&apos;t been scheduled yet.
                    </p>
                    <Link href="/fixtures" className="btn btn-primary">
                        ← Back to Fixtures
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="predict-page">
            <div className="predict-card">
                <div className="predict-header">
                    <h1>🎯 Make Your Prediction</h1>
                    <p className="predict-match-info">
                        <strong>{match.competition.name}</strong><br />
                        {match.type === 'group' ? `Group ${match.group}` : match.type.toUpperCase()} · {formatDate(match.dateUTC)}
                    </p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {success && <div className="alert alert-success">{success}</div>}

                <div className="predict-teams">
                    {sport === 'formula-1' ? (
                        <div style={{ padding: '2rem', textAlign: 'center', width: '100%' }}>
                            <h3 style={{ marginBottom: '1rem' }}>Select the Winner:</h3>
                            <select
                                className="form-input"
                                value={predictedWinner}
                                onChange={(e) => setPredictedWinner(e.target.value)}
                                style={{ width: '100%', maxWidth: '300px', margin: '0 auto', display: 'block', padding: '1rem' }}
                            >
                                <option value="" disabled>Choose a driver...</option>
                                {drivers.map(d => (
                                    <option key={d.driverId} value={d.driverId}>{d.givenName} {d.familyName}</option>
                                ))}
                            </select>
                        </div>
                    ) : (
                        <>
                            {/* Home Team */}
                            <div className="predict-team">
                                {match.homeTeam.flagUrl && (
                                    <img src={match.homeTeam.flagUrl} alt={match.homeTeam.name} className="predict-flag" />
                                )}
                                <span className="predict-team-name">{match.homeTeam.name}</span>
                                <div className="predict-score-input">
                                    <button
                                        className="score-btn"
                                        onClick={() => adjustScore('home', -1)}
                                        disabled={homeScore <= 0 || submitting}
                                        aria-label="Decrease home score"
                                    >−</button>
                                    <input
                                        type="number"
                                        className="score-input"
                                        value={homeScore}
                                        readOnly
                                        disabled={submitting}
                                    />
                                    <button
                                        className="score-btn"
                                        onClick={() => adjustScore('home', 1)}
                                        disabled={homeScore >= 20 || submitting}
                                        aria-label="Increase home score"
                                    >+</button>
                                </div>
                            </div>

                            <div className="predict-divider">vs</div>

                            {/* Away Team */}
                            <div className="predict-team">
                                {match.awayTeam.flagUrl && (
                                    <img src={match.awayTeam.flagUrl} alt={match.awayTeam.name} className="predict-flag" />
                                )}
                                <span className="predict-team-name">{match.awayTeam.name}</span>
                                <div className="predict-score-input">
                                    <button
                                        className="score-btn"
                                        onClick={() => adjustScore('away', -1)}
                                        disabled={awayScore <= 0 || submitting}
                                        aria-label="Decrease away score"
                                    >−</button>
                                    <input
                                        type="number"
                                        className="score-input"
                                        value={awayScore}
                                        readOnly
                                        disabled={submitting}
                                    />
                                    <button
                                        className="score-btn"
                                        onClick={() => adjustScore('away', 1)}
                                        disabled={awayScore >= 20 || submitting}
                                        aria-label="Increase away score"
                                    >+</button>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="predict-actions">
                    <button
                        className="btn btn-primary"
                        style={{ width: '100%', maxWidth: '300px', fontSize: '1.2rem', padding: '1rem' }}
                        onClick={handleSubmit}
                        disabled={submitting || (sport === 'formula-1' && !predictedWinner)}
                    >
                        {submitting ? 'Submitting...' : 'Confirm Prediction'}
                    </button>
                </div>

                {/* Scoring info */}
                <div style={{
                    background: 'var(--bg-glass)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1rem',
                    marginBottom: '1.5rem',
                    fontSize: '0.8125rem',
                    color: 'var(--text-secondary)',
                }}>
                    <strong style={{ color: 'var(--gold)' }}>Scoring:</strong>{' '}
                    Exact match = 10pts. Off by 1 goal = 7pts. Off by 2 = 6pts. The closer you are, the more you earn!
                </div>

                <button
                    className="btn btn-primary btn-lg"
                    onClick={handleSubmit}
                    disabled={submitting || !!success}
                    style={{ width: '100%' }}
                >
                    {submitting ? 'Submitting...' : success ? '✓ Submitted!' : '🚀 Submit Prediction'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                    <Link
                        href="/fixtures"
                        style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}
                    >
                        ← Back to Fixtures
                    </Link>
                </div>
            </div>
        </div>
    );
}
