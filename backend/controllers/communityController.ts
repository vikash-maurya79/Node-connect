import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { POST_CATEGORIES } from '../models/CommunityPost';
import { dataStore } from '../services/dataStore';
import { saveUploadedFile } from '../services/storageService';
import { getIo } from '../sockets/socketHandler';
import { filterCommunityPosts, sanitizeSafeUser } from '../utils/domain';

const createPostSchema = z.object({
  title: z.string().trim().min(4, 'Post title must be at least 4 characters').max(180),
  content: z.string().trim().min(10, 'Post description must be at least 10 characters').max(5000),
  category: z.enum(POST_CATEGORIES),
  company: z.string().trim().max(100).optional().default(''),
  jobRole: z.string().trim().max(100).optional().default(''),
  experienceLevel: z.string().trim().max(60).optional().default('Mid-Level'),
});

export async function listCommunityPosts(req: Request, res: Response) {
  const posts = await dataStore.listPosts();
  const filtered = filterCommunityPosts(posts, {
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    company: typeof req.query.company === 'string' ? req.query.company : undefined,
    jobRole: typeof req.query.jobRole === 'string' ? req.query.jobRole : undefined,
    experienceLevel: typeof req.query.experienceLevel === 'string' ? req.query.experienceLevel : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  });

  const users = await dataStore.listUsers();
  const userMap = new Map(users.map((u) => [u.id, sanitizeSafeUser(u)]));

  const enriched = filtered.map((post) => {
    const author = userMap.get(post.authorId);
    return {
      ...post,
      author: author
        ? {
            id: author.id,
            name: author.name,
            role: author.role,
            avatarUrl: author.avatarUrl,
            company: author.company,
            designation: author.designation,
          }
        : null,
    };
  });

  return res.json({ posts: enriched });
}

export async function getCompanyDirectory(_req: Request, res: Response) {
  const posts = await dataStore.listPosts();
  const counts = new Map<string, number>();
  for (const post of posts) {
    if (post.company.trim()) {
      const name = post.company.trim();
      counts.set(name, (counts.get(name) || 0) + 1);
    }
  }
  const companies = Array.from(counts.entries())
    .map(([name, postCount]) => ({ name, postCount }))
    .sort((a, b) => b.postCount - a.postCount);

  return res.json({ companies });
}

export async function createCommunityPost(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });

  const parsed = createPostSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid post data' });
  }

  let imageUrl = '';
  if (req.file) {
    try {
      const uploaded = await saveUploadedFile(req.file, 'community');
      imageUrl = uploaded.url;
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  }

  const created = await dataStore.createPost({
    authorId: req.user.id,
    title: parsed.data.title,
    content: parsed.data.content,
    category: parsed.data.category,
    company: parsed.data.company,
    jobRole: parsed.data.jobRole,
    experienceLevel: parsed.data.experienceLevel,
    imageUrl,
    likes: [],
    commentCount: 0,
  });

  const author = await dataStore.findUserById(req.user.id);
  const enriched = {
    ...created,
    author: author
      ? {
          id: author.id,
          name: author.name,
          role: author.role,
          avatarUrl: author.avatarUrl,
          company: author.company,
          designation: author.designation,
        }
      : null,
  };

  getIo()?.emit('community:post-created', enriched);
  return res.status(201).json({ post: enriched });
}

export async function toggleLikePost(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const post = await dataStore.findPostById(String(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const hasLiked = post.likes.includes(req.user.id);
  const likes = hasLiked
    ? post.likes.filter((uid) => uid !== req.user!.id)
    : [...post.likes, req.user.id];

  const updated = await dataStore.updatePost(post.id, { likes });

  if (!hasLiked && post.authorId !== req.user.id) {
    const notif = await dataStore.createNotification({
      userId: post.authorId,
      type: 'community_like',
      title: 'Post Liked',
      message: `${req.user.name} liked your post "${post.title}".`,
      link: '/community',
      isRead: false,
    });
    getIo()?.to(`user:${post.authorId}`).emit('notification:new', notif);
  }

  return res.json({ post: updated });
}

export async function deleteCommunityPost(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const post = await dataStore.findPostById(String(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ error: 'Only the author can delete this post' });
  }
  await dataStore.deletePost(post.id);
  return res.json({ ok: true });
}
