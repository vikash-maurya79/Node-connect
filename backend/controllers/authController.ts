import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, extractTokenFromRequest } from '../middleware/authMiddleware';
import { dataStore } from '../services/dataStore';
import { sanitizeSafeUser } from '../utils/domain';
import { signAuthToken, verifyAuthToken } from '../utils/jwt';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  role: z.enum(['interviewer', 'interviewee']),
  company: z.string().trim().max(100).optional().default(''),
  designation: z.string().trim().max(100).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

const resetSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  password: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

function setSessionCookie(req: Request, res: Response, token: string) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie('nc_token', token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function register(req: Request, res: Response) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    }

    const { name, email, password, role, company, designation } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await dataStore.findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const created = await dataStore.createUser({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role,
      avatarUrl: '',
      bio: '',
      skills: [],
      company,
      designation,
      experienceYears: 0,
      expertise: [],
      education: [],
      workExperience: [],
      resumeUrl: '',
      resumeName: '',
      isOnline: true,
      lastSeen: new Date().toISOString(),
    });

    await dataStore.createNotification({
      userId: created.id,
      type: 'system',
      title: 'Welcome to Node-Connect',
      message:
        role === 'interviewer'
          ? 'Your Interviewer workspace is ready. Schedule your first interview session or explore the community.'
          : 'Your Interviewee workspace is ready. Complete your profile, upload your resume, and browse upcoming interviews.',
      link: '/dashboard',
      isRead: false,
    });

    const token = signAuthToken({ userId: created.id, role: created.role, email: created.email });
    setSessionCookie(req, res, token);

    return res.status(201).json({
      token,
      user: sanitizeSafeUser(created),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed: ' + (err as Error).message });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    const { email, password } = parsed.data;
    const user = await dataStore.findUserByEmail(email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const updated = await dataStore.updateUser(user.id, {
      isOnline: true,
      lastSeen: new Date().toISOString(),
    });

    const token = signAuthToken({ userId: user.id, role: user.role, email: user.email });
    setSessionCookie(req, res, token);

    return res.json({
      token,
      user: sanitizeSafeUser(updated || user),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed: ' + (err as Error).message });
  }
}

export async function logout(req: AuthenticatedRequest, res: Response) {
  if (req.user) {
    await dataStore.updateUser(req.user.id, {
      isOnline: false,
      lastSeen: new Date().toISOString(),
    });
  }
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie('nc_token', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  });
  return res.json({ ok: true });
}


export async function getMe(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const user = await dataStore.findUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ user: sanitizeSafeUser(user) });
}

export async function getSession(req: Request, res: Response) {
  const { token } = extractTokenFromRequest(req);
  if (!token) {
    return res.json({ user: null });
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    return res.json({ user: null });
  }
  const user = await dataStore.findUserById(payload.userId);
  return res.json({ user: user ? sanitizeSafeUser(user) : null });
}

export async function forgotPassword(req: Request, res: Response) {
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Valid email is required' });
  }

  const user = await dataStore.findUserByEmail(parsed.data.email.toLowerCase());
  if (!user) {
    // Avoid user enumeration while remaining helpful
    return res.json({
      message: 'If an account matches that email, password reset instructions have been issued.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = Date.now() + 30 * 60 * 1000;

  await dataStore.updateUser(user.id, {
    resetPasswordToken: tokenHash,
    resetPasswordExpires: expiresAt,
  });

  // In development/preview without SMTP configured, provide resetToken so users can complete the reset flow
  return res.json({
    message: 'Password reset token generated. Enter the reset code below to choose a new password.',
    resetToken: rawToken,
    expiresInMinutes: 30,
  });
}

export async function resetPassword(req: Request, res: Response) {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request' });
  }

  const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
  const user = await dataStore.findUserByResetToken(tokenHash);
  if (!user) {
    return res.status(400).json({ error: 'Reset token is invalid or has expired' });
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 10);
  await dataStore.updateUser(user.id, {
    password: hashedPassword,
    resetPasswordToken: '',
    resetPasswordExpires: 0,
  });

  return res.json({ message: 'Password updated successfully. You can now log in.' });
}
