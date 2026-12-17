import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, Check, Copy, Search, Trash2, Video, X } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { InterviewScheduleModal } from '../components/InterviewScheduleModal';
import { SkeletonRow } from '../components/Skeleton';
import { UserProfileModal } from '../components/UserProfileModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { api, extractErrorMessage } from '../services/api';
import { Interview, User } from '../types';
import { formatDateShort, formatInterviewStatusLabel } from '../utils/helpers';

export function InterviewsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'pending' | 'open' | 'history'>('all');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Interview | null>(null);

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ interviews: Interview[] }>('/interviews');
      setInterviews(res.data.interviews);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch interviews'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCodeInput.trim();
    if (!cleaned) return;
    navigate(`/room/${cleaned}`);
  };

  const handleRespond = async (id: string, action: 'accept' | 'reject' | 'apply') => {
    try {
      const res = await api.patch<{ interview: Interview }>(`/interviews/${id}/respond`, { action });
      setInterviews((prev) => prev.map((i) => (i.id === id ? res.data.interview : i)));
      showToast('Interview updated.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      const res = await api.patch<{ interview: Interview }>(`/interviews/${id}/status`, {
        status: 'completed',
      });
      setInterviews((prev) => prev.map((i) => (i.id === id ? res.data.interview : i)));
      showToast('Marked interview as completed.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/interviews/${deleteTarget.id}`);
      setInterviews((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      showToast('Interview removed.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const filtered = interviews.filter((i) => {
    if (filter === 'upcoming') return ['scheduled', 'in_progress', 'accepted'].includes(i.status);
    if (filter === 'pending') return i.status === 'pending';
    if (filter === 'open') return i.status === 'open';
    if (filter === 'history') return ['completed', 'cancelled', 'rejected'].includes(i.status);
    return true;
  });

  if (!user) return null;
  const isInterviewer = user.role === 'interviewer';

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#061e47] tracking-tight">
              Interviews & Video Rooms
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage scheduled rounds, respond to invitations, or join a room directly by Room ID.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleJoinByCode} className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Enter Room ID"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  placeholder="Room ID (e.g. NC-4821-STRP)"
                  className="rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-mono text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#2b6ad0] hover:bg-[#1f4591] px-3.5 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                Join Room
              </button>
            </form>

            {isInterviewer && (
              <button
                type="button"
                onClick={() => setScheduleOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>Schedule Interview</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(
            [
              ['all', 'All Sessions'],
              ['upcoming', 'Upcoming'],
              ['pending', 'Invitations'],
              ['open', 'Open Slots'],
              ['history', 'History'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-white text-[#061e47] shadow-sm'
                  : 'text-slate-600 hover:text-[#061e47]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {loading ? (
            <div>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-base font-semibold text-[#061e47]">No interviews in this view</p>
              <p className="text-sm text-slate-500 mt-1">
                {isInterviewer
                  ? 'Create a new interview session to generate a unique room link.'
                  : 'Check other tabs or browse available opportunities.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filtered.map((item) => {
                const peer = isInterviewer ? item.interviewee : item.interviewer;
                const canJoin = !['cancelled', 'rejected'].includes(item.status);
                return (
                  <div
                    key={item.id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1f4591]">
                          {formatInterviewStatusLabel(item.status)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.company}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateShort(item.date)} at {item.time} ({item.duration} min)
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#2b6ad0]">{item.roomId}</span>
                      </div>

                      <h2 className="text-lg font-bold text-[#061e47]">{item.title}</h2>
                      <p className="text-sm text-slate-600">{item.description}</p>

                      <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                        <span>Skills: {item.requiredSkills.join(', ')}</span>
                        {peer && (
                          <button
                            type="button"
                            onClick={() => setSelectedUser(peer)}
                            className="inline-flex items-center gap-1.5 font-semibold text-[#2b6ad0] hover:underline"
                          >
                            <Avatar src={peer.avatarUrl} name={peer.name} size="xs" />
                            <span>{peer.name}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!isInterviewer && item.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRespond(item.id, 'accept')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1f4591] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2b6ad0]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond(item.id, 'reject')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Decline</span>
                          </button>
                        </>
                      )}

                      {!isInterviewer && item.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => handleRespond(item.id, 'apply')}
                          className="rounded-lg bg-[#2b6ad0] hover:bg-[#1f4591] px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          Book Slot
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard
                            .writeText(`${window.location.origin}/room/${item.roomId}`)
                            .catch(() => {});
                          showToast(`Copied invite link (${item.roomId})`, 'success');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 hover:border-[#68a4f1] px-3 py-2 text-xs font-medium text-[#061e47]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </button>

                      {canJoin && (
                        <button
                          type="button"
                          onClick={() => navigate(`/room/${item.roomId}`)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Join Video Room</span>
                        </button>
                      )}

                      {isInterviewer && item.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleComplete(item.id)}
                          className="rounded-lg border border-slate-200 hover:border-emerald-400 px-3 py-2 text-xs font-medium text-slate-700"
                        >
                          Complete
                        </button>
                      )}

                      {isInterviewer && (
                        <button
                          type="button"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => setDeleteTarget(item)}
                          className="rounded-lg border border-slate-200 hover:border-red-300 hover:text-red-600 p-2 text-slate-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <InterviewScheduleModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        defaultCompany={user.company}
        onCreated={(created) => setInterviews((prev) => [created, ...prev])}
      />

      <UserProfileModal user={selectedUser} onClose={() => setSelectedUser(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Interview Session"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? Participants will no longer be able to join room ${deleteTarget?.roomId}.`}
        confirmLabel="Delete Interview"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </MainLayout>
  );
}
