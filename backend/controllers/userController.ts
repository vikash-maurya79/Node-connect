import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { dataStore } from '../services/dataStore';
import { saveUploadedFile } from '../services/storageService';
import { sanitizeSafeUser } from '../utils/domain';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(600).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(25).optional(),
  company: z.string().trim().max(100).optional(),
  designation: z.string().trim().max(100).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  expertise: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1).max(120),
        degree: z.string().trim().min(1).max(120),
        year: z.string().trim().min(2).max(20),
      })
    )
    .max(10)
    .optional(),
  workExperience: z
    .array(
      z.object({
        company: z.string().trim().min(1).max(120),
        role: z.string().trim().min(1).max(120),
        duration: z.string().trim().min(1).max(60),
        summary: z.string().trim().max(400).optional().default(''),
      })
    )
    .max(10)
    .optional(),
});

export async function listInterviewees(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const users = await dataStore.listUsers('interviewee');
  return res.json({ users: users.map(sanitizeSafeUser) });
}

export async function listInterviewers(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const users = await dataStore.listUsers('interviewer');
  return res.json({ users: users.map(sanitizeSafeUser) });
}

export async function getUserProfile(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const userId = String(req.params.id);
  const user = await dataStore.findUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User profile not found' });
  }
  return res.json({ user: sanitizeSafeUser(user) });
}

export async function updateMyProfile(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });

  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' });
  }

  const updated = await dataStore.updateUser(req.user.id, parsed.data);
  if (!updated) {
    return res.status(404).json({ error: 'User not found' });
  }

  return res.json({ user: sanitizeSafeUser(updated) });
}

export async function uploadAvatar(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (!req.file) return res.status(400).json({ error: 'Please select an image file' });

  try {
    const uploaded = await saveUploadedFile(req.file, 'avatars');
    const updated = await dataStore.updateUser(req.user.id, { avatarUrl: uploaded.url });
    return res.json({
      avatarUrl: uploaded.url,
      user: updated ? sanitizeSafeUser(updated) : null,
    });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
}

export async function uploadUserResume(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'interviewee') {
    return res.status(403).json({ error: 'Only interviewees can upload resumes' });
  }
  if (!req.file) return res.status(400).json({ error: 'Please select a PDF or Word document' });

  try {
    const uploaded = await saveUploadedFile(req.file, 'resumes');
    const updated = await dataStore.updateUser(req.user.id, {
      resumeUrl: uploaded.url,
      resumeName: uploaded.originalName,
    });
    return res.json({
      resumeUrl: uploaded.url,
      resumeName: uploaded.originalName,
      user: updated ? sanitizeSafeUser(updated) : null,
    });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
}
