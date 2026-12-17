import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Copy,
  FileText,
  MessageSquare,
  User as UserIcon,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { InterviewPrepSection } from '../components/InterviewPrepSection';
import { InterviewScheduleModal } from '../components/InterviewScheduleModal';
import { SkeletonCard } from '../components/Skeleton';
import { UserProfileModal } from '../components/UserProfileModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { api, extractErrorMessage } from '../services/api';
import { Interview, User } from '../types';
import { formatDateShort, formatInterviewStatusLabel } from '../utils/helpers';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [candidates, setCandidates] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<User | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Interview | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [intRes, candRes] = await Promise.all([
        api.get<{ interviews: Interview[] }>('/interviews'),
        user.role === 'interviewer'
          ? api.get<{ users: User[] }>('/users/interviewees')
          : Promise.resolve({ data: { users: [] as User[] } }),
      ]);
      setInterviews(intRes.data.interviews);
      setCandidates(candRes.data.users);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load dashboard'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopyInvite = async (roomId: string) => {
    const url = `${window.location.origin}/room/${roomId}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied invite link for room ${roomId}`, 'success');
    } catch {
      showToast(`Room ID: ${roomId}`, 'info');
    }
  };

  const handleRespond = async (interviewId: string, action: 'accept' | 'reject' | 'apply') => {
    try {
      const res = await api.patch<{ interview: Interview }>(`/interviews/${interviewId}/respond`, {
        action,
      });
      setInterviews((prev) => prev.map((i) => (i.id === interviewId ? res.data.interview : i)));
      showToast(
        action === 'accept'
          ? 'Invitation accepted and added to upcoming interviews.'
          : action === 'apply'
            ? 'Slot reserved! You can join the room at the scheduled time.'
            : 'Invitation declined.',
        'success'
      );
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleStatusUpdate = async (
    interviewId: string,
    status: 'completed' | 'cancelled'
  ) => {
    try {
      const res = await api.patch<{ interview: Interview }>(`/interviews/${interviewId}/status`, {
        status,
      });
      setInterviews((prev) => prev.map((i) => (i.id === interviewId ? res.data.interview : i)));
      showToast(`Interview marked as ${status}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCancelTarget(null);
    }
  };

  if (!user) return null;

  const isInterviewer = user.role === 'interviewer';
  const upcoming = interviews.filter((i) =>
    ['scheduled', 'in_progress', 'accepted'].includes(i.status)
  );
  const pendingOrRequests = interviews.filter((i) => i.status === 'pending');
  const openSlots = interviews.filter((i) => i.status === 'open');
  const history = interviews.filter((i) =>
    ['completed', 'cancelled', 'rejected'].includes(i.status)
  );

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Bar */}
        <div className="rounded-xl bg-[#061e47] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Avatar src={user.avatarUrl} name={user.name} size="lg" />
            <div>
              <p className="text-xs font-semibold text-[#68a4f1] uppercase tracking-wider">
                {isInterviewer ? 'Interviewer Workspace' : 'Interviewee Workspace'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
                Welcome back, {user.name}
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                {user.designation || (isInterviewer ? 'Technical Interviewer' : 'Candidate')}
                {user.company ? ` · ${user.company}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isInterviewer ? (
              <button
                type="button"
                onClick={() => setScheduleOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2b6ad0] hover:bg-[#68a4f1] hover:text-[#061e47] px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>Schedule Interview</span>
              </button>
            ) : (
              <Link
                to="/interviews"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2b6ad0] hover:bg-[#68a4f1] hover:text-[#061e47] px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Video className="h-4 w-4" />
                <span>Browse All Sessions</span>
              </Link>
            )}
            <Link
              to="/community"
              className="inline-flex items-center gap-2 rounded-lg border border-[#68a4f1]/40 hover:bg-[#1f4591] px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Community</span>
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 rounded-lg border border-[#68a4f1]/40 hover:bg-[#1f4591] px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <UserIcon className="h-4 w-4" />
              <span>Manage Profile</span>
            </Link>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Upcoming Sessions</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#061e47]">
              {upcoming.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">
              {isInterviewer ? 'Pending Invitations' : 'Invitations Received'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1f4591]">
              {pendingOrRequests.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">
              {isInterviewer ? 'Open Slots' : 'Available Opportunities'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#2b6ad0]">
              {openSlots.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Completed History</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-700">
              {history.length}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Main Column */}
            <div className="lg:col-span-8 space-y-8">
              {/* Interviewee Invitations Banner */}
              {!isInterviewer && pendingOrRequests.length > 0 && (
                <section className="rounded-xl border border-[#68a4f1] bg-[#f4f8fe] p-6">
                  <h2 className="text-lg font-bold text-[#061e47] mb-4">
                    Received Interview Invitations
                  </h2>
                  <div className="space-y-3">
                    {pendingOrRequests.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-xs text-slate-500 font-mono">
                            {formatDateShort(item.date)} · {item.time} · {item.duration} min ·{' '}
                            {item.company}
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-[#061e47]">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600">
                            Host: {item.interviewer?.name || 'Interviewer'} · Skills:{' '}
                            {item.requiredSkills.join(', ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRespond(item.id, 'accept')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond(item.id, 'reject')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Upcoming Interviews */}
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-lg font-bold text-[#061e47]">Upcoming Interviews</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Launch your WebRTC video room and side messaging directly from any session.
                    </p>
                  </div>
                  <Link
                    to="/interviews"
                    className="text-xs font-semibold text-[#2b6ad0] hover:text-[#1f4591] inline-flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {upcoming.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="text-sm font-medium text-[#061e47]">
                      No upcoming scheduled interviews yet.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {isInterviewer
                        ? 'Schedule a new session to generate a unique video room ID.'
                        : 'Accept an invitation or claim an open interview opportunity below.'}
                    </p>
                    {isInterviewer && (
                      <button
                        type="button"
                        onClick={() => setScheduleOpen(true)}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1f4591] px-4 py-2 text-xs font-semibold text-white"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        <span>Schedule Interview</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {upcoming.map((item) => {
                      const peer = isInterviewer ? item.interviewee : item.interviewer;
                      return (
                        <div
                          key={item.id}
                          className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-[#1f4591]">
                                {formatInterviewStatusLabel(item.status)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatDateShort(item.date)} at {item.time}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{item.duration} min</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[#2b6ad0]">{item.roomId}</span>
                            </div>
                            <h3 className="text-base font-semibold text-[#061e47]">{item.title}</h3>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              {peer ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedProfile(peer)}
                                  className="inline-flex items-center gap-1.5 font-medium text-[#2b6ad0] hover:underline"
                                >
                                  <Avatar src={peer.avatarUrl} name={peer.name} size="xs" />
                                  <span>
                                    {isInterviewer ? 'Candidate: ' : 'Interviewer: '}
                                    {peer.name}
                                  </span>
                                </button>
                              ) : (
                                <span>Awaiting candidate</span>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>{item.requiredSkills.join(', ')}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopyInvite(item.roomId)}
                              title="Copy Room Link"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 hover:border-[#68a4f1] px-3 py-2 text-xs font-medium text-[#061e47] transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Share</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/room/${item.roomId}`)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2 text-xs font-semibold text-white transition-colors"
                            >
                              <Video className="h-3.5 w-3.5" />
                              <span>{isInterviewer ? 'Start Call' : 'Join Call'}</span>
                            </button>
                            {isInterviewer && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(item)}
                                className="rounded-lg border border-slate-200 hover:border-red-300 hover:text-red-700 px-3 py-2 text-xs font-medium text-slate-600 transition-colors"
                              >
                                End/Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Available Opportunities (Interviewee) OR Pending Requests (Interviewer) */}
              {!isInterviewer && (
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-bold text-[#061e47] mb-1">
                    Available Interview Opportunities
                  </h2>
                  <p className="text-xs text-slate-500 mb-4">
                    Open interview slots published by interviewers. Claim a slot to reserve your room.
                  </p>
                  {openSlots.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">
                      No open interview opportunities at the moment.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {openSlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#68a4f1] transition-colors"
                        >
                          <div>
                            <div className="text-xs text-slate-500 font-mono">
                              {slot.company} · {formatDateShort(slot.date)} at {slot.time} ·{' '}
                              {slot.duration} min
                            </div>
                            <h3 className="mt-1 text-sm font-semibold text-[#061e47]">
                              {slot.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600">{slot.description}</p>
                            <p className="mt-1.5 text-xs font-medium text-[#1f4591]">
                              Skills: {slot.requiredSkills.join(' · ')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRespond(slot.id, 'apply')}
                            className="shrink-0 rounded-lg bg-[#2b6ad0] hover:bg-[#1f4591] px-4 py-2 text-xs font-semibold text-white transition-colors"
                          >
                            Book Slot
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {isInterviewer && (pendingOrRequests.length > 0 || openSlots.length > 0) && (
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-bold text-[#061e47] mb-4">
                    Pending Invitations & Open Rooms
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {[...pendingOrRequests, ...openSlots].map((item) => (
                      <div
                        key={item.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs text-slate-500">
                            <span className="font-semibold text-[#2b6ad0]">
                              {formatInterviewStatusLabel(item.status)}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono">
                              {formatDateShort(item.date)} {item.time}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono">{item.roomId}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#061e47] mt-0.5">{item.title}</p>
                          <p className="text-xs text-slate-500">
                            {item.inviteEmail
                              ? `Invited: ${item.inviteEmail}`
                              : 'Open for any registered candidate'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyInvite(item.roomId)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#061e47] hover:border-[#68a4f1]"
                          >
                            Copy Link
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/room/${item.roomId}`)}
                            className="rounded-lg bg-[#1f4591] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2b6ad0]"
                          >
                            Enter Room
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Interview Preparation for Interviewees */}
              {!isInterviewer && <InterviewPrepSection />}
            </div>

            {/* Right Sidebar Column */}
            <aside className="lg:col-span-4 space-y-6">
              {isInterviewer ? (
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2 text-[#061e47] mb-1">
                    <Users className="h-4 w-4 text-[#2b6ad0]" />
                    <h2 className="text-base font-bold">Candidate Profiles</h2>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    Inspect technical skills, experience, and resumes before inviting.
                  </p>
                  <div className="space-y-3">
                    {candidates.length === 0 ? (
                      <p className="text-xs text-slate-500">No candidates registered yet.</p>
                    ) : (
                      candidates.map((cand) => (
                        <div
                          key={cand.id}
                          className="rounded-lg border border-slate-200 p-3.5 flex items-center justify-between gap-3 hover:border-[#68a4f1] transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar
                              src={cand.avatarUrl}
                              name={cand.name}
                              size="sm"
                              isOnline={cand.isOnline}
                              showOnline
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#061e47] truncate">
                                {cand.name}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {cand.skills.slice(0, 3).join(', ') || cand.designation || 'Candidate'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedProfile(cand)}
                            className="shrink-0 rounded-lg border border-slate-200 hover:border-[#1f4591] px-2.5 py-1.5 text-xs font-medium text-[#1f4591]"
                          >
                            View
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              ) : (
                <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                  <div className="flex items-center gap-2 text-[#061e47]">
                    <FileText className="h-4 w-4 text-[#2b6ad0]" />
                    <h2 className="text-base font-bold">Profile & Resume Readiness</h2>
                  </div>
                  <div className="text-sm text-slate-600 space-y-2">
                    <p>
                      <span className="font-semibold text-[#061e47]">Skills:</span>{' '}
                      {user.skills.length > 0 ? user.skills.join(', ') : 'None added yet'}
                    </p>
                    <p>
                      <span className="font-semibold text-[#061e47]">Resume:</span>{' '}
                      {user.resumeName || 'Not uploaded yet'}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    className="block w-full text-center rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    Update Skills & Resume
                  </Link>
                </section>
              )}

              {/* Interview History Summary */}
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-[#061e47] mb-3">Recent Interview History</h2>
                {history.length === 0 ? (
                  <p className="text-xs text-slate-500">No past interviews recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {history.slice(0, 5).map((item) => (
                      <div key={item.id} className="border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
                        <p className="text-xs text-slate-500 font-mono">
                          {formatDateShort(item.date)} · {formatInterviewStatusLabel(item.status)}
                        </p>
                        <p className="text-sm font-medium text-[#061e47] mt-0.5">{item.title}</p>
                        {item.notes && (
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">{item.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          </div>
        )}
      </div>

      <InterviewScheduleModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        defaultCompany={user.company}
        onCreated={(created) => setInterviews((prev) => [created, ...prev])}
      />

      <UserProfileModal user={selectedProfile} onClose={() => setSelectedProfile(null)} />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Update Interview Session"
        description={`Choose whether to mark "${cancelTarget?.title}" as completed or cancel the session.`}
        confirmLabel="Mark Completed"
        cancelLabel="Keep Open"
        onConfirm={() => cancelTarget && handleStatusUpdate(cancelTarget.id, 'completed')}
        onCancel={() => setCancelTarget(null)}
      />
    </MainLayout>
  );
}
