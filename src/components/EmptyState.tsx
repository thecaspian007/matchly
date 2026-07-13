'use client';

import React from 'react';
import Link from 'next/link';

interface EmptyStateProps {
    type: string;
    sport?: string | null;
    customMessage?: string;
}

export default function EmptyState({ type, sport, customMessage }: EmptyStateProps) {
    const formattedSport = sport ? sport.charAt(0).toUpperCase() + sport.slice(1) : 'Sport';
    const defaultMessage = `${type} related to this ${formattedSport} is not available, we will update it soon`;
    const message = customMessage || defaultMessage;

    return (
        <div className="empty-state-container">
            <div className="empty-state-card group">
                <div className="empty-state-image-wrapper">
                    <img
                        src="/assets/images/coming-soon-sports.png"
                        alt="Coming Soon"
                        className="empty-state-image"
                    />
                    <div className="empty-state-overlay"></div>
                </div>
                <div className="empty-state-content">
                    <h2 className="empty-state-title">Hang Tight! 🚀</h2>
                    <p className="empty-state-message font-mono tracking-[0.2em] uppercase">
                        {message}
                    </p>
                    <div className="empty-state-actions" style={{ marginTop: '2rem' }}>
                        <Link href="/" className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1rem' }}>
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
