import { NextRequest } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * GET /api/leaderboard?period=daily|weekly|monthly|all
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

        // Build query based on period
        if (dateFilter) {
            // Filtered leaderboard: aggregate scores after dateFilter
            const { data, error } = await supabase
                .rpc('get_leaderboard_filtered', { date_from: dateFilter });

            if (error) {
                // Fallback: if RPC doesn't exist, use regular query
                console.error('RPC error, using fallback:', error);
                return await getFallbackLeaderboard(supabase, dateFilter);
            }

            return Response.json({ leaderboard: data || [], period });
        } else {
            // All-time leaderboard from the view
            const { data, error } = await supabase
                .from('leaderboard_view')
                .select('*')
                .order('total_points', { ascending: false })
                .limit(100);

            if (error) {
                console.error('Leaderboard error:', error);
                return Response.json(
                    { error: 'Failed to fetch leaderboard' },
                    { status: 500 }
                );
            }

            // Add rank
            const leaderboard = (data || []).map((entry: Record<string, unknown>, index: number) => ({
                rank: index + 1,
                ...entry,
            }));

            return Response.json({ leaderboard, period });
        }
    } catch (err) {
        console.error('Leaderboard error:', err);
        return Response.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

async function getFallbackLeaderboard(
    supabase: ReturnType<typeof getServiceSupabase>,
    dateFilter: string
) {
    // Get scores after date filter and aggregate
    const { data: scores, error } = await supabase
        .from('scores')
        .select('user_id, points, is_exact_match')
        .gte('evaluated_at', dateFilter);

    if (error) {
        return Response.json({ error: 'Failed to fetch leaderboard' }, { status: 500 });
    }

    // Aggregate by user
    const userScores = new Map<string, { points: number; exactMatches: number; count: number }>();
    for (const score of scores || []) {
        const existing = userScores.get(score.user_id) || { points: 0, exactMatches: 0, count: 0 };
        existing.points += score.points;
        existing.exactMatches += score.is_exact_match ? 1 : 0;
        existing.count += 1;
        userScores.set(score.user_id, existing);
    }

    // Get user names
    const userIds = Array.from(userScores.keys());
    if (userIds.length === 0) {
        return Response.json({ leaderboard: [], period: 'filtered' });
    }

    const { data: users } = await supabase
        .from('users')
        .select('id, name, email')
        .in('id', userIds);

    const userMap = new Map((users || []).map((u: { id: string; name: string; email: string }) => [u.id, u]));

    const leaderboard = Array.from(userScores.entries())
        .map(([userId, stats]) => {
            const user = userMap.get(userId);
            return {
                user_id: userId,
                name: user?.name || 'Unknown',
                email: user?.email || '',
                total_points: stats.points,
                exact_matches: stats.exactMatches,
                matches_scored: stats.count,
            };
        })
        .sort((a, b) => b.total_points - a.total_points)
        .map((entry, index) => ({ rank: index + 1, ...entry }));

    return Response.json({ leaderboard, period: 'filtered' });
}
