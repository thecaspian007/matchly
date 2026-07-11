import { NextRequest } from 'next/server';
import { getAllMatches, getTeamMap, getStadiumMap, convertVenueDateToUTC } from '@/lib/worldcup-api';
import { FIFA_TO_ISO } from '@/lib/country-codes';

export const dynamic = 'force-dynamic';

const COMPETITION = {
    id: 'wc2026',
    name: 'FIFA World Cup 2026™',
};

export async function GET(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const sport = url.searchParams.get('sport') || 'soccer';

        if (sport !== 'soccer') {
            // MOCK DATA for other sports
            const mockMatches = [];
            const isBasketball = sport === 'basketball';
            const isCricket = sport === 'cricket';

            const teamAImage = isBasketball ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Los_Angeles_Lakers_logo.svg/220px-Los_Angeles_Lakers_logo.svg.png' :
                isCricket ? 'https://upload.wikimedia.org/wikipedia/en/thumb/8/8d/Cricket_India_Crest.svg/150px-Cricket_India_Crest.svg.png' : null;
            const teamBImage = isBasketball ? 'https://upload.wikimedia.org/wikipedia/en/thumb/8/8f/Boston_Celtics.svg/200px-Boston_Celtics.svg.png' :
                isCricket ? 'https://upload.wikimedia.org/wikipedia/en/thumb/e/e4/Cricket_Australia_logo.svg/200px-Cricket_Australia_logo.svg.png' : null;

            const sportName = sport.charAt(0).toUpperCase() + sport.slice(1);

            for (let i = 0; i < 5; i++) {
                const isFinished = i === 0;
                const date = new Date(Date.now() + (i * 24 * 60 * 60 * 1000));

                mockMatches.push({
                    id: `mock-${sport}-${i}`,
                    homeTeam: { id: `h${i}`, name: isBasketball ? 'Los Angeles Lakers' : isCricket ? 'India' : 'Team A', fifaCode: '', flagUrl: teamAImage },
                    awayTeam: { id: `a${i}`, name: isBasketball ? 'Boston Celtics' : isCricket ? 'Australia' : 'Team B', fifaCode: '', flagUrl: teamBImage },
                    homeScore: isFinished ? (isBasketball ? 112 : isCricket ? 280 : 2) : null,
                    awayScore: isFinished ? (isBasketball ? 108 : isCricket ? 275 : 1) : null,
                    group: 'Regular Season',
                    matchday: `Day ${i + 1}`,
                    date: date.toISOString(),
                    dateUTC: date.toISOString(),
                    stadiumId: 'mock',
                    stadiumName: 'Global Arena',
                    stadiumCity: 'Metropolis',
                    finished: isFinished,
                    timeElapsed: isFinished ? 'finished' : 'notstarted',
                    type: isFinished ? 'completed' : 'upcoming',
                    competition: { id: `comp-${sport}`, name: `${sportName} Global League` }
                });
            }

            return Response.json({ matches: mockMatches, competition: { id: `comp-${sport}`, name: `${sportName} Global League` } });
        }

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
