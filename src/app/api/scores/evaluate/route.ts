import { NextRequest } from 'next/server';
import { getAuthUser, unauthorizedResponse } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { calculateScore } from '@/lib/scoring';
import { getMatchById } from '@/lib/worldcup-api';

/**
 * POST /api/scores/evaluate
 * Evaluates all predictions for a completed match.
 * This can be called manually or via a cron job.
 * Body: { matchId: string }
 */
export async function POST(request: NextRequest) {
    const user = await getAuthUser(request);
    if (!user) return unauthorizedResponse();

    try {
        const body = await request.json();
        const { matchId } = body;

        if (!matchId) {
            return Response.json({ error: 'matchId is required' }, { status: 400 });
        }

        // Fetch match from API
        const match = await getMatchById(String(matchId));
        if (!match) {
            return Response.json({ error: 'Match not found' }, { status: 404 });
        }

        if (match.finished !== 'TRUE') {
            return Response.json(
                { error: 'Match has not finished yet' },
                { status: 400 }
            );
        }

        const actualHome = parseInt(match.home_score);
        const actualAway = parseInt(match.away_score);

        if (isNaN(actualHome) || isNaN(actualAway)) {
            return Response.json(
                { error: 'Match scores are not available yet' },
                { status: 400 }
            );
        }

        const supabase = getServiceSupabase();

        // Get all predictions for this match that haven't been scored yet
        const { data: predictions, error: fetchError } = await supabase
            .from('predictions')
            .select('id, user_id, predicted_home_score, predicted_away_score')
            .eq('match_id', String(matchId));

        if (fetchError) {
            console.error('Error fetching predictions:', fetchError);
            return Response.json({ error: 'Failed to fetch predictions' }, { status: 500 });
        }

        if (!predictions || predictions.length === 0) {
            return Response.json({ message: 'No predictions to evaluate', evaluated: 0 });
        }

        // Check which predictions are already scored
        const { data: existingScores } = await supabase
            .from('scores')
            .select('prediction_id')
            .eq('match_id', String(matchId));

        const scoredPredictionIds = new Set(
            (existingScores || []).map((s: { prediction_id: string }) => s.prediction_id)
        );

        // Calculate scores for unscored predictions
        const newScores = [];
        for (const prediction of predictions) {
            if (scoredPredictionIds.has(prediction.id)) continue;

            const result = calculateScore(
                prediction.predicted_home_score,
                prediction.predicted_away_score,
                actualHome,
                actualAway
            );

            newScores.push({
                user_id: prediction.user_id,
                match_id: String(matchId),
                prediction_id: prediction.id,
                points: result.points,
                is_exact_match: result.isExactMatch,
                distance: result.distance,
                actual_home_score: actualHome,
                actual_away_score: actualAway,
            });
        }

        if (newScores.length > 0) {
            const { error: insertError } = await supabase
                .from('scores')
                .insert(newScores);

            if (insertError) {
                console.error('Error inserting scores:', insertError);
                return Response.json({ error: 'Failed to save scores' }, { status: 500 });
            }
        }

        return Response.json({
            message: `Evaluated ${newScores.length} predictions`,
            evaluated: newScores.length,
            matchScore: `${actualHome} - ${actualAway}`,
        });
    } catch (err) {
        console.error('Evaluation error:', err);
        return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
}
