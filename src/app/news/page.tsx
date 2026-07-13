'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';

interface NewsItem {
    title: string;
    pubDate: string;
    link: string;
    thumbnail: string | null;
    description: string;
    author: string;
    source: string;
}

export default function NewsPage() {
    const { user, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const sport = searchParams.get('sport') || 'soccer';
    const sportDisplay = sport.charAt(0).toUpperCase() + sport.slice(1).replace('-', ' ');
    const error = searchParams.get('error') || '';
    const sportIcon = sport === 'soccer' ? '⚽' : sport === 'cricket' ? '🏏' : sport === 'basketball' ? '🏀' : '🏆';
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [errState, setError] = useState(error);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }
        if (user) {
            setLoading(true);
            setError('');
            fetch(`/api/news?sport=${sport}`)
                .then(r => r.json())
                .then(data => {
                    if (data.error) {
                        setError(data.error);
                    } else if (data.news) {
                        setNews(data.news);
                    }
                    setLoading(false);
                })
                .catch(() => {
                    setError('Failed to load news');
                    setLoading(false);
                });
        }
    }, [user, authLoading, router, sport]);

    const formatRelativeTime = (dateStr: string) => {
        const publishedDate = new Date(dateStr);
        const now = new Date();
        const diffMs = now.getTime() - publishedDate.getTime();
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return publishedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    };

    if (authLoading || loading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="loading-spinner" />
            </div>
        );
    }

    return (
        <div className="page-container" style={{ maxWidth: '100%' }}>
            {/* Header */}
            <div className="page-header">
                <h1 style={{ background: 'var(--gradient-gold)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', width: 'fit-content' }}>{sportIcon} {sportDisplay} News</h1>
                <p>Latest headlines and stories from around the world</p>
            </div>

            {errState && <div className="alert alert-error">{errState}</div>}

            {news.length === 0 && !errState ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📰</div>
                    <div className="empty-state-text">No news found</div>
                    <div className="empty-state-sub">
                        Try selecting a different sport from the home page
                    </div>
                </div>
            ) : (
                <div className="dev-news-grid">
                    {news.map((item, index) => {
                        const readTime = Math.floor(Math.abs(Math.sin(index + 2) * 10)) + 3;
                        const upvotes = Math.floor(Math.abs(Math.sin(index + 1) * 300)) + 10;
                        const comments = Math.floor(Math.abs(Math.cos(index + 1) * 50)) + 1;
                        const authorInitial = item.author ? item.author.charAt(0).toUpperCase() : 'B';

                        return (
                            <article
                                key={index}
                                className="dev-news-card"
                                onClick={() => window.open(item.link, '_blank')}
                                style={{ position: 'relative' }}
                            >
                                <div style={{ position: 'absolute', top: '10px', right: '10px', background: 'var(--gradient-gold)', color: 'black', padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 600, zIndex: 10, boxShadow: 'var(--shadow-gold)' }}>
                                    {sportDisplay}
                                </div>
                                <div className="dev-card-inner">
                                    <div className="dev-card-header">
                                        <div className="dev-source-badge">
                                            {item.source.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="dev-author-badge">
                                            {authorInitial}
                                        </div>
                                    </div>

                                    <div className="dev-card-title-container">
                                        <h3 className="dev-card-title">
                                            <span>{item.title}</span>
                                        </h3>
                                    </div>

                                    <div className="dev-card-meta">
                                        {formatRelativeTime(item.pubDate)} - {readTime} Read time
                                    </div>

                                    {item.thumbnail && (
                                        <div className="dev-card-image">
                                            <img src={item.thumbnail} alt="" loading="lazy" onError={e => (e.currentTarget.style.display = 'none')} />
                                        </div>
                                    )}
                                </div>
                                <div className="dev-card-footer">
                                    <div className="dev-footer-action">
                                        <span className="dev-icon">⬆</span> {upvotes}
                                    </div>
                                    <div className="dev-footer-action">
                                        <span className="dev-icon">💬</span> {comments}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
