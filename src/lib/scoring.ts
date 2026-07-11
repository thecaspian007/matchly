/**
 * Scoring engine for FIFA World Cup Prediction Game
 *
 * Scoring rules:
 * - Exact match (both scores correct) → 10 points
 * - Otherwise, Manhattan distance: |pred_home - actual_home| + |pred_away - actual_away|
 * - Points = max(0, 8 - distance)
 *   e.g., off by 1 total = 7pts, off by 2 = 6pts, ... off by 8+ = 0pts
 */

export interface PredictionScore {
    points: number;
    isExactMatch: boolean;
    distance: number;
}

export function calculateScore(
    predictedHome: number,
    predictedAway: number,
    actualHome: number,
    actualAway: number
): PredictionScore {
    // Exact match check
    if (predictedHome === actualHome && predictedAway === actualAway) {
        return { points: 10, isExactMatch: true, distance: 0 };
    }

    // Manhattan distance
    const distance =
        Math.abs(predictedHome - actualHome) + Math.abs(predictedAway - actualAway);

    // Points based on proximity (nearest predictions get more points)
    const points = Math.max(0, 8 - distance);

    return { points, isExactMatch: false, distance };
}

/**
 * Check if the prediction window is open for a match.
 * Window opens 10 hours before match and closes at kickoff.
 */
export function isPredictionWindowOpen(matchDateStr: string): {
    isOpen: boolean;
    reason: string;
} {
    const matchDate = parseMatchDate(matchDateStr);
    const now = new Date();

    // Window opens 10 hours before match
    const windowOpen = new Date(matchDate.getTime() - 10 * 60 * 60 * 1000);

    if (now < windowOpen) {
        const hoursUntilOpen = Math.ceil(
            (windowOpen.getTime() - now.getTime()) / (1000 * 60 * 60)
        );
        return {
            isOpen: false,
            reason: `Prediction window opens in ${hoursUntilOpen} hour${hoursUntilOpen > 1 ? 's' : ''}`,
        };
    }

    if (now >= matchDate) {
        return { isOpen: false, reason: 'Match has already started' };
    }

    return { isOpen: true, reason: 'Prediction window is open' };
}

/**
 * Parse match date from WorldCup26.ir format: "MM/DD/YYYY HH:mm"
 * Dates are in local time (UTC assumed from API)
 */
export function parseMatchDate(dateStr: string): Date {
    // Format: "06/11/2026 13:00"
    const [datePart, timePart] = dateStr.split(' ');
    const [month, day, year] = datePart.split('/').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);
    return new Date(Date.UTC(year, month - 1, day, hours, minutes));
}
