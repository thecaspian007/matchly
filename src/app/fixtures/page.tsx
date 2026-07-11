'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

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
    homeScore: number | null;
    awayScore: number | null;
    group: string;
    matchday: string;
    date: string;
    dateUTC: string;
    stadiumId: string;
    finished: boolean;
    timeElapsed: string;
    type: string;
    competition: {
        id: string;
        name: string;
    }
}

interface Prediction {
    match_id: string;
}

const STAGE_LABELS: Record<string, string> = {
    all: 'All Matches',
    group: 'Group Stage',
    r32: 'Round of 32',
    r16: 'Round of 16',
    qf: 'Quarter-finals',
    sf: 'Semi-finals',
    third: '3rd Place',
    final: 'Final',
};

/**
 * Convert a UTC ISO string to a user-friendly local time string
 */
function formatToLocalTime(dateUtcStr: string): string {
    const matchDate = new Date(dateUtcStr);

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const matchLocal = new Date(matchDate.toLocaleString());
    const matchDay = new Date(matchLocal.getFullYear(), matchLocal.getMonth(), matchLocal.getDate());

    const diffDays = Math.round((matchDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    const timeStr = matchDate.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });

    if (diffDays === 0) return `Today, ${timeStr}`;
    if (diffDays === 1) return `Tomorrow, ${timeStr}`;
    if (diffDays === -1) return `Yesterday, ${timeStr}`;

    const dateLabel = matchDate.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    });
    return `${dateLabel}, ${timeStr}`;
}

export default function FixturesPage() {
    const { user, token, isLoading: authLoading } = useAuth();
    const searchParams = useSearchParams();
    const router = useRouter();
    const sport = searchParams.get('sport') || 'soccer';
    const sportDisplay = sport.charAt(0).toUpperCase() + sport.slice(1).replace('-', ' ');
    const [matches, setMatches] = useState<Match[]>([]);
    const [predictions, setPredictions] = useState<Prediction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeStage, setActiveStage] = useState('all');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [matchesRes, predictionsRes] = await Promise.all([
                fetch(`/api/matches?sport=${sport}`),
                token
                    ? fetch('/api/predictions', {
                        headers: { Authorization: `Bearer ${token}` },
                    })
                    : Promise.resolve(null),
            ]);

            const matchesData = await matchesRes.json();
            if (!matchesRes.ok) throw new Error(matchesData.error);
            setMatches(matchesData.matches || []);

            if (predictionsRes) {
                const predictionsData = await predictionsRes.json();
                if (predictionsRes.ok) {
                    setPredictions(predictionsData.predictions || []);
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load fixtures');
        } finally {
            setLoading(false);
        }
    }, [token, sport]);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (user) fetchData();
    }, [user, authLoading, router, fetchData]);

    const predictedMatchIds = new Set(predictions.map((p) => p.match_id));

    const filteredMatches =
        activeStage === 'all'
            ? matches
            : matches.filter((m) => m.type === activeStage);

    // Group matches by group letter or stage
    const groupedMatches = filteredMatches.reduce<Record<string, Match[]>>(
        (acc, match) => {
            const key = match.type === 'group' ? `Group ${match.group}` : STAGE_LABELS[match.type] || match.type;
            if (!acc[key]) acc[key] = [];
            acc[key].push(match);
            return acc;
        },
        {}
    );

    const getMatchStatus = (match: Match) => {
        if (match.finished) return { label: 'Finished', className: 'finished' };
        // Check if the match has started by comparing UTC time to now
        const hasStarted = new Date(match.dateUTC).getTime() <= Date.now();
        if (hasStarted) return { label: 'Live', className: 'live' };
        return { label: 'Upcoming', className: 'upcoming' };
    };

    /**
     * Prediction allowed if:
     * 1. Match is not finished
     * 2. Match hasn't started (live)
     * 3. Both teams are determined (not TBD)
     * 4. User hasn't already predicted this match
     */
    const canPredict = (match: Match) => {
        if (match.finished) return false;

        // Cannot predict if match has already started according to UTC
        const hasStarted = new Date(match.dateUTC).getTime() <= Date.now();
        if (hasStarted) return false;

        if (match.homeTeam.id === '0' || match.awayTeam.id === '0') return false;
        if (predictedMatchIds.has(match.id)) return false;
        return true;
    };

    const stages = ['all', ...Array.from(new Set(matches.map((m) => m.type)))];

    if (authLoading || loading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
                <div className="loading-text">Loading fixtures...</div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1 style={{ textTransform: 'capitalize' }}>⚽ {sportDisplay} Fixtures</h1>
                <p>Select a match to predict the score. You can predict once per match before it starts.</p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {/* Stage filter tabs */}
            <div className="stage-tabs">
                {stages.map((stage) => (
                    <button
                        key={stage}
                        className={`stage-tab ${activeStage === stage ? 'active' : ''}`}
                        onClick={() => setActiveStage(stage)}
                    >
                        {STAGE_LABELS[stage] || stage}
                    </button>
                ))}
            </div>

            {/* Grouped matches */}
            {Object.entries(groupedMatches).map(([groupName, groupMatches]) => (
                <div key={groupName} className="group-section">
                    <h2 className="group-title">{groupName}</h2>
                    <div className="matches-grid">
                        {groupMatches.map((match) => {
                            const localTime = formatToLocalTime(match.dateUTC);
                            const status = getMatchStatus(match);
                            const isPredicted = predictedMatchIds.has(match.id);
                            const canPredictMatch = canPredict(match);
                            const stageLabel = match.type === 'group'
                                ? `Group ${match.group}`
                                : STAGE_LABELS[match.type] || match.type;

                            return (
                                <div key={match.id} className="match-card">
                                    {/* Title bar */}
                                    <div className="match-card-title">
                                        {match.homeTeam.name} vs {match.awayTeam.name}
                                    </div>

                                    {/* Sub-info: tournament + local time */}
                                    <div className="match-card-subinfo">
                                        <span className="match-tournament-label">{match.competition.name}</span>
                                        <span className="match-card-dot">·</span>
                                        <span className="match-local-time">{localTime}</span>
                                    </div>

                                    {/* Teams with flags */}
                                    <div className="match-teams">
                                        <div className="match-team">
                                            {match.homeTeam.flagUrl ? (
                                                <img
                                                    src={match.homeTeam.flagUrl}
                                                    alt={match.homeTeam.name}
                                                    className="match-flag"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="match-flag-placeholder">🏳️</div>
                                            )}
                                            <span className="match-team-name">{match.homeTeam.name}</span>
                                        </div>

                                        {match.finished ? (
                                            <div className="match-score-display">
                                                {match.homeScore} - {match.awayScore}
                                            </div>
                                        ) : (
                                            <span className="match-vs">vs</span>
                                        )}

                                        <div className="match-team">
                                            {match.awayTeam.flagUrl ? (
                                                <img
                                                    src={match.awayTeam.flagUrl}
                                                    alt={match.awayTeam.name}
                                                    className="match-flag"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="match-flag-placeholder">🏳️</div>
                                            )}
                                            <span className="match-team-name">{match.awayTeam.name}</span>
                                        </div>
                                    </div>

                                    {/* Stage label centered */}
                                    <div className="match-stage-label">{stageLabel}</div>

                                    {/* Footer */}
                                    <div className="match-card-footer">
                                        <div className={`match-status ${status.className}`}>
                                            <span className="match-status-dot" />
                                            {status.label}
                                        </div>

                                        {isPredicted ? (
                                            <span className="match-predicted-badge">✓ Predicted</span>
                                        ) : canPredictMatch ? (
                                            <button
                                                className="match-predict-btn open"
                                                onClick={() => router.push(`/prediction/user/${user?.id}/${match.id}`)}
                                            >
                                                🎯 Predict
                                            </button>
                                        ) : (
                                            <button className="match-predict-btn closed" disabled>
                                                {match.finished
                                                    ? 'Ended'
                                                    : match.homeTeam.id === '0'
                                                        ? 'TBD'
                                                        : 'Started'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}

            {filteredMatches.length === 0 && !loading && (
                <div className="empty-state">
                    <div className="empty-state-icon">⚽</div>
                    <div className="empty-state-text">No matches found</div>
                    <div className="empty-state-sub">Try a different filter</div>
                </div>
            )}
        </div>
    );
}
