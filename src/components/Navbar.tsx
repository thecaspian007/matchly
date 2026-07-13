'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
    const { user, logout, token } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const activeSport = searchParams.get('sport') || 'soccer';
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

    // URL constraints
    const isHome = pathname === '/';

    // Order: Streak, (Fixtures, News), Facts, Leaderboard, Avatar
    return (
        <nav className="navbar">
            <Link href="/" className="navbar-logo group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <img src="/assets/icons/matchly.png" alt="" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
                <span className="font-mono font-semibold tracking-[0.22em] text-bone-100 text-[0.95rem] transition-colors duration-300 group-hover:text-primary">MATCHLY</span>
            </Link>

            <div className="navbar-right" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginLeft: 'auto' }} ref={dropdownRef}>
                {/* Streak Counter */}
                <div className={`streak-indicator ${user.current_streak ? 'active' : ''}`} title="Prediction Streak">
                    <span className="streak-icon">🔥</span>
                    <span>{user.current_streak || 0}</span>
                </div>

                {/* Conditional Links */}
                {!isHome && (
                    <>
                        <Link href={`/news?sport=${activeSport}`} className={`nav-item ${pathname.includes('/news') ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <img src="/assets/icons/news.png" alt="News" style={{ height: '24px', width: '24px' }} />
                            <span className="link-gold font-mono text-[0.72rem] uppercase tracking-[0.22em] text-bone-200/80">News</span>
                        </Link>
                    </>
                )}

                {/* Facts (Placeholder for now) */}
                <span className="nav-item" style={{ cursor: 'pointer', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={() => alert('Facts coming soon!')}>
                    <img src="/assets/icons/facts.png" alt="Facts" style={{ height: '24px', width: '24px' }} />
                    <span className="link-gold font-mono text-[0.72rem] uppercase tracking-[0.22em] text-bone-200/80">Facts</span>
                </span>

                {/* Leaderboard */}
                <Link href="/leaderboard" className={`nav-item ${pathname === '/leaderboard' ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <img src="/assets/icons/leaderboard.png" alt="Leaderboard" style={{ height: '24px', width: '24px' }} />
                    <span className="link-gold font-mono text-[0.72rem] uppercase tracking-[0.22em] text-bone-200/80">Leaderboard</span>
                </Link>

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
        </nav >
    );
}
