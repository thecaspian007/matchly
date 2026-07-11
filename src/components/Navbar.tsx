'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
    const { user, logout, token } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleDeactivate = async () => {
        if (!confirm('Are you sure you want to deactivate your account? This will permanently delete your predictions and profile.')) return;

        try {
            const res = await fetch('/api/user/deactivate', {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                alert('Account deactivated.');
                logout();
                router.push('/');
            } else {
                alert('Failed to deactivate.');
            }
        } catch (e) {
            console.error(e);
            alert('Failed to deactivate.');
        }
    };

    if (!user) return null;

    const links = [
        { href: '/fixtures', label: '⚽ Fixtures' },
        { href: '/leaderboard', label: '🏆 Leaderboard' },
        { href: '/news', label: '📰 News' },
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

            <div className="navbar-user" ref={dropdownRef}>
                {/* Streak Counter */}
                <div className={`streak-indicator ${user.current_streak ? 'active' : ''}`} title="Prediction Streak">
                    <span className="streak-icon">🔥</span>
                    <span>{user.current_streak || 0}</span>
                </div>

                {/* Profile Trigger */}
                <button
                    className="navbar-profile-trigger"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                    <span className="navbar-username">{user.name.split(' ')[0]}</span>
                    {user.avatar_url ? (
                        <img src={user.avatar_url} alt="Avatar" className="navbar-avatar" referrerPolicy="no-referrer" />
                    ) : (
                        <div className="navbar-avatar-placeholder">👤</div>
                    )}
                </button>

                {/* Dropdown Menu */}
                <div className={`dropdown-menu ${dropdownOpen ? 'open' : ''}`}>
                    <button
                        className="dropdown-item"
                        onClick={() => { setDropdownOpen(false); router.push('/profile'); }}
                    >
                        ⚙️ Profile
                    </button>
                    <button
                        className="dropdown-item danger"
                        onClick={() => { setDropdownOpen(false); handleDeactivate(); }}
                    >
                        ⚠️ Deactivate
                    </button>
                    <button
                        className="dropdown-item"
                        onClick={() => { setDropdownOpen(false); logout(); router.push('/login'); }}
                    >
                        🚪 Logout
                    </button>
                </div>
            </div>
        </nav>
    );
}
