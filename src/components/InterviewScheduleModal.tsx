import React, { useEffect, useState } from 'react';
import { Calendar, Clock, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';
import { Interview, User } from '../types';
import { parseCsvTags } from '../utils/helpers';

interface InterviewScheduleModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (interview: Interview) => void;
  defaultCompany?: string;
}

export function InterviewScheduleModal({
  open,
  onClose,
  onCreated,
  defaultCompany = '',
}: InterviewScheduleModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('React, TypeScript, Node.js');
  const [company, setCompany] = useState(defaultCompany);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('14:00');
  const [duration, setDuration] = useState(45);
  const [intervieweeId, setIntervieweeId] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [candidates, setCandidates] = useState<User[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCompany(defaultCompany);
    api
      .get<{ users: User[] }>('/users/interviewees')
      .then((res) => setCandidates(res.data.users))
      .catch(() => {});
  }, [open, defaultCompany]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const requiredSkills = parseCsvTags(skillsText);
    if (title.trim().length < 3) {
      setError('Interview title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Please enter a short interview description.');
      return;
    }
    if (requiredSkills.length === 0) {
      setError('Please specify at least one required skill.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ interview: Interview }>('/interviews', {
        title: title.trim(),
        description: description.trim(),
        requiredSkills,
        company: company.trim(),
        date,
        time,
        duration: Number(duration),
        intervieweeId: intervieweeId || null,
        inviteEmail: inviteEmail.trim(),
      });
      showToast(`Interview scheduled with Room ID ${res.data.interview.roomId}`, 'success');
      onCreated(res.data.interview);
      setTitle('');
      setDescription('');
      setIntervieweeId('');
      setInviteEmail('');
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
      aria-labelledby="schedule-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061e47]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-xl bg-white border border-slate-200 shadow-xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="schedule-modal-title" className="text-lg font-bold text-[#061e47]">
              Schedule New Interview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              A unique WebRTC video room ID will be generated automatically.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close schedule modal"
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
            <label htmlFor="int-title" className="block text-sm font-medium text-[#061e47] mb-1">
              Interview Title
            </label>
            <input
              id="int-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Senior React & System Design Round"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
            />
          </div>

          <div>
            <label htmlFor="int-desc" className="block text-sm font-medium text-[#061e47] mb-1">
              Interview Description
            </label>
            <textarea
              id="int-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline topics, assessment format, or preparation notes..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-skills" className="block text-sm font-medium text-[#061e47] mb-1">
                Required Skills (comma-separated)
              </label>
              <input
                id="int-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, Node.js, MongoDB"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
              />
            </div>

            <div>
              <label htmlFor="int-company" className="block text-sm font-medium text-[#061e47] mb-1">
                Company / Team
              </label>
              <input
                id="int-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none focus:ring-2 focus:ring-[#68a4f1]/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="int-date" className="block text-sm font-medium text-[#061e47] mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#2b6ad0]" />
                  <span>Date</span>
                </span>
              </label>
              <input
                id="int-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="int-time" className="block text-sm font-medium text-[#061e47] mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#2b6ad0]" />
                  <span>Time</span>
                </span>
              </label>
              <input
                id="int-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="int-duration" className="block text-sm font-medium text-[#061e47] mb-1">
                Duration
              </label>
              <select
                id="int-duration"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#061e47] bg-white focus:border-[#2b6ad0] focus:outline-none"
              >
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="int-candidate" className="block text-sm font-medium text-[#061e47] mb-1">
                Invite Registered Candidate (optional)
              </label>
              <select
                id="int-candidate"
                value={intervieweeId}
                onChange={(e) => setIntervieweeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#061e47] bg-white focus:border-[#2b6ad0] focus:outline-none"
              >
                <option value="">Leave open for candidates</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-email" className="block text-sm font-medium text-[#061e47] mb-1">
                Or Invite by Email (optional)
              </label>
              <input
                id="int-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                disabled={Boolean(intervieweeId)}
                placeholder="candidate@email.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] disabled:bg-slate-50 focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? 'Scheduling...' : 'Create Interview Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
