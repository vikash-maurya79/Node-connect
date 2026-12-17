import crypto from 'crypto';
import { IComment } from '../models/Comment';
import { ICommunityPost } from '../models/CommunityPost';
import { IInterview } from '../models/Interview';
import { IUser } from '../models/User';

export type PublicUser = Omit<IUser, 'password' | 'resetPasswordToken' | 'resetPasswordExpires'>;

export function sanitizeSafeUser(user: IUser): PublicUser {
  const { password: _pw, resetPasswordToken: _rt, resetPasswordExpires: _re, ...safe } = user;
  return safe;
}

export function generateRoomId(): string {
  const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `NC-${part1}-${part2}`;
}

export function canUserAccessInterview(interview: IInterview, userId: string): boolean {
  if (interview.interviewerId === userId) return true;
  if (interview.intervieweeId === userId) return true;
  // Open opportunities can be viewed/joined once accepted or if open
  if (!interview.intervieweeId && interview.status === 'open') return true;
  return false;
}

export function canUserJoinVideoRoom(interview: IInterview, userId: string): boolean {
  if (interview.status === 'cancelled' || interview.status === 'rejected') return false;
  if (interview.interviewerId === userId) return true;
  if (interview.intervieweeId === userId) return true;
  if (!interview.intervieweeId && (interview.status === 'open' || interview.status === 'scheduled')) return true;
  return false;
}

export interface CommunityFilterParams {
  category?: string;
  company?: string;
  jobRole?: string;
  experienceLevel?: string;
  search?: string;
}

export function filterCommunityPosts(posts: ICommunityPost[], filters: CommunityFilterParams): ICommunityPost[] {
  const cat = filters.category?.trim();
  const comp = filters.company?.trim().toLowerCase();
  const role = filters.jobRole?.trim().toLowerCase();
  const exp = filters.experienceLevel?.trim().toLowerCase();
  const q = filters.search?.trim().toLowerCase();

  return posts.filter((post) => {
    if (cat && cat !== 'All' && post.category !== cat) return false;
    if (comp && comp !== 'all' && post.company.toLowerCase() !== comp) return false;
    if (role && !post.jobRole.toLowerCase().includes(role)) return false;
    if (exp && exp !== 'all' && post.experienceLevel.toLowerCase() !== exp) return false;
    if (q) {
      const hay = `${post.title} ${post.content} ${post.company} ${post.jobRole} ${post.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface CommentWithAuthor extends IComment {
  author: Pick<PublicUser, 'id' | 'name' | 'role' | 'avatarUrl' | 'company' | 'designation'> | null;
  replies: CommentWithAuthor[];
}

export function buildNestedComments(
  comments: IComment[],
  usersById: Map<string, PublicUser>
): CommentWithAuthor[] {
  const nodes = new Map<string, CommentWithAuthor>();

  for (const c of comments) {
    const author = usersById.get(c.authorId);
    nodes.set(c.id, {
      ...c,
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
      replies: [],
    });
  }

  const roots: CommentWithAuthor[] = [];
  for (const node of nodes.values()) {
    if (node.parentCommentId && nodes.has(node.parentCommentId)) {
      nodes.get(node.parentCommentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  roots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  for (const root of roots) {
    root.replies.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }
  return roots;
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
