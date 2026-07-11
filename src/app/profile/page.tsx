'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@supabase/supabase-js';

interface PredictionScore {
    points: number;
    is_exact_match: boolean;
    distance: number;
    actual_home_score: number;
    actual_away_score: number;
}

interface Prediction {
    id: string;
    match_id: string;
    predicted_home_score: number;
    predicted_away_score: number;
    home_team_name: string;
    away_team_name: string;
    match_date: string;
    created_at: string;
    scores: PredictionScore[];
}

export default function ProfilePage() {
    const { user, token, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [predictions, setPredictions] = useState<Prediction[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

    // Sync timezone on mount and fetch profile
    useEffect(() => {
        if (!token) return;
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // Update timezone silently
        fetch('/api/user/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ timezone })
        }).catch(err => console.error('Failed to sync timezone', err));

        // Fetch profile
        fetch('/api/user/profile', {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(r => r.json())
            .then(data => {
                if (data?.user?.avatar_url) {
                    setAvatarUrl(data.user.avatar_url);
                }
            })
            .catch(err => console.error('Failed to fetch profile', err));

    }, [token]);

    const fetchPredictions = useCallback(async () => {
        if (!token) return;
        try {
            setLoading(true);
            const res = await fetch('/api/predictions', {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (res.ok) setPredictions(data.predictions || []);
        } catch {
            // Silently handle
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (user) fetchPredictions();
    }, [user, authLoading, router, fetchPredictions]);

    // Calculate stats
    const totalPoints = predictions.reduce((sum, p) => {
        const score = p.scores?.[0];
        return sum + (score?.points || 0);
    }, 0);

    const scoredPredictions = predictions.filter((p) => p.scores?.length > 0);
    const exactMatches = scoredPredictions.filter(
        (p) => p.scores?.[0]?.is_exact_match
    ).length;

    const avgPoints =
        scoredPredictions.length > 0
            ? (totalPoints / scoredPredictions.length).toFixed(1)
            : '0';

    if (authLoading || loading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ position: 'relative' }}>
                    <div
                        style={{
                            width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--bg-glass)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem',
                            overflow: 'hidden', border: '2px solid var(--border-subtle)', cursor: 'pointer'
                        }}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        {avatarUrl ? (
                            <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                            '👤'
                        )}
                    </div>
                    {uploadingAvatar && (
                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div className="loading-spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }} />
                        </div>
                    )}
                    <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !token || !user) return;
                            setUploadingAvatar(true);
                            try {
                                const supabase = createClient(
                                    process.env.NEXT_PUBLIC_SUPABASE_URL!,
                                    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
                                );
                                const fileExt = file.name.split('.').pop();
                                const fileName = `${user.id}-${Date.now()}.${fileExt}`;

                                const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file);
                                if (uploadError) throw uploadError;

                                const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);

                                await fetch('/api/user/profile', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                    body: JSON.stringify({ avatar_url: publicUrl })
                                });

                                setAvatarUrl(publicUrl);
                            } catch (err) {
                                console.error('Upload failed', err);
                                alert('Failed to upload avatar');
                            } finally {
                                setUploadingAvatar(false);
                            }
                        }}
                    />
                </div>
                <div>
                    <h1>{user?.name}</h1>
                    <p>{user?.email}</p>
                </div>
            </div>

            {/* Stats cards */}
            <div className="profile-stats">
                <div className="stat-card">
                    <div className="stat-card-value">{totalPoints}</div>
                    <div className="stat-card-label">Total Points</div>
                </div>
                <div className="stat-card">
                    <div className="stat-card-value">{predictions.length}</div>
                    <div className="stat-card-label">Predictions</div>
                </div>
                <div className="stat-card">
                    <div className="stat-card-value">{exactMatches}</div>
                    <div className="stat-card-label">Exact Matches 🎯</div>
                </div>
                <div className="stat-card">
                    <div className="stat-card-value">{avgPoints}</div>
                    <div className="stat-card-label">Avg Points</div>
                </div>
            </div>

            {/* Prediction history */}
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '1rem' }}>
                Prediction History
            </h2>

            {predictions.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">🎯</div>
                    <div className="empty-state-text">No predictions yet</div>
                    <div className="empty-state-sub">
                        Head to fixtures and start predicting!
                    </div>
                </div>
            ) : (
                <div className="prediction-history">
                    {predictions.map((prediction) => {
                        const score = prediction.scores?.[0];
                        const isScored = !!score;

                        return (
                            <div key={prediction.id} className="prediction-history-item">
                                <div>
                                    <div className="prediction-history-match">
                                        {prediction.home_team_name} vs {prediction.away_team_name}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                        Your prediction: {prediction.predicted_home_score} - {prediction.predicted_away_score}
                                        {isScored && (
                                            <span style={{ marginLeft: '0.5rem' }}>
                                                | Actual: {score.actual_home_score} - {score.actual_away_score}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    {isScored ? (
                                        <>
                                            <div className="prediction-history-points">
                                                {score.is_exact_match && '🎯 '}
                                                {score.points} pts
                                            </div>
                                            {score.is_exact_match && (
                                                <div style={{ fontSize: '0.6875rem', color: 'var(--emerald)' }}>
                                                    Exact Match!
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            Pending ⏳
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
