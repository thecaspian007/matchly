import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
    title: 'FIFA World Cup 2026 Predictor — Predict, Compete, Win!',
    description:
        'Predict FIFA World Cup 2026 match scores, earn points for accuracy, and climb the leaderboard. Compete with friends in the ultimate prediction game!',
    keywords: ['FIFA', 'World Cup', '2026', 'prediction', 'game', 'football', 'soccer', 'leaderboard'],
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>
                <AuthProvider>
                    <Navbar />
                    {children}
                </AuthProvider>
            </body>
        </html>
    );
}
