import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { dataStore } from '../services/dataStore';
import { saveUploadedFile } from '../services/storageService';
import { getIo } from '../sockets/socketHandler';
import { canUserJoinVideoRoom, isSafeMediaUrl } from '../utils/domain';

export async function getRoomMessages(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const roomId = String(req.params.roomId || '').trim();
  const interview = await dataStore.findInterviewByRoomId(roomId);

  if (!interview) {
    return res.status(404).json({ error: 'Interview room not found' });
  }
  if (!canUserJoinVideoRoom(interview, req.user.id)) {
    return res.status(403).json({ error: 'You are not authorized to view messages in this room' });
  }

  const messages = await dataStore.listMessagesByRoom(roomId);
  return res.json({ messages });
}

export async function uploadChatImage(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const roomId = String(req.params.roomId || '').trim();
  const interview = await dataStore.findInterviewByRoomId(roomId);

  if (!interview || !canUserJoinVideoRoom(interview, req.user.id)) {
    return res.status(403).json({ error: 'Unauthorized room upload' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Please choose an image to upload' });
  }

  try {
    const uploaded = await saveUploadedFile(req.file, 'chat');
    return res.json({ imageUrl: uploaded.url });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
}

export async function postRoomMessage(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const roomId = String(req.params.roomId || '').trim();
  const interview = await dataStore.findInterviewByRoomId(roomId);

  if (!interview) {
    return res.status(404).json({ error: 'Interview room not found' });
  }
  if (!canUserJoinVideoRoom(interview, req.user.id)) {
    return res.status(403).json({ error: 'Unauthorized room access' });
  }

  let imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
  const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 2000) : '';

  if (req.file) {
    const uploaded = await saveUploadedFile(req.file, 'chat');
    imageUrl = uploaded.url;
  }

  if (!content && !imageUrl) {
    return res.status(400).json({ error: 'Message text or image is required' });
  }
  if (imageUrl && !isSafeMediaUrl(imageUrl)) {
    return res.status(400).json({ error: 'Invalid image URL' });
  }

  const messageType = content && imageUrl ? 'mixed' : imageUrl ? 'image' : 'text';
  const saved = await dataStore.createMessage({
    roomId,
    interviewId: interview.id,
    senderId: req.user.id,
    senderName: req.user.name,
    senderRole: req.user.role,
    content,
    imageUrl,
    messageType,
    deliveryStatus: 'delivered',
  });

  getIo()?.to(`room:${roomId}`).emit('chat:message', saved);
  return res.status(201).json({ message: saved });
}
