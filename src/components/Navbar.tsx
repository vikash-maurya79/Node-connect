import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Avatar } from './Avatar';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllRead } = useSocket();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
      isActive
        ? 'text-white border-[#68a4f1]'
        : 'text-slate-200 border-transparent hover:text-white hover:border-[#68a4f1]/60'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#061e47] border-b border-[#1f4591]/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + logo (single-line, no subtitle) */}
        <Link to="/" className="shrink-0 focus-visible:outline-2 focus-visible:outline-[#68a4f1] rounded">
          <BrandLogo variant="light" size="md" />
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/interviews" className={navLinkClass}>
            Interviews
          </NavLink>
          <NavLink to="/community" className={navLinkClass}>
            Community
          </NavLink>
          {user && (
            <NavLink to="/profile" className={navLinkClass}>
              My Profile
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Primary action / user controls */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  aria-label="Toggle notifications"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-[#1f4591]/60 hover:text-white transition-colors"
                >
                  <Bell className="h-4.5 w-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#68a4f1] px-1 text-[10px] font-bold text-[#061e47] tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white border border-slate-200 shadow-xl text-[#061e47] overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                      <span className="text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-medium text-[#2b6ad0] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markAsRead(n.id);
                              setNotifOpen(false);
                              navigate(n.link || '/dashboard');
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !n.isRead ? 'bg-[#68a4f1]/10' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#061e47]">{n.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/profile"
                className="hidden sm:flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 hover:bg-[#1f4591]/50 transition-colors whitespace-nowrap shrink-0"
              >
                <Avatar src={user.avatarUrl} name={user.name} size="xs" />
                <span className="text-left leading-tight">
                  <span className="block text-xs font-semibold text-white max-w-[110px] truncate">
                    {user.name}
                  </span>
                  <span className="block text-[11px] text-[#68a4f1] capitalize">{user.role}</span>
                </span>
              </Link>

              <button
                type="button"
                aria-label="Log out"
                onClick={handleLogout}
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-3 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <Link
                to="/login"
                className="text-sm font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#1f4591] hover:bg-[#2b6ad0] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-[#1f4591]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#061e47] border-t border-[#1f4591] px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-[#1f4591]"
          >
            Home
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-[#1f4591]"
          >
            Dashboard
          </Link>
          <Link
            to="/interviews"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-[#1f4591]"
          >
            Interviews
          </Link>
          <Link
            to="/community"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-[#1f4591]"
          >
            Community
          </Link>
          {user ? (
            <>
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-[#1f4591]"
              >
                My Profile ({user.role})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-[#68a4f1] hover:bg-[#1f4591]"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex gap-3">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center rounded-lg border border-[#2b6ad0] px-4 py-2.5 text-sm font-medium text-white"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center rounded-lg bg-[#1f4591] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
