import { getAllMatches, getTeamMap, getStadiumMap, convertVenueDateToUTC } from '@/lib/worldcup-api';
import { FIFA_TO_ISO } from '@/lib/country-codes';

export const dynamic = 'force-dynamic';

const COMPETITION = {
    id: 'wc2026',
    name: 'FIFA World Cup 2026™',
};

export async function GET() {
    try {
        const [matches, teamMap, stadiumMap] = await Promise.all([
            getAllMatches(),
            getTeamMap(),
            getStadiumMap(),
        ]);

        // Enrich matches with team info, flag URLs, and proper UTC dates
        const enrichedMatches = matches.map((match) => {
            const homeTeam = teamMap.get(match.home_team_id);
            const awayTeam = teamMap.get(match.away_team_id);
            const stadium = stadiumMap.get(match.stadium_id);

            const homeFifaCode = homeTeam?.fifa_code || '';
            const awayFifaCode = awayTeam?.fifa_code || '';
            const homeIso = FIFA_TO_ISO[homeFifaCode] || '';
            const awayIso = FIFA_TO_ISO[awayFifaCode] || '';

            // Flag priority: 1) API team flag, 2) flagcdn.com via ISO code, 3) null
            const homeFlagUrl = homeTeam?.flag
                || (homeIso ? `https://flagcdn.com/w320/${homeIso}.png` : null);
            const awayFlagUrl = awayTeam?.flag
                || (awayIso ? `https://flagcdn.com/w320/${awayIso}.png` : null);

            // Convert venue local date to UTC ISO string
            const stadiumCity = stadium?.city_en || '';
            const dateUTC = convertVenueDateToUTC(match.local_date, stadiumCity);

            return {
                id: match.id,
                homeTeam: {
                    id: match.home_team_id,
                    name: homeTeam?.name_en || match.home_team_name_en || match.home_team_label || 'TBD',
                    fifaCode: homeFifaCode,
                    flagUrl: homeFlagUrl,
                },
                awayTeam: {
                    id: match.away_team_id,
                    name: awayTeam?.name_en || match.away_team_name_en || match.away_team_label || 'TBD',
                    fifaCode: awayFifaCode,
                    flagUrl: awayFlagUrl,
                },
                homeScore: match.finished === 'TRUE' ? parseInt(match.home_score) : null,
                awayScore: match.finished === 'TRUE' ? parseInt(match.away_score) : null,
                group: match.group,
                matchday: match.matchday,
                date: match.local_date,
                dateUTC: dateUTC,
                stadiumId: match.stadium_id,
                stadiumName: stadium?.name_en || '',
                stadiumCity: stadiumCity,
                finished: match.finished === 'TRUE',
                timeElapsed: match.time_elapsed,
                type: match.type,
                competition: COMPETITION,
            };
        });

        // Sort by UTC date
        enrichedMatches.sort((a, b) => {
            return new Date(a.dateUTC).getTime() - new Date(b.dateUTC).getTime();
        });

        return Response.json({ matches: enrichedMatches, competition: COMPETITION });
    } catch (err) {
        console.error('Error fetching matches:', err);
        return Response.json(
            { error: 'Failed to fetch match fixtures' },
            { status: 500 }
        );
    }
}
