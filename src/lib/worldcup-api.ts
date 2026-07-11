/**
 * WorldCup26.ir API client with in-memory caching
 */

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCached<T>(key: string): T | null {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) {
        cache.delete(key);
        return null;
    }
    return entry.data as T;
}

function setCache<T>(key: string, data: T): void {
    cache.set(key, { data, timestamp: Date.now() });
}

const API_BASE = 'https://worldcup26.ir';

async function fetchAPI<T>(endpoint: string): Promise<T> {
    const cacheKey = endpoint;
    const cached = getCached<T>(cacheKey);
    if (cached) return cached;

    const token = process.env.WORLDCUP_API_TOKEN;
    if (!token) {
        throw new Error('WORLDCUP_API_TOKEN environment variable is not set');
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        next: { revalidate: 300 },
    });

    if (!response.ok) {
        throw new Error(`WorldCup API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    setCache(cacheKey, data);
    return data;
}

// ----- Types -----

export interface WCTeam {
    _id: string;
    id: string;
    name_en: string;
    name_fa: string;
    fifa_code: string;
    groups: string;
    flag: string;
}

export interface WCMatch {
    _id: string;
    id: string;
    home_team_id: string;
    away_team_id: string;
    home_score: string;
    away_score: string;
    home_scorers: string;
    away_scorers: string;
    group: string;
    matchday: string;
    local_date: string;
    persian_date: string;
    stadium_id: string;
    finished: string;
    time_elapsed: string;
    type: string;
    home_team_name_en?: string;
    home_team_name_fa?: string;
    away_team_name_en?: string;
    away_team_name_fa?: string;
    home_team_label?: string;
    away_team_label?: string;
}

export interface WCStadium {
    _id: string;
    id: string;
    name_en: string;
    name_fa: string;
    fifa_name: string;
    city_en: string;
    country_en: string;
    capacity: number;
}

export interface WCGroup {
    group: string;
    teams: {
        team_id: string;
        pts: string;
        gf: string;
        ga: string;
    }[];
}

// ----- API Methods -----

export async function getAllMatches(): Promise<WCMatch[]> {
    // API may return { games: [...] } or just [...]
    const data = await fetchAPI<Record<string, unknown>>('/get/games');
    if (Array.isArray(data)) return data;
    if (data.games && Array.isArray(data.games)) return data.games as WCMatch[];
    return [];
}

export async function getMatchById(matchId: string): Promise<WCMatch | null> {
    try {
        const data = await fetchAPI<Record<string, unknown>>(`/get/game/${matchId}`);
        if (data.game) return data.game as WCMatch;
        return data as unknown as WCMatch;
    } catch {
        return null;
    }
}

export async function getAllTeams(): Promise<WCTeam[]> {
    // API may return [...] or { teams: [...] } or other wrapper
    const data = await fetchAPI<unknown>('/get/teams');
    if (Array.isArray(data)) return data;
    if (typeof data === 'object' && data !== null) {
        // Try common wrapper keys
        const obj = data as Record<string, unknown>;
        if (obj.teams && Array.isArray(obj.teams)) return obj.teams as WCTeam[];
        if (obj.data && Array.isArray(obj.data)) return obj.data as WCTeam[];
        // If it's an object with numeric keys or team-like properties, try values
        const values = Object.values(obj);
        if (values.length > 0 && Array.isArray(values[0])) return values[0] as WCTeam[];
    }
    return [];
}

export async function getAllGroups(): Promise<WCGroup[]> {
    const data = await fetchAPI<unknown>('/get/groups');
    if (Array.isArray(data)) return data;
    if (typeof data === 'object' && data !== null) {
        const obj = data as Record<string, unknown>;
        if (obj.groups && Array.isArray(obj.groups)) return obj.groups as WCGroup[];
    }
    return [];
}

export async function getAllStadiums(): Promise<WCStadium[]> {
    const data = await fetchAPI<unknown>('/get/stadiums');
    if (Array.isArray(data)) return data;
    if (typeof data === 'object' && data !== null) {
        const obj = data as Record<string, unknown>;
        if (obj.stadiums && Array.isArray(obj.stadiums)) return obj.stadiums as WCStadium[];
    }
    return [];
}

/**
 * Build a lookup map: team_id -> WCTeam
 */
export async function getTeamMap(): Promise<Map<string, WCTeam>> {
    const teams = await getAllTeams();
    const map = new Map<string, WCTeam>();
    for (const team of teams) {
        map.set(team.id, team);
    }
    return map;
}

/**
 * Build a lookup map: stadium_id -> WCStadium
 */
export async function getStadiumMap(): Promise<Map<string, WCStadium>> {
    const stadiums = await getAllStadiums();
    const map = new Map<string, WCStadium>();
    for (const stadium of stadiums) {
        map.set(stadium.id, stadium);
    }
    return map;
}

/**
 * Get UTC offset (in hours) for a venue city during summer (June-July 2026).
 * All WC 2026 venues are in US, Canada, or Mexico during daylight saving time.
 */
export function getVenueUtcOffset(cityOrStadium: string): number {
    const lower = cityOrStadium.toLowerCase();

    // Pacific Time (PDT = UTC-7): LA, SF, Seattle, Vancouver
    if (
        lower.includes('los angeles') || lower.includes('inglewood') ||
        lower.includes('pasadena') || lower.includes('santa clara') ||
        lower.includes('san francisco') || lower.includes('seattle') ||
        lower.includes('vancouver')
    ) {
        return -7;
    }

    // Central Time (CDT = UTC-5): Dallas, Houston, Mexico cities, Kansas City
    if (
        lower.includes('dallas') || lower.includes('arlington') ||
        lower.includes('houston') || lower.includes('mexico') ||
        lower.includes('monterrey') || lower.includes('guadalajara') ||
        lower.includes('kansas')
    ) {
        return -5;
    }

    // Mountain Time (MDT = UTC-6)
    if (lower.includes('denver') || lower.includes('mountain')) {
        return -6;
    }

    // Default: Eastern Time (EDT = UTC-4): NYC, NJ, Philadelphia, Boston, Miami, Atlanta, Toronto
    return -4;
}

/**
 * Convert a venue local date string + stadium city to a proper UTC ISO string.
 * Input format: "MM/DD/YYYY HH:mm" (venue local time)
 * Returns: ISO 8601 UTC string
 */
export function convertVenueDateToUTC(localDateStr: string, stadiumCity: string): string {
    const [datePart, timePart] = localDateStr.split(' ');
    const [month, day, year] = datePart.split('/').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);

    const utcOffset = getVenueUtcOffset(stadiumCity);

    // Venue local time → UTC: subtract the offset (offset is negative, so we add)
    const utcDate = new Date(Date.UTC(year, month - 1, day, hours - utcOffset, minutes));

    return utcDate.toISOString();
}
