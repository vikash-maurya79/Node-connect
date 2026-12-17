import React, { useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';
import { CommunityPost, PostCategory } from '../types';

const CATEGORIES: PostCategory[] = [
  'Interview Experience',
  'Company Reviews',
  'Technical Interview Questions',
  'HR Interview Questions',
  'Coding Questions',
  'Interview Tips',
  'Career Guidance',
  'General Discussion',
];

interface CommunityComposerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (post: CommunityPost) => void;
}

export function CommunityComposerModal({ open, onClose, onCreated }: CommunityComposerModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PostCategory>('Interview Experience');
  const [company, setCompany] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Mid-Level');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 4) {
      setError('Post title must be at least 4 characters.');
      return;
    }
    if (content.trim().length < 10) {
      setError('Post description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('content', content.trim());
      formData.append('category', category);
      formData.append('company', company.trim());
      formData.append('jobRole', jobRole.trim());
      formData.append('experienceLevel', experienceLevel);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await api.post<{ post: CommunityPost }>('/community', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Post published to the community.', 'success');
      onCreated(res.data.post);
      setTitle('');
      setContent('');
      setCompany('');
      setJobRole('');
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setImageFile(null);
      setPreviewUrl('');
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061e47]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 shadow-xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="composer-modal-title" className="text-lg font-bold text-[#061e47]">
              Share with the Community
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Post an interview experience, company review, or technical question.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close post composer"
            onClick={onClose}
            className="text-slate-400 hover:text-[#061e47] p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="post-title" className="block text-sm font-medium text-[#061e47] mb-1">
              Post Title
            </label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Google L4 Backend Interview Experience — 4 Rounds"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="post-category" className="block text-sm font-medium text-[#061e47] mb-1">
                Category
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PostCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="post-exp" className="block text-sm font-medium text-[#061e47] mb-1">
                Experience Level
              </label>
              <select
                id="post-exp"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              >
                <option value="Entry-Level">Entry-Level</option>
                <option value="Mid-Level">Mid-Level</option>
                <option value="Senior">Senior</option>
                <option value="Staff / Principal">Staff / Principal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="post-company" className="block text-sm font-medium text-[#061e47] mb-1">
                Company Name
              </label>
              <input
                id="post-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Google, Amazon, TCS, Infosys"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="post-role" className="block text-sm font-medium text-[#061e47] mb-1">
                Job Role
              </label>
              <input
                id="post-role"
                type="text"
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                placeholder="e.g. Full-Stack Engineer"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="post-content" className="block text-sm font-medium text-[#061e47] mb-1">
              Description
            </label>
            <textarea
              id="post-content"
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share interview rounds, questions asked, preparation tips, or expectations..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
            />
          </div>

          <div>
            <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-slate-300 hover:border-[#2b6ad0] px-3.5 py-2 text-xs font-medium text-[#061e47] transition-colors">
              <ImageIcon className="h-4 w-4 text-[#2b6ad0]" />
              <span>{imageFile ? 'Change Image Attachment' : 'Add Optional Image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageSelect}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <div className="mt-3 relative inline-block">
                <img
                  src={previewUrl}
                  alt="Post attachment preview"
                  className="max-h-44 rounded-lg border border-slate-200 object-contain"
                />
                <button
                  type="button"
                  aria-label="Remove post image"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl('');
                    setImageFile(null);
                  }}
                  className="absolute -top-2 -right-2 rounded-full bg-[#061e47] text-white p-1 shadow"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? 'Publishing...' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
