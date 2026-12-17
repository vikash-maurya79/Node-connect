import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { dataStore } from '../services/dataStore';
import { getIo } from '../sockets/socketHandler';
import { buildNestedComments, sanitizeSafeUser } from '../utils/domain';

const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
  parentCommentId: z.string().trim().optional().nullable(),
});

export async function listPostComments(req: Request, res: Response) {
  const postId = String(req.params.postId);
  const post = await dataStore.findPostById(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const comments = await dataStore.listCommentsByPost(postId);
  const users = await dataStore.listUsers();
  const userMap = new Map(users.map((u) => [u.id, sanitizeSafeUser(u)]));

  const nested = buildNestedComments(comments, userMap);
  return res.json({ comments: nested });
}

export async function createComment(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const postId = String(req.params.postId);
  const post = await dataStore.findPostById(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const parsed = createCommentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid comment' });
  }

  const created = await dataStore.createComment({
    postId,
    authorId: req.user.id,
    parentCommentId: parsed.data.parentCommentId || null,
    content: parsed.data.content,
    likes: [],
  });

  if (post.authorId !== req.user.id) {
    const notif = await dataStore.createNotification({
      userId: post.authorId,
      type: 'community_comment',
      title: 'New Comment on Your Post',
      message: `${req.user.name} replied on "${post.title}".`,
      link: '/community',
      isRead: false,
    });
    getIo()?.to(`user:${post.authorId}`).emit('notification:new', notif);
  }

  const comments = await dataStore.listCommentsByPost(postId);
  const users = await dataStore.listUsers();
  const userMap = new Map(users.map((u) => [u.id, sanitizeSafeUser(u)]));
  const nested = buildNestedComments(comments, userMap);

  return res.status(201).json({ comment: created, comments: nested });
}

export async function toggleLikeComment(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const commentId = String(req.params.commentId);
  const comment = await dataStore.findCommentById(commentId);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  const hasLiked = comment.likes.includes(req.user.id);
  const likes = hasLiked
    ? comment.likes.filter((uid) => uid !== req.user!.id)
    : [...comment.likes, req.user.id];

  const updated = await dataStore.updateComment(comment.id, { likes });
  return res.json({ comment: updated });
}
