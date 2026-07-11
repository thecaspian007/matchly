import { NextRequest } from 'next/server';

export const revalidate = 3600; // Cache for 1 hour

export async function GET() {
    try {
        const rssUrls = [
            'https://api.rss2json.com/v1/api.json?rss_url=https://feeds.bbci.co.uk/sport/football/rss.xml',
            'https://api.rss2json.com/v1/api.json?rss_url=https://feeds.bbci.co.uk/sport/rss.xml'
        ];

        const [footballRes, genericRes] = await Promise.all(
            rssUrls.map(url => fetch(url).then(r => r.json()))
        );

        let mergedItems = [];
        if (footballRes.items) mergedItems = [...footballRes.items];
        if (genericRes.items) {
            // Deduplicate
            const existingLinks = new Set(mergedItems.map(i => i.link));
            const newItems = genericRes.items.filter((i: any) => !existingLinks.has(i.link));
            mergedItems = [...mergedItems, ...newItems];
        }

        // Clean up and format
        const formattedNews = mergedItems.map(item => ({
            title: item.title,
            pubDate: item.pubDate,
            link: item.link,
            thumbnail: item.thumbnail || 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=600&auto=format&fit=crop', // generic sports fallback
            description: item.description,
            author: item.author || 'BBC Sport',
        })).slice(0, 16);

        return Response.json({ news: formattedNews });
    } catch (e) {
        console.error('Failed to fetch sports news:', e);
        return Response.json({ error: 'Failed to fetch news' }, { status: 500 });
    }
}
