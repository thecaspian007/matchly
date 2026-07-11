'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const pathname = usePathname();

    if (!user) return null;

    const links = [
        { href: '/fixtures', label: '⚽ Fixtures' },
        { href: '/leaderboard', label: '🏆 Leaderboard' },
        { href: '/profile', label: '👤 Profile' },
    ];

    return (
        <nav className="navbar">
            <Link href="/fixtures" className="navbar-logo">
                <span>⚽</span> WC Predictor
            </Link>

            <div className="navbar-links">
                {links.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        className={pathname === link.href ? 'active' : ''}
                    >
                        {link.label}
                    </Link>
                ))}
            </div>

            <div className="navbar-user">
                <span className="navbar-user-name">
                    Hey, {user.name.split(' ')[0]}! 👋
                </span>
                <button className="btn-logout" onClick={logout}>
                    Logout
                </button>
            </div>
        </nav>
    );
}
