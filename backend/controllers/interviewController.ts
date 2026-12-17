import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { dataStore } from '../services/dataStore';
import { getIo } from '../sockets/socketHandler';
import {
  canUserAccessInterview,
  canUserJoinVideoRoom,
  generateRoomId,
  sanitizeSafeUser,
} from '../utils/domain';

const createInterviewSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().min(5, 'Description is required').max(2000),
  requiredSkills: z.array(z.string().trim().min(1).max(40)).min(1, 'Add at least one required skill').max(15),
  date: z.string().trim().min(8, 'Date is required'),
  time: z.string().trim().min(4, 'Time is required'),
  duration: z.number().min(15).max(240),
  company: z.string().trim().max(100).optional().default(''),
  intervieweeId: z.string().trim().optional().nullable(),
  inviteEmail: z.string().trim().email().optional().or(z.literal('')),
});

const respondSchema = z.object({
  action: z.enum(['accept', 'reject', 'apply']),
});

const statusSchema = z.object({
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']),
  notes: z.string().trim().max(2000).optional(),
});

async function enrichInterviews(interviews: Awaited<ReturnType<typeof dataStore.listInterviews>>) {
  const allUsers = await dataStore.listUsers();
  const userMap = new Map(allUsers.map((u) => [u.id, sanitizeSafeUser(u)]));
  return interviews.map((interview) => ({
    ...interview,
    interviewer: userMap.get(interview.interviewerId) || null,
    interviewee: interview.intervieweeId ? userMap.get(interview.intervieweeId) || null : null,
  }));
}

export async function listInterviews(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const all = await dataStore.listInterviews();

  const relevant = all.filter((i) => {
    if (req.user!.role === 'interviewer') {
      return i.interviewerId === req.user!.id;
    }
    return i.intervieweeId === req.user!.id || i.inviteEmail?.toLowerCase() === req.user!.email.toLowerCase() || i.status === 'open';
  });

  const enriched = await enrichInterviews(relevant);
  return res.json({ interviews: enriched });
}

export async function getInterviewByRoom(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const roomId = String(req.params.roomId || '').trim();
  const interview = await dataStore.findInterviewByRoomId(roomId);
  if (!interview) {
    return res.status(404).json({ error: 'Interview room not found' });
  }
  if (!canUserJoinVideoRoom(interview, req.user.id)) {
    return res.status(403).json({ error: 'You do not have access to this interview room' });
  }
  const [enriched] = await enrichInterviews([interview]);
  return res.json({ interview: enriched });
}

export async function createInterview(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'interviewer') {
    return res.status(403).json({ error: 'Only interviewers can schedule interviews' });
  }

  const parsed = createInterviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid interview details' });
  }

  const interviewer = await dataStore.findUserById(req.user.id);
  const { title, description, requiredSkills, date, time, duration, company, intervieweeId, inviteEmail } =
    parsed.data;

  let resolvedIntervieweeId: string | null = intervieweeId || null;
  let resolvedEmail = inviteEmail || '';

  if (!resolvedIntervieweeId && resolvedEmail) {
    const invitedUser = await dataStore.findUserByEmail(resolvedEmail);
    if (invitedUser && invitedUser.role === 'interviewee') {
      resolvedIntervieweeId = invitedUser.id;
    }
  } else if (resolvedIntervieweeId) {
    const invitedUser = await dataStore.findUserById(resolvedIntervieweeId);
    if (invitedUser) {
      resolvedEmail = invitedUser.email;
    }
  }

  let roomId = generateRoomId();
  while (await dataStore.findInterviewByRoomId(roomId)) {
    roomId = generateRoomId();
  }

  const initialStatus = resolvedIntervieweeId || resolvedEmail ? 'pending' : 'open';

  const created = await dataStore.createInterview({
    title,
    description,
    requiredSkills,
    date,
    time,
    duration,
    roomId,
    interviewerId: req.user.id,
    intervieweeId: resolvedIntervieweeId,
    inviteEmail: resolvedEmail,
    company: company || interviewer?.company || 'Node-Connect Partner',
    status: initialStatus,
    notes: '',
  });

  if (resolvedIntervieweeId) {
    const notif = await dataStore.createNotification({
      userId: resolvedIntervieweeId,
      type: 'interview_invite',
      title: 'New Interview Invitation',
      message: `${req.user.name} invited you to "${title}" on ${date} at ${time}.`,
      link: '/interviews',
      isRead: false,
    });
    getIo()?.to(`user:${resolvedIntervieweeId}`).emit('notification:new', notif);
  }

  const [enriched] = await enrichInterviews([created]);
  return res.status(201).json({ interview: enriched });
}

export async function respondToInterview(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'interviewee') {
    return res.status(403).json({ error: 'Only interviewees can respond to invitations' });
  }

  const parsed = respondSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid response action' });
  }

  const interview = await dataStore.findInterviewById(String(req.params.id));
  if (!interview) {
    return res.status(404).json({ error: 'Interview not found' });
  }

  const { action } = parsed.data;

  if (action === 'apply') {
    if (interview.status !== 'open' || interview.intervieweeId) {
      return res.status(400).json({ error: 'This interview slot is no longer open' });
    }
    const updated = await dataStore.updateInterview(interview.id, {
      intervieweeId: req.user.id,
      inviteEmail: req.user.email,
      status: 'scheduled',
    });

    const notif = await dataStore.createNotification({
      userId: interview.interviewerId,
      type: 'interview_response',
      title: 'Candidate Joined Open Interview',
      message: `${req.user.name} claimed the open slot for "${interview.title}".`,
      link: '/interviews',
      isRead: false,
    });
    getIo()?.to(`user:${interview.interviewerId}`).emit('notification:new', notif);

    const [enriched] = await enrichInterviews([updated!]);
    return res.json({ interview: enriched });
  }

  const isInvited =
    interview.intervieweeId === req.user.id ||
    interview.inviteEmail?.toLowerCase() === req.user.email.toLowerCase();

  if (!isInvited) {
    return res.status(403).json({ error: 'You are not invited to this interview' });
  }

  const nextStatus = action === 'accept' ? 'scheduled' : 'rejected';
  const updated = await dataStore.updateInterview(interview.id, {
    intervieweeId: req.user.id,
    status: nextStatus,
  });

  const notif = await dataStore.createNotification({
    userId: interview.interviewerId,
    type: 'interview_response',
    title: action === 'accept' ? 'Invitation Accepted' : 'Invitation Declined',
    message: `${req.user.name} ${action === 'accept' ? 'accepted' : 'declined'} "${interview.title}".`,
    link: '/interviews',
    isRead: false,
  });
  getIo()?.to(`user:${interview.interviewerId}`).emit('notification:new', notif);

  const [enriched] = await enrichInterviews([updated!]);
  return res.json({ interview: enriched });
}

export async function updateInterviewStatus(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const interview = await dataStore.findInterviewById(String(req.params.id));
  if (!interview) return res.status(404).json({ error: 'Interview not found' });

  if (!canUserAccessInterview(interview, req.user.id) || interview.interviewerId !== req.user.id) {
    return res.status(403).json({ error: 'Only the host interviewer can update interview status' });
  }

  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid status payload' });
  }

  const updated = await dataStore.updateInterview(interview.id, {
    status: parsed.data.status,
    ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
  });

  const [enriched] = await enrichInterviews([updated!]);
  return res.json({ interview: enriched });
}

export async function deleteInterview(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const interview = await dataStore.findInterviewById(String(req.params.id));
  if (!interview) return res.status(404).json({ error: 'Interview not found' });
  if (interview.interviewerId !== req.user.id) {
    return res.status(403).json({ error: 'Only the host interviewer can cancel or remove this interview' });
  }
  await dataStore.deleteInterview(interview.id);
  return res.json({ ok: true });
}
