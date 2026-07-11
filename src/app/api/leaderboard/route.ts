import { NextRequest } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * GET /api/leaderboard?period=daily|weekly|monthly|all
 *
 * Builds leaderboard from predictions + scores.
 * - Evaluated predictions use the score from the scores table.
 * - Un-evaluated predictions contribute 1 point each (participation credit).
 * - Time filtering is based on prediction created_at.
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const period = searchParams.get('period') || 'all';

        const supabase = getServiceSupabase();

        // Determine date filter
        let dateFilter: string | null = null;
        const now = new Date();

        switch (period) {
            case 'daily': {
                const startOfDay = new Date(now);
                startOfDay.setHours(0, 0, 0, 0);
                dateFilter = startOfDay.toISOString();
                break;
            }
            case 'weekly': {
                const startOfWeek = new Date(now);
                startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
                startOfWeek.setHours(0, 0, 0, 0);
                dateFilter = startOfWeek.toISOString();
                break;
            }
            case 'monthly': {
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                dateFilter = startOfMonth.toISOString();
                break;
            }
            default:
                dateFilter = null;
        }

        // Fetch predictions (with optional date filter)
        let predictionsQuery = supabase
            .from('predictions')
            .select('id, user_id, match_id, created_at');

        if (dateFilter) {
            predictionsQuery = predictionsQuery.gte('created_at', dateFilter);
        }

        const { data: predictions, error: predErr } = await predictionsQuery;
        if (predErr) {
            console.error('Predictions query error:', predErr);
            return Response.json({ error: 'Failed to fetch predictions' }, { status: 500 });
        }

        // Fetch all scores (evaluated predictions)
        let scoresQuery = supabase
            .from('scores')
            .select('user_id, match_id, points, is_exact_match, evaluated_at');

        if (dateFilter) {
            scoresQuery = scoresQuery.gte('evaluated_at', dateFilter);
        }

        const { data: scores } = await scoresQuery;

        // Build a lookup: matchId -> score row per user
        const scoreMap = new Map<string, { points: number; isExact: boolean }>();
        for (const s of scores || []) {
            scoreMap.set(`${s.user_id}::${s.match_id}`, {
                points: s.points,
                isExact: s.is_exact_match,
            });
        }

        // Aggregate per user
        const userStats = new Map<string, {
            totalPoints: number;
            exactMatches: number;
            totalPredictions: number;
        }>();

        for (const p of predictions || []) {
            const existing = userStats.get(p.user_id) || {
                totalPoints: 0,
                exactMatches: 0,
                totalPredictions: 0,
            };

            existing.totalPredictions += 1;

            const scored = scoreMap.get(`${p.user_id}::${p.match_id}`);
            if (scored) {
                existing.totalPoints += scored.points;
                if (scored.isExact) existing.exactMatches += 1;
            } else {
                // Participation credit for un-evaluated predictions
                existing.totalPoints += 1;
            }

            userStats.set(p.user_id, existing);
        }

        // Fetch user details (name, email, avatar)
        const userIds = Array.from(userStats.keys());
        if (userIds.length === 0) {
            return Response.json({ leaderboard: [], period });
        }

        const { data: users } = await supabase
            .from('users')
            .select('id, name, email, avatar_url')
            .in('id', userIds);

        const userMap = new Map(
            (users || []).map((u: { id: string; name: string; email: string; avatar_url: string | null }) => [u.id, u])
        );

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
        return Response.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
