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
            if (sport === 'cricket') {
                try {
                    // Fetch real authentic live cricket data from ESPN's public scoreboard panel
                    const res = await fetch('https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel', { next: { revalidate: 60 } });
                    const espnData = await res.json();

                    const cricketMatches = [];
                    const uniqueLeagues = new Set<string>();

                    for (const scoreGroup of espnData.scores || []) {
                        for (const event of scoreGroup.events || []) {
                            const comp = event.competitions?.[0];
                            if (!comp) continue;

                            const home = comp.competitors?.find((c: any) => c.homeAway === 'home');
                            const away = comp.competitors?.find((c: any) => c.homeAway === 'away');
                            if (!home || !away) continue;

                            const leagueName = comp.class?.name || event.shortName || 'Cricket League';
                            uniqueLeagues.add(leagueName);

                            const eventDate = new Date(event.date);
                            const now = new Date();
                            const diffDays = (now.getTime() - eventDate.getTime()) / (1000 * 3600 * 24);

                            // Only show matches from previous 10 days, and upcoming matches
                            if (diffDays > 10) continue;

                            const status = event.status?.type?.state; // 'pre', 'in', 'post'
                            const isFinished = status === 'post';

                            // Clean scores - ESPN sometimes provides dense formatted scores "295 & 81/2" we will just grab numeric for simplicity if possible, or fall back to integer for our DB
                            // We will approximate runs using Regex from the string to fit into our integer DB, or just use 0 if parsing fails
                            const parseRuns = (str: string) => {
                                if (!str) return null;
                                const m = str.match(/(?:& )?(\d+)/);
                                return m ? parseInt(m[1]) : 0;
                            };

                            cricketMatches.push({
                                id: event.id,
                                homeTeam: { id: home.id, name: home.team.name, fifaCode: home.team.abbreviation, flagUrl: home.team.logo },
                                awayTeam: { id: away.id, name: away.team.name, fifaCode: away.team.abbreviation, flagUrl: away.team.logo },
                                homeScore: isFinished ? parseRuns(home.score) : null,
                                awayScore: isFinished ? parseRuns(away.score) : null,
                                group: leagueName,
                                matchday: event.status?.session || 'Match',
                                date: eventDate.toISOString(),
                                dateUTC: eventDate.toISOString(),
                                stadiumId: comp.venue?.id || 'espn-venue',
                                stadiumName: comp.venue?.fullName || 'International Stadium',
                                stadiumCity: comp.venue?.address?.city || '',
                                finished: isFinished,
                                timeElapsed: isFinished ? 'finished' : (status === 'in' ? 'in-progress' : 'notstarted'),
                                type: isFinished ? 'completed' : 'upcoming',
                                competition: { id: event.id, name: leagueName }
                            });
                        }
                    }

                    return Response.json({
                        matches: cricketMatches,
                        competition: { id: `espn-cricket`, name: `Global Cricket Live` },
                        leagues: Array.from(uniqueLeagues)
                    });
                } catch (err) {
                    console.error('ESPN Sync Failed:', err);
                    return Response.json({ matches: [], competition: { id: 'cricket', name: 'Cricket' }, leagues: [] });
                }
            }

            if (sport === 'formula-1') {
                try {
                    const res = await fetch('https://api.jolpi.ca/ergast/f1/current.json', { next: { revalidate: 3600 } });
                    const data = await res.json();

                    const f1Matches = [];
                    const races = data.MRData?.RaceTable?.Races || [];

                    for (const race of races) {
                        const raceDateTime = `${race.date}T${race.time || '15:00:00Z'}`;
                        const eventDate = new Date(raceDateTime);
                        const isFinished = Date.now() > eventDate.getTime() + (3 * 60 * 60 * 1000); // approx 3 hours

                        f1Matches.push({
                            id: `f1-${race.season}-${race.round}`,
                            homeTeam: { id: 'f1', name: race.raceName, fifaCode: 'F1', flagUrl: '' },
                            awayTeam: { id: 'track', name: race.Circuit.circuitName, fifaCode: race.Circuit.circuitId, flagUrl: '/assets/sports/formula-1.png' },
                            homeScore: null,
                            awayScore: null,
                            group: `Round ${race.round}`,
                            matchday: 'Race',
                            date: eventDate.toISOString(),
                            dateUTC: eventDate.toISOString(),
                            stadiumId: race.Circuit.circuitId,
                            stadiumName: race.Circuit.circuitName,
                            stadiumCity: `${race.Circuit.Location.locality}, ${race.Circuit.Location.country}`,
                            finished: isFinished,
                            timeElapsed: isFinished ? 'finished' : 'upcoming',
                            type: isFinished ? 'completed' : 'upcoming',
                            competition: { id: 'f1-2026', name: 'Formula 1 World Championship' }
                        });
                    }

                    return Response.json({
                        matches: f1Matches,
                        competition: { id: `formula-1`, name: `Formula 1 2026` },
                        leagues: []
                    });
                } catch (err) {
                    console.error('F1 Sync Failed:', err);
                    return Response.json({ matches: [], competition: { id: 'f1', name: 'Formula 1' }, leagues: [] });
                }
            }

            // MOCK DATA for other sports
            const mockMatches = [];
            const isBasketball = sport === 'basketball';

            const teamAImage = isBasketball ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Los_Angeles_Lakers_logo.svg/220px-Los_Angeles_Lakers_logo.svg.png' : null;
            const teamBImage = isBasketball ? 'https://upload.wikimedia.org/wikipedia/en/thumb/8/8f/Boston_Celtics.svg/200px-Boston_Celtics.svg.png' : null;

            const sportName = sport.charAt(0).toUpperCase() + sport.slice(1);

            for (let i = 0; i < 5; i++) {
                const isFinished = i === 0;
                const date = new Date(Date.now() + (i * 24 * 60 * 60 * 1000));

                mockMatches.push({
                    id: `mock-${sport}-${i}`,
                    homeTeam: { id: `h${i}`, name: isBasketball ? 'Los Angeles Lakers' : 'Team A', fifaCode: '', flagUrl: teamAImage },
                    awayTeam: { id: `a${i}`, name: isBasketball ? 'Boston Celtics' : 'Team B', fifaCode: '', flagUrl: teamBImage },
                    homeScore: isFinished ? 112 : null,
                    awayScore: isFinished ? 108 : null,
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
