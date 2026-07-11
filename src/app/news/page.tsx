'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';

interface NewsItem {
    title: string;
    pubDate: string;
    link: string;
    thumbnail: string;
    description: string;
    author: string;
}

export default function NewsPage() {
    const { user, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const sport = searchParams.get('sport') || 'soccer';
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (user) {
            fetch(`/api/news?sport=${sport}`)
                .then(r => r.json())
                .then(data => {
                    if (data.news) setNews(data.news);
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        }
    }, [user, authLoading, router, sport]);

    const formatRelativeTime = (dateStr: string) => {
        const publishedDate = new Date(dateStr.replace(' ', 'T'));
        const now = new Date();
        const diffMs = now.getTime() - publishedDate.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

        if (diffHours < 24) return 'Today';
        return `${Math.floor(diffHours / 24)}d ago`;
    };

    if (authLoading || loading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    return (
        <div className="page-container" style={{ maxWidth: '1200px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', background: '#2D3035', padding: '0.25rem', borderRadius: '4px', fontSize: '0.8125rem', fontWeight: 600 }}>
                    <button style={{ background: 'transparent', padding: '0.4rem 0.75rem', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '1rem' }}>🔍</span> POPULAR
                    </button>
                    <button style={{ background: 'transparent', padding: '0.4rem 0.75rem', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                        RECENT
                    </button>
                </div>
            </div>

            <div className="news-grid">
                {news.map((item, index) => {
                    // Random deterministic numbers for interactions to mimic screenshot
                    const upvotes = Math.floor(Math.abs(Math.sin(index + 1) * 300)) + 10;
                    const comments = Math.floor(Math.abs(Math.cos(index + 1) * 50)) + 1;
                    const readTime = Math.floor(Math.abs(Math.sin(index + 2) * 10)) + 3;

                    return (
                        <div
                            key={index}
                            className="news-item-card"
                            onClick={() => window.open(item.link, '_blank')}
                        >
                            <div className="news-card-content">
                                <div className="news-card-header">
                                    <div className="news-author-avatar">BBC</div>
                                    <span className="news-author-name">{item.author}</span>
                                </div>
                                <h3 className="news-card-title">{item.title}</h3>
                                <div className="news-card-meta">
                                    {formatRelativeTime(item.pubDate)} • {readTime} min read
                                </div>
                            </div>

                            {item.thumbnail && (
                                <div className="news-card-image-wrapper">
                                    <img src={item.thumbnail} alt={item.title} loading="lazy" />
                                </div>
                            )}

                            <div className="news-card-footer">
                                <button className="news-footer-btn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M12 4l-8 8h6v8h4v-8h6z" />
                                    </svg>
                                    UPVOTE <span style={{ marginLeft: '4px', fontWeight: '400' }}>{upvotes}</span>
                                </button>
                                <button className="news-footer-btn">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
                                    </svg>
                                    COMMENTS <span style={{ marginLeft: '4px', fontWeight: '400' }}>{comments}</span>
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
