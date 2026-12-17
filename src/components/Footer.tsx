import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="bg-[#061e47] text-slate-300 border-t border-[#1f4591]/50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo variant="light" size="md" showTagline />
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              A focused platform bringing interviewers and aspiring engineers together through real-time WebRTC video interviews, instant messaging, and shared hiring insights.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Platform</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/dashboard" className="hover:text-[#68a4f1] transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/interviews" className="hover:text-[#68a4f1] transition-colors">
                  Interview Rooms
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-[#68a4f1] transition-colors">
                  Community Feed
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-[#68a4f1] transition-colors">
                  Profile & Resume
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Account</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="hover:text-[#68a4f1] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#68a4f1] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-[#68a4f1] transition-colors">
                  Reset Password
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#1f4591]/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Node-Connect. All rights reserved.</p>
          <p>Connecting Talent with Opportunities.</p>
        </div>
      </div>
    </footer>
  );
}
