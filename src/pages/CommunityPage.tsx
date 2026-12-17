import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Search } from 'lucide-react';
import { CommunityComposerModal } from '../components/CommunityComposerModal';
import { CommunityPostCard } from '../components/CommunityPostCard';
import { SkeletonCard } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { api, extractErrorMessage } from '../services/api';
import { CommunityPost, PostCategory } from '../types';

const FILTER_CATEGORIES: ('All' | PostCategory)[] = [
  'All',
  'Interview Experience',
  'Company Reviews',
  'Technical Interview Questions',
  'HR Interview Questions',
  'Coding Questions',
  'Interview Tips',
  'Career Guidance',
  'General Discussion',
];

const FEATURED_COMPANIES = ['All', 'Google', 'Amazon', 'Microsoft', 'TCS', 'Infosys', 'Stripe'];

export function CommunityPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [companies, setCompanies] = useState<{ name: string; postCount: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<string>('All');
  const [company, setCompany] = useState<string>('All');
  const [jobRole, setJobRole] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [composerOpen, setComposerOpen] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [feedRes, compRes] = await Promise.all([
        api.get<{ posts: CommunityPost[] }>('/community', {
          params: {
            ...(category !== 'All' ? { category } : {}),
            ...(company !== 'All' ? { company } : {}),
            ...(jobRole.trim() ? { jobRole: jobRole.trim() } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        api.get<{ companies: { name: string; postCount: number }[] }>('/community/companies'),
      ]);
      setPosts(feedRes.data.posts);
      setCompanies(compRes.data.companies);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load community feed'), 'error');
    } finally {
      setLoading(false);
    }
  }, [category, company, jobRole, search, showToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Community Header */}
        <div className="rounded-xl bg-[#061e47] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Node-Connect Community
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-slate-300 max-w-2xl">
              Real interview experiences, company reviews, technical and HR question breakdowns shared by interviewers and candidates.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2b6ad0] hover:bg-[#68a4f1] hover:text-[#061e47] px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Create Post</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2b6ad0] hover:bg-[#68a4f1] hover:text-[#061e47] px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Sign In to Post</span>
            </Link>
          )}
        </div>

        {/* Filter Controls */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search community posts"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topics, questions, experiences..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <input
              type="text"
              aria-label="Filter by job role"
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              placeholder="Filter by job role (e.g. SDE, Full-Stack)"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
            />

            <select
              aria-label="Filter by post category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
            >
              {FILTER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Company Experience Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              Company Experiences:
            </span>
            {FEATURED_COMPANIES.map((comp) => (
              <button
                key={comp}
                type="button"
                onClick={() => setCompany(comp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  company === comp
                    ? 'bg-[#1f4591] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {comp === 'All' ? 'All Companies' : `${comp} Experience`}
              </button>
            ))}
          </div>
        </div>

        {/* Feed + Company Directory Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-5">
            {loading ? (
              <>
                <SkeletonCard />
                <SkeletonCard />
              </>
            ) : posts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <h2 className="text-base font-bold text-[#061e47]">
                  No matching community posts
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing filters or be the first to share an experience for this topic.
                </p>
                {user && (
                  <button
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1f4591] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Post</span>
                  </button>
                )}
              </div>
            ) : (
              posts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  post={post}
                  onPostUpdated={(updated) =>
                    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                  }
                  onPostDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
                />
              ))
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-[#061e47] mb-1">
                <Building2 className="h-4 w-4 text-[#2b6ad0]" />
                <h2 className="text-base font-bold">Company Interview Directory</h2>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Select a company to explore candidate reports and interviewer insights.
              </p>

              <div className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setCompany(c.name)}
                    className={`w-full py-2.5 flex items-center justify-between text-left text-sm transition-colors ${
                      company.toLowerCase() === c.name.toLowerCase()
                        ? 'text-[#1f4591] font-bold'
                        : 'text-[#061e47] hover:text-[#2b6ad0]'
                    }`}
                  >
                    <span>{c.name} Interview Experience</span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {c.postCount}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>

      <CommunityComposerModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreated={(created) => setPosts((prev) => [created, ...prev])}
      />
    </MainLayout>
  );
}
