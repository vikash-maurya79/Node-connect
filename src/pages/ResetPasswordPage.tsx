import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const prefilledToken = (location.state as { token?: string } | null)?.token || '';

  const [token, setToken] = useState(prefilledToken);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Reset code is required.');
      return;
    }
    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token: token.trim(), password });
      showToast('Password updated. Please sign in with your new password.', 'success');
      navigate('/login');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f8fe] flex flex-col justify-center py-12 px-4">
      <div className="mx-auto w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-8">
          <Link to="/">
            <BrandLogo variant="dark" size="lg" />
          </Link>
          <h1 className="mt-6 text-2xl font-bold text-[#061e47]">Set a new password</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter your reset code and choose a strong password.
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reset-token" className="block text-sm font-medium text-[#061e47] mb-1.5">
                Reset Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset code"
                  className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm font-mono text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-pw" className="block text-sm font-medium text-[#061e47] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm" className="block text-sm font-medium text-[#061e47] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-confirm"
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              {loading ? 'Updating Password...' : 'Reset Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
