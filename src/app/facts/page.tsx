'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import EmptyState from '@/components/EmptyState';

function FactsContent() {
    const searchParams = useSearchParams();
    const sport = searchParams.get('sport') || 'soccer';

    return (
        <div className="page-container">
            <EmptyState type="Facts" sport={sport} />
        </div>
    );
}

export default function FactsPage() {
    return (
        <Suspense fallback={<div style={{ textAlign: 'center', marginTop: '2rem' }}>Loading...</div>}>
            <FactsContent />
        </Suspense>
    );
}
