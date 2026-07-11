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
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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
        <div className="page-container" style={{ maxWidth: '900px' }}>
            {/* Header */}
            <div className="page-header">
                <h1>📰 {sportDisplay} News</h1>
                <p>Latest headlines and stories from around the world</p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {news.length === 0 && !error ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📰</div>
                    <div className="empty-state-text">No news found</div>
                    <div className="empty-state-sub">
                        Try selecting a different sport from the home page
                    </div>
                </div>
            ) : (
                <div className="news-feed">
                    {news.map((item, index) => {
                        const readTime = Math.floor(Math.abs(Math.sin(index + 2) * 10)) + 3;

                        return (
                            <article
                                key={index}
                                className="news-feed-item"
                                onClick={() => window.open(item.link, '_blank')}
                                style={{
                                    display: 'flex',
                                    gap: '1.25rem',
                                    padding: '1.25rem 0',
                                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                                    cursor: 'pointer',
                                    transition: 'background 0.2s',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                            >
                                {/* Text Content */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    {/* Source badge */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        marginBottom: '0.5rem',
                                    }}>
                                        <span style={{
                                            background: 'rgba(250, 204, 21, 0.15)',
                                            color: '#FACC15',
                                            padding: '0.15rem 0.5rem',
                                            borderRadius: '4px',
                                            fontSize: '0.7rem',
                                            fontWeight: 700,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.5px',
                                        }}>
                                            {item.source}
                                        </span>
                                        <span style={{
                                            color: 'var(--text-muted)',
                                            fontSize: '0.75rem',
                                        }}>
                                            {formatRelativeTime(item.pubDate)}
                                        </span>
                                    </div>

                                    {/* Title */}
                                    <h3 style={{
                                        fontSize: '1.05rem',
                                        fontWeight: 600,
                                        color: '#E8E9EB',
                                        lineHeight: 1.4,
                                        margin: '0 0 0.4rem 0',
                                        overflow: 'hidden',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                    }}>
                                        {item.title}
                                    </h3>

                                    {/* Description */}
                                    {item.description && (
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: 'var(--text-secondary)',
                                            lineHeight: 1.5,
                                            margin: '0 0 0.5rem 0',
                                            overflow: 'hidden',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical',
                                        }}>
                                            {item.description}
                                        </p>
                                    )}

                                    {/* Meta */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        fontSize: '0.75rem',
                                        color: 'var(--text-muted)',
                                    }}>
                                        <span>✍️ {item.author}</span>
                                        <span>📖 {readTime} min read</span>
                                    </div>
                                </div>

                                {/* Thumbnail */}
                                {item.thumbnail && (
                                    <div style={{
                                        width: '160px',
                                        minWidth: '160px',
                                        height: '110px',
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                        flexShrink: 0,
                                    }}>
                                        <img
                                            src={item.thumbnail}
                                            alt=""
                                            loading="lazy"
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                            }}
                                            onError={e => (e.currentTarget.style.display = 'none')}
                                        />
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
