import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { dataStore } from '../services/dataStore';

export async function listNotifications(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const notifications = await dataStore.listNotificationsByUser(req.user.id);
  return res.json({ notifications });
}

export async function markNotificationRead(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const ok = await dataStore.markNotificationRead(String(req.params.id), req.user.id);
  if (!ok) return res.status(404).json({ error: 'Notification not found' });
  return res.json({ ok: true });
}

export async function markAllNotificationsRead(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  await dataStore.markAllNotificationsRead(req.user.id);
  return res.json({ ok: true });
}
