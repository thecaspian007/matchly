import { NextRequest } from 'next/server';
import { getAuthUser, unauthorizedResponse } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { getMatchById, getTeamMap } from '@/lib/worldcup-api';

export const dynamic = 'force-dynamic';

/**
 * GET /api/predictions — Get current user's predictions
 */
export async function GET(request: NextRequest) {
    const user = await getAuthUser(request);
    if (!user) return unauthorizedResponse();

    const supabase = getServiceSupabase();

    const { data: predictions, error } = await supabase
        .from('predictions')
        .select(`
      id, match_id, predicted_home_score, predicted_away_score,
      home_team_name, away_team_name, match_date, created_at,
      scores (points, is_exact_match, distance, actual_home_score, actual_away_score)
    `)
        .eq('user_id', user.userId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching predictions:', error);
        return Response.json({ error: 'Failed to fetch predictions' }, { status: 500 });
    }

    return Response.json({ predictions });
}

/**
 * POST /api/predictions — Submit a prediction
 */
export async function POST(request: NextRequest) {
    const user = await getAuthUser(request);
    if (!user) return unauthorizedResponse();

    try {
        const body = await request.json();
        const { matchId, predictedHomeScore, predictedAwayScore, competitionId, competitionName, sportCategory } = body;

        // Validate input
        if (matchId === undefined || predictedHomeScore === undefined || predictedAwayScore === undefined) {
            return Response.json(
                { error: 'matchId, predictedHomeScore, and predictedAwayScore are required' },
                { status: 400 }
            );
        }

        if (
            typeof predictedHomeScore !== 'number' ||
            typeof predictedAwayScore !== 'number' ||
            predictedHomeScore < 0 ||
            predictedAwayScore < 0 ||
            predictedHomeScore > 20 ||
            predictedAwayScore > 20
        ) {
            return Response.json(
                { error: 'Scores must be numbers between 0 and 20' },
                { status: 400 }
            );
        }

        const isMock = String(matchId).startsWith('mock-');
        let match: any = null;
        let finalHomeName = 'TBD';
        let finalAwayName = 'TBD';
        let finalMatchDate = new Date().toISOString();

        if (isMock) {
            match = { finished: 'FALSE' };
            finalHomeName = 'Mock Home Team';
            finalAwayName = 'Mock Away Team';
        } else {
            // Fetch match from WorldCup API
            match = await getMatchById(String(matchId));
            if (!match) {
                return Response.json({ error: 'Match not found' }, { status: 404 });
            }
            if (match.finished === 'TRUE') {
                return Response.json({ error: 'Cannot predict a match that has already finished' }, { status: 400 });
            }
            const teamMap = await getTeamMap();
            const homeE = teamMap.get(match.home_team_id);
            const awayE = teamMap.get(match.away_team_id);
            finalHomeName = homeE?.name_en || match.home_team_name_en || 'TBD';
            finalAwayName = awayE?.name_en || match.away_team_name_en || 'TBD';
            finalMatchDate = match.local_date;
        }

        const supabase = getServiceSupabase();

        // Check for existing prediction
        const { data: existing } = await supabase
            .from('predictions')
            .select('id')
            .eq('user_id', user.userId)
            .eq('match_id', String(matchId))
            .single();

        if (existing) {
            return Response.json(
                { error: 'You have already submitted a prediction for this match' },
                { status: 409 }
            );
        }

        // Save prediction — try with sport_category, fall back without if column missing
        const basePayload = {
            user_id: user.userId,
            match_id: String(matchId),
            predicted_home_score: predictedHomeScore,
            predicted_away_score: predictedAwayScore,
            predicted_winner: body.predictedWinner || null,
            home_team_name: finalHomeName,
            away_team_name: finalAwayName,
            match_date: finalMatchDate,
            competition_id: competitionId || 'wc2026',
            competition_name: competitionName || 'FIFA World Cup 2026™',
        };

        let result = await supabase
            .from('predictions')
            .insert({ ...basePayload, sport_category: sportCategory || 'soccer' })
            .select()
            .single();

        // If sport_category or predicted_winner column doesn't exist yet, retry without it
        if (result.error && (result.error.code === 'PGRST204' || result.error.code === '42703')) {
            console.log('Fall back prediction insert due to missing columns:', result.error.message);
            delete (basePayload as any).predicted_winner;
            result = await supabase
                .from('predictions')
                .insert(basePayload)
                .select()
                .single();
        }

        const { data: prediction, error } = result;

        if (error) {
            console.error('Error saving prediction:', error);
            return Response.json(
                { error: 'Failed to save prediction' },
                { status: 500 }
            );
        }

        // Evaluate and update streak
        const { data: userData } = await supabase
            .from('users')
            .select('current_streak, last_prediction_date')
            .eq('id', user.userId)
            .single();

        if (userData) {
            const today = new Date();
            today.setUTCHours(0, 0, 0, 0);

            const prevDate = userData.last_prediction_date ? new Date(userData.last_prediction_date) : null;
            if (prevDate) prevDate.setUTCHours(0, 0, 0, 0);

            let newStreak = userData.current_streak || 0;
            let currentDayPredicted = false;

            if (!prevDate) {
                newStreak = 1;
            } else {
                const diffTime = today.getTime() - prevDate.getTime();
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays === 1) {
                    newStreak += 1;
                } else if (diffDays > 1) {
                    newStreak = 1; // Reset streak if missed a day
                } else if (diffDays === 0) {
                    currentDayPredicted = true; // Still active for today
                }
            }

            // Only update date if it's the first prediction of the day
            if (!currentDayPredicted) {
                await supabase.from('users').update({
                    current_streak: newStreak,
                    last_prediction_date: new Date().toISOString()
                }).eq('id', user.userId);
            }
        }

        return Response.json({
            prediction,
            message: 'Prediction submitted successfully!',
        });
    } catch (err) {
        console.error('Prediction error:', err);
        return Response.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
