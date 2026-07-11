import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Maps our internal sport IDs to optimized NewsAPI search queries.
 * Each query is crafted to return the most relevant headlines.
 */
function getSportSearchQuery(sport: string): string {
    const queryMap: Record<string, string> = {
        'soccer': 'football OR soccer OR premier league OR la liga OR champions league',
        'cricket': 'cricket OR IPL OR test match OR T20 OR ICC',
        'basketball': 'basketball OR NBA OR EuroLeague OR FIBA',
        'field-hockey': 'field hockey OR hockey world cup OR FIH',
        'tennis': 'tennis OR ATP OR WTA OR grand slam OR Wimbledon',
        'volleyball': 'volleyball OR FIVB OR nations league volleyball',
        'table-tennis': 'table tennis OR ping pong OR WTT OR ITTF',
        'baseball': 'baseball OR MLB OR world series OR home run',
        'golf': 'golf OR PGA OR masters tournament OR the open championship',
        'rugby': 'rugby OR six nations OR rugby world cup OR rugby union',
    };
    return queryMap[sport] || sport;
}

/**
 * GET /api/news?sport=soccer
 *
 * Fetches news from NewsAPI.org based on the selected sport.
 * Falls back to TheSportsDB for supplementary context if needed.
 */
export async function GET(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const sport = url.searchParams.get('sport') || 'soccer';

        const apiKey = process.env.NEWSAPI_KEY;
        if (!apiKey) {
            console.error('NEWSAPI_KEY not set in environment variables');
            return Response.json({ error: 'News API key not configured' }, { status: 500 });
        }

        const query = getSportSearchQuery(sport);

        // Fetch from NewsAPI.org
        const newsApiUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&language=en&sortBy=publishedAt&pageSize=20&apiKey=${apiKey}`;

        const newsRes = await fetch(newsApiUrl, {
            headers: { 'User-Agent': 'Matchly/1.0' },
            next: { revalidate: 1800 }, // Cache for 30 minutes
        });

        const newsData = await newsRes.json();

        if (newsData.status !== 'ok') {
            console.error('NewsAPI error:', newsData);
            return Response.json({ error: 'Failed to fetch news from provider' }, { status: 502 });
        }

        // Transform articles into our standard NewsItem format
        const articles = (newsData.articles || [])
            .filter((article: any) => article.title && article.title !== '[Removed]')
            .map((article: any) => ({
                title: article.title,
                pubDate: article.publishedAt,
                link: article.url,
                thumbnail: article.urlToImage || null,
                description: article.description || '',
                author: article.author || article.source?.name || 'Sports Desk',
                source: article.source?.name || 'Unknown',
            }))
            .slice(0, 16);

        return Response.json({ news: articles, sport });
    } catch (e) {
        console.error('Failed to fetch sports news:', e);
        return Response.json({ error: 'Failed to fetch news' }, { status: 500 });
    }
}
