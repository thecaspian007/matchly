import { NextRequest } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { getAllMatches } from '@/lib/worldcup-api';

export const dynamic = 'force-dynamic';

function calculatePoints(predictedHome: number, predictedAway: number, actualHome: number, actualAway: number, sport: string, predictedWinner?: string, actualWinner?: string) {
    let points = 0;
    let isExact = false;

    if (sport === 'formula-1') {
        if (predictedWinner && actualWinner && predictedWinner.toLowerCase() === actualWinner.toLowerCase()) {
            return { points: 50, isExact: true }; // Correct Driver Winner
        }
        return { points: 0, isExact: false };
    }

    if (sport === 'soccer') {
        const editDist = Math.abs(predictedHome - actualHome) + Math.abs(predictedAway - actualAway);
        if (editDist === 0) {
            points = 10;
            isExact = true;
        } else if (Math.sign(predictedHome - predictedAway) === Math.sign(actualHome - actualAway)) {
            points = Math.max(2, 7 - editDist); // Outcome correct, penalized by distance
        }
    } else if (sport === 'cricket') {
        const editDist = Math.abs(predictedHome - actualHome) + Math.abs(predictedAway - actualAway);
        if (editDist === 0) {
            points = 20;
            isExact = true;
        } else if (editDist <= 20) {
            points = 10;
        } else if (editDist <= 50) {
            points = 5;
        } else if (Math.sign(predictedHome - predictedAway) === Math.sign(actualHome - actualAway)) {
            points = 2; // Winner correctly predicted
        }
    } else {
        points = 2; // Default for others if correct outcome
    }

    return { points, isExact };
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const period = searchParams.get('period') || 'all';
        const sport = searchParams.get('sport') || 'all';
        const supabase = getServiceSupabase();

        let dateFilter: string | null = null;
        const now = new Date();
        if (period === 'daily') {
            const startOfDay = new Date(now);
            startOfDay.setHours(0, 0, 0, 0);
            dateFilter = startOfDay.toISOString();
        } else if (period === 'weekly') {
            const startOfWeek = new Date(now);
            startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
            startOfWeek.setHours(0, 0, 0, 0);
            dateFilter = startOfWeek.toISOString();
        } else if (period === 'monthly') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            dateFilter = startOfMonth.toISOString();
        }

        let predictionsQuery = supabase
            .from('predictions')
            .select('id, user_id, match_id, created_at, predicted_home_score, predicted_away_score, sport_category, predicted_winner');

        if (dateFilter) predictionsQuery = predictionsQuery.gte('created_at', dateFilter);
        if (sport !== 'all') predictionsQuery = predictionsQuery.eq('sport_category', sport);

        let { data: predictions, error: predErr } = await predictionsQuery;

        if (predErr && predErr.code === '42703') {
            console.log('predicted_winner column missing. falling back smoothly');
            let fallbackQuery = supabase
                .from('predictions')
                .select('id, user_id, match_id, created_at, predicted_home_score, predicted_away_score, sport_category');
            if (dateFilter) fallbackQuery = fallbackQuery.gte('created_at', dateFilter);
            if (sport !== 'all') fallbackQuery = fallbackQuery.eq('sport_category', sport);
            const fallbackRes = await fallbackQuery;
            predictions = fallbackRes.data as any;
            predErr = fallbackRes.error;
        }

        if (predErr) throw predErr;

        // 2. Fetch Actual Authentic Match Results actively
        const actualScoreMap = new Map<string, { home: number, away: number, finished: boolean, sport: string, winner?: string }>();

        // Fetch Soccer
        try {
            const soccerMatches = await getAllMatches();
            soccerMatches.forEach((m: any) => {
                if (m.status === 'completed' || m.status === 'in_progress') {
                    actualScoreMap.set(m.id?.toString(), {
                        home: parseInt(m.home_team?.goals || '0'),
                        away: parseInt(m.away_team?.goals || '0'),
                        finished: m.status === 'completed',
                        sport: 'soccer'
                    });
                }
            });
        } catch (e) { console.error('Soccer Match Fetch Failed', e); }

        // Fetch Cricket (ESPN)
        try {
            const espnRes = await fetch('https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel', { next: { revalidate: 60 } });
            const espnData = await espnRes.json();
            for (const scoreGroup of espnData.scores || []) {
                for (const event of scoreGroup.events || []) {
                    const comp = event.competitions?.[0];
                    if (!comp) continue;
                    const home = comp.competitors?.find((c: any) => c.homeAway === 'home');
                    const away = comp.competitors?.find((c: any) => c.homeAway === 'away');
                    if (!home || !away) continue;

                    const isFinished = event.status?.type?.state === 'post';
                    const parseRuns = (str: string) => {
                        if (!str) return 0;
                        const m = str.match(/(?:& )?(\d+)/);
                        return m ? parseInt(m[1]) : 0;
                    };

                    actualScoreMap.set(String(event.id), {
                        home: parseRuns(home.score),
                        away: parseRuns(away.score),
                        finished: isFinished,
                        sport: 'cricket'
                    });
                }
            }
        } catch (e) { console.error('Cricket Match Fetch Failed', e); }

        // Fetch Formula 1
        try {
            const f1Res = await fetch('https://api.jolpi.ca/ergast/f1/current/results.json', { next: { revalidate: 3600 } });
            const f1Data = await f1Res.json();
            const races = f1Data.MRData?.RaceTable?.Races || [];

            for (const race of races) {
                const winnerId = race.Results?.[0]?.Driver?.driverId;
                if (winnerId) {
                    actualScoreMap.set(`f1-${race.season}-${race.round}`, {
                        home: 0,
                        away: 0,
                        winner: winnerId,
                        finished: true,
                        sport: 'formula-1'
                    });
                }
            }
        } catch (e) { console.error('F1 Match Fetch Failed', e); }

        // 3. Aggregate user scores natively via Algorithm
        const userStats = new Map<string, { totalPoints: number; exactMatches: number; totalPredictions: number }>();

        for (const p of predictions || []) {
            const existing = userStats.get(p.user_id) || { totalPoints: 0, exactMatches: 0, totalPredictions: 0 };
            existing.totalPredictions += 1;

            const actualMatch = actualScoreMap.get(p.match_id);
            if (actualMatch && actualMatch.finished) {
                // Execute Algorithm
                const { points, isExact } = calculatePoints(
                    p.predicted_home_score,
                    p.predicted_away_score,
                    actualMatch.home,
                    actualMatch.away,
                    p.sport_category || 'soccer',
                    p.predicted_winner,
                    actualMatch.winner
                );
                existing.totalPoints += points;
                if (isExact) existing.exactMatches += 1;
            } else {
                // Participation credit
                existing.totalPoints += 1;
            }
            userStats.set(p.user_id, existing);
        }

        // 4. Fetch Users & Assemble Data
        const userIds = Array.from(userStats.keys());
        if (userIds.length === 0) return Response.json({ leaderboard: [], period });

        const { data: users } = await supabase.from('users').select('id, name, email, avatar_url').in('id', userIds);
        const userMap = new Map<string, any>((users || []).map((u: any) => [u.id, u]));

        const leaderboard = Array.from(userStats.entries())
            .map(([userId, stats]) => {
                const u = userMap.get(userId);
                return {
                    user_id: userId,
                    name: u?.name || 'Unknown',
                    email: u?.email || '',
                    avatar_url: u?.avatar_url || null,
                    total_points: stats.totalPoints,
                    exact_matches: stats.exactMatches,
                    total_predictions: stats.totalPredictions,
                    matches_scored: stats.totalPredictions,
                };
            })
            .sort((a, b) => b.total_points - a.total_points)
            .map((entry, index) => ({ rank: index + 1, ...entry }));

        return Response.json({ leaderboard, period });
    } catch (err) {
        console.error('Leaderboard error:', err);
        return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
}
