import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, Eye, EyeOff, Lock, Mail, User, UserCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserRole } from '../types';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('interviewee');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [company, setCompany] = useState('');
  const [designation, setDesignation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        company: company.trim(),
        designation: designation.trim(),
      });
      showToast(`Account created! Welcome to Node-Connect, ${created.name}.`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f8fe] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-lg">
        <div className="flex flex-col items-center text-center mb-8">
          <Link to="/">
            <BrandLogo variant="dark" size="lg" showTagline />
          </Link>
          <h1 className="mt-6 text-2xl font-bold text-[#061e47] tracking-tight">
            Create your Node-Connect account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Select your account type to tailor your interview workspace.
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Account Type Selector */}
            <div>
              <span className="block text-sm font-medium text-[#061e47] mb-2">
                Select Account Type
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('interviewer')}
                  className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-all ${
                    role === 'interviewer'
                      ? 'border-[#1f4591] bg-[#1f4591]/5 ring-2 ring-[#68a4f1]/40'
                      : 'border-slate-200 hover:border-[#68a4f1]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCheck
                      className={`h-4 w-4 ${role === 'interviewer' ? 'text-[#1f4591]' : 'text-slate-500'}`}
                    />
                    <span className="text-sm font-semibold text-[#061e47]">Interviewer</span>
                  </div>
                  <span className="text-xs text-slate-500">
                    Schedule rooms, invite candidates, host video rounds.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('interviewee')}
                  className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-all ${
                    role === 'interviewee'
                      ? 'border-[#1f4591] bg-[#1f4591]/5 ring-2 ring-[#68a4f1]/40'
                      : 'border-slate-200 hover:border-[#68a4f1]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Briefcase
                      className={`h-4 w-4 ${role === 'interviewee' ? 'text-[#1f4591]' : 'text-slate-500'}`}
                    />
                    <span className="text-sm font-semibold text-[#061e47]">Interviewee</span>
                  </div>
                  <span className="text-xs text-slate-500">
                    Join interviews, upload resume, explore prep & community.
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#061e47] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#061e47] placeholder:text-slate-400 focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#061e47] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#061e47] placeholder:text-slate-400 focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-company" className="block text-sm font-medium text-[#061e47] mb-1.5">
                  {role === 'interviewer' ? 'Current Company' : 'Current / Target Company'}
                </label>
                <div className="relative">
                  <Building2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder={role === 'interviewer' ? 'e.g. Stripe' : 'Optional'}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#061e47] placeholder:text-slate-400 focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-designation" className="block text-sm font-medium text-[#061e47] mb-1.5">
                  {role === 'interviewer' ? 'Designation' : 'Target Role'}
                </label>
                <input
                  id="reg-designation"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder={role === 'interviewer' ? 'Staff Engineer' : 'Full-Stack Developer'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#061e47] placeholder:text-slate-400 focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#061e47] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-[#061e47] placeholder:text-slate-400 focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#061e47]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#2b6ad0] hover:text-[#1f4591]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
