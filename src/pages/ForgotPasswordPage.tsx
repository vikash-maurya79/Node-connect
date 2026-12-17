import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { api, extractErrorMessage } from '../services/api';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ message: string; resetToken?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim().includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ message: string; resetToken?: string }>('/auth/forgot-password', {
        email: email.trim(),
      });
      setResult(res.data);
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
            <BrandLogo variant="dark" size="lg" showTagline />
          </Link>
          <h1 className="mt-6 text-2xl font-bold text-[#061e47]">Forgot your password?</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter your account email to generate a password reset token.
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-[#f4f8fe] p-4 text-sm text-[#061e47]">
                <p>{result.message}</p>
                {result.resetToken && (
                  <div className="mt-3">
                    <span className="text-xs font-medium text-slate-500 block">Reset Code</span>
                    <code className="mt-1 block rounded bg-white border border-slate-200 px-3 py-2 font-mono text-xs text-[#1f4591] break-all">
                      {result.resetToken}
                    </code>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('/reset-password', { state: { token: result.resetToken || '' } })
                }
                className="w-full rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                Continue to Reset Password
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-[#061e47] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                {loading ? 'Sending...' : 'Request Reset Token'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2b6ad0] hover:text-[#1f4591]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
