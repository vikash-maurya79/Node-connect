import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNestedComments,
  canUserAccessInterview,
  canUserJoinVideoRoom,
  filterCommunityPosts,
  generateRoomId,
  isSafeMediaUrl,
  sanitizeSafeUser,
} from './domain';
import { IUser } from '../models/User';
import { IInterview } from '../models/Interview';
import { ICommunityPost } from '../models/CommunityPost';
import { IComment } from '../models/Comment';

test('generateRoomId generates formatted unique room IDs', () => {
  const id1 = generateRoomId();
  const id2 = generateRoomId();
  assert.match(id1, /^NC-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.notEqual(id1, id2);
});

test('sanitizeSafeUser strips password and reset token fields', () => {
  const user: IUser = {
    id: 'u1',
    name: 'Sarah Chen',
    email: 'sarah@example.com',
    password: 'hashed-secret-password',
    role: 'interviewer',
    avatarUrl: '',
    bio: '',
    skills: [],
    company: 'Stripe',
    designation: 'Director',
    experienceYears: 10,
    expertise: [],
    education: [],
    workExperience: [],
    resumeUrl: '',
    resumeName: '',
    resetPasswordToken: 'secret-reset-hash',
    resetPasswordExpires: 99999999,
    isOnline: true,
    lastSeen: '2026-01-01T00:00:00Z',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
  const safe = sanitizeSafeUser(user) as Record<string, unknown>;
  assert.equal(safe.password, undefined);
  assert.equal(safe.resetPasswordToken, undefined);
  assert.equal(safe.resetPasswordExpires, undefined);
  assert.equal(safe.email, 'sarah@example.com');
});

test('room authorization enforces participants and active statuses', () => {
  const scheduled: IInterview = {
    id: 'i1',
    title: 'Backend Round',
    description: 'System design',
    requiredSkills: ['Node.js'],
    date: '2026-12-20',
    time: '10:00',
    duration: 45,
    roomId: 'NC-1111-2222',
    interviewerId: 'u-host',
    intervieweeId: 'u-cand',
    company: 'Google',
    status: 'scheduled',
    createdAt: '',
    updatedAt: '',
  };

  assert.equal(canUserAccessInterview(scheduled, 'u-host'), true);
  assert.equal(canUserAccessInterview(scheduled, 'u-cand'), true);
  assert.equal(canUserAccessInterview(scheduled, 'u-stranger'), false);
  assert.equal(canUserJoinVideoRoom(scheduled, 'u-stranger'), false);

  const cancelled: IInterview = { ...scheduled, status: 'cancelled' };
  assert.equal(canUserJoinVideoRoom(cancelled, 'u-host'), false);
});

test('filterCommunityPosts filters by company, category, role, and search', () => {
  const posts: ICommunityPost[] = [
    {
      id: 'p1',
      authorId: 'u1',
      title: 'Google L4 Interview',
      content: 'Concurrency and graph algorithms',
      category: 'Interview Experience',
      company: 'Google',
      jobRole: 'Backend Engineer',
      experienceLevel: 'Mid-Level',
      likes: [],
      commentCount: 0,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'p2',
      authorId: 'u2',
      title: 'TCS Prime SQL Questions',
      content: 'Joins and normalization',
      category: 'Technical Interview Questions',
      company: 'TCS',
      jobRole: 'Systems Engineer',
      experienceLevel: 'Entry-Level',
      likes: [],
      commentCount: 0,
      createdAt: '',
      updatedAt: '',
    },
  ];

  assert.equal(filterCommunityPosts(posts, { company: 'Google' }).length, 1);
  assert.equal(filterCommunityPosts(posts, { category: 'Technical Interview Questions' }).length, 1);
  assert.equal(filterCommunityPosts(posts, { search: 'concurrency' }).length, 1);
  assert.equal(filterCommunityPosts(posts, { jobRole: 'systems' }).length, 1);
});

test('buildNestedComments structures parent comments and replies', () => {
  const users = new Map([
    [
      'u1',
      {
        id: 'u1',
        name: 'Alice',
        email: 'a@example.com',
        role: 'interviewer' as const,
        avatarUrl: '',
        bio: '',
        skills: [],
        company: 'Stripe',
        designation: 'EM',
        experienceYears: 8,
        expertise: [],
        education: [],
        workExperience: [],
        resumeUrl: '',
        resumeName: '',
        isOnline: true,
        lastSeen: '',
        createdAt: '',
        updatedAt: '',
      },
    ],
  ]);

  const comments: IComment[] = [
    {
      id: 'c1',
      postId: 'p1',
      authorId: 'u1',
      parentCommentId: null,
      content: 'Parent comment',
      likes: [],
      createdAt: '2026-01-01T10:00:00Z',
      updatedAt: '',
    },
    {
      id: 'c2',
      postId: 'p1',
      authorId: 'u1',
      parentCommentId: 'c1',
      content: 'Nested reply',
      likes: [],
      createdAt: '2026-01-01T10:05:00Z',
      updatedAt: '',
    },
  ];

  const tree = buildNestedComments(comments, users);
  assert.equal(tree.length, 1);
  assert.equal(tree[0].replies.length, 1);
  assert.equal(tree[0].replies[0].content, 'Nested reply');
});

test('isSafeMediaUrl blocks javascript and data schemes', () => {
  assert.equal(isSafeMediaUrl('/uploads/chat-123.png'), true);
  assert.equal(isSafeMediaUrl('https://res.cloudinary.com/demo/image/upload/v1/sample.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
});
