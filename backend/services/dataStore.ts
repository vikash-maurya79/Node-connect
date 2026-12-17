import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { isMongoConnected } from '../config/db';
import { CommentModel, IComment } from '../models/Comment';
import { CommunityPostModel, ICommunityPost } from '../models/CommunityPost';
import { IInterview, InterviewModel } from '../models/Interview';
import { IMessage, MessageModel } from '../models/Message';
import { INotification, NotificationModel } from '../models/Notification';
import { IUser, UserModel } from '../models/User';

interface LocalDbSchema {
  users: IUser[];
  interviews: IInterview[];
  messages: IMessage[];
  posts: ICommunityPost[];
  comments: IComment[];
  notifications: INotification[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'node-connect-db.json');

let memoryDb: LocalDbSchema | null = null;

function createSeedData(): LocalDbSchema {
  const now = new Date();
  const iso = (offsetMinutes: number) => new Date(now.getTime() + offsetMinutes * 60_000).toISOString();
  const demoPasswordHash = bcrypt.hashSync('DemoPass123!', 10);

  const interviewer1Id = 'user-interviewer-sarah';
  const interviewer2Id = 'user-interviewer-vikram';
  const interviewee1Id = 'user-interviewee-arjun';

  const users: IUser[] = [
    {
      id: interviewer1Id,
      name: 'Sarah Chen',
      email: 'sarah.chen@nodeconnect.dev',
      password: demoPasswordHash,
      role: 'interviewer',
      avatarUrl: '/src/assets/images/avatar_interviewer_1_1797481023879.jpg',
      bio: 'Director of Engineering focused on distributed systems, frontend platform architecture, and structured technical hiring.',
      skills: ['System Design', 'React', 'TypeScript', 'Distributed Systems', 'Engineering Leadership'],
      company: 'Stripe',
      designation: 'Director of Engineering',
      experienceYears: 11,
      expertise: ['Frontend Architecture', 'System Design', 'Technical Leadership'],
      education: [{ institution: 'UC Berkeley', degree: 'B.S. Computer Science', year: '2015' }],
      workExperience: [
        {
          company: 'Stripe',
          role: 'Director of Engineering',
          duration: '2021 - Present',
          summary: 'Leading developer productivity and checkout platform teams.',
        },
      ],
      resumeUrl: '',
      resumeName: '',
      isOnline: true,
      lastSeen: iso(0),
      createdAt: iso(-14400),
      updatedAt: iso(-60),
    },
    {
      id: interviewer2Id,
      name: 'Vikram Rao',
      email: 'vikram.rao@nodeconnect.dev',
      password: demoPasswordHash,
      role: 'interviewer',
      avatarUrl: '/src/assets/images/avatar_interviewer_2_1797481023917.jpg',
      bio: 'Principal Systems Architect mentoring backend and cloud engineers through realistic system design mock and hiring panels.',
      skills: ['Node.js', 'MongoDB', 'Kubernetes', 'Go', 'Microservices'],
      company: 'Google',
      designation: 'Principal Systems Architect',
      experienceYears: 13,
      expertise: ['Cloud Infrastructure', 'High-Throughput APIs', 'Database Internals'],
      education: [{ institution: 'IIT Madras', degree: 'M.Tech Computer Science', year: '2013' }],
      workExperience: [
        {
          company: 'Google',
          role: 'Principal Systems Architect',
          duration: '2019 - Present',
          summary: 'Designing global observability and low-latency RPC services.',
        },
      ],
      resumeUrl: '',
      resumeName: '',
      isOnline: false,
      lastSeen: iso(-35),
      createdAt: iso(-12000),
      updatedAt: iso(-120),
    },
    {
      id: interviewee1Id,
      name: 'Arjun Patel',
      email: 'arjun.patel@nodeconnect.dev',
      password: demoPasswordHash,
      role: 'interviewee',
      avatarUrl: '/src/assets/images/avatar_interviewee_1_1797481024669.jpg',
      bio: 'Full-stack software engineer with 3+ years building TypeScript, React, Node.js, and MongoDB web applications.',
      skills: ['React', 'Node.js', 'TypeScript', 'MongoDB', 'Express', 'WebRTC', 'Tailwind CSS'],
      company: 'FinStack Labs',
      designation: 'Software Engineer II',
      experienceYears: 3,
      expertise: ['Full-Stack Web', 'REST & WebSockets'],
      education: [{ institution: 'NIT Trichy', degree: 'B.Tech Computer Science', year: '2023' }],
      workExperience: [
        {
          company: 'FinStack Labs',
          role: 'Software Engineer II',
          duration: '2023 - Present',
          summary: 'Built real-time reconciliation dashboards and payment webhooks.',
        },
      ],
      resumeUrl: '',
      resumeName: 'Arjun_Patel_FullStack_Resume.pdf',
      isOnline: true,
      lastSeen: iso(0),
      createdAt: iso(-10000),
      updatedAt: iso(-30),
    },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const interviews: IInterview[] = [
    {
      id: 'int-101',
      title: 'Senior Full-Stack Engineer — Technical Round',
      description:
        'Live full-stack architecture and React state concurrency walkthrough followed by API design Q&A.',
      requiredSkills: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
      date: today,
      time: '15:00',
      duration: 45,
      roomId: 'NC-4821-STRP',
      interviewerId: interviewer1Id,
      intervieweeId: interviewee1Id,
      inviteEmail: 'arjun.patel@nodeconnect.dev',
      company: 'Stripe',
      status: 'scheduled',
      notes: 'Focus on real-time state sync and fault tolerance.',
      createdAt: iso(-1440),
      updatedAt: iso(-180),
    },
    {
      id: 'int-102',
      title: 'Distributed Backend Systems — Invitation',
      description:
        'Deep dive into rate limiting, database sharding, and WebSocket fanout architectures.',
      requiredSkills: ['Node.js', 'System Design', 'Redis', 'MongoDB'],
      date: tomorrow,
      time: '11:30',
      duration: 60,
      roomId: 'NC-9104-GOOG',
      interviewerId: interviewer2Id,
      intervieweeId: interviewee1Id,
      inviteEmail: 'arjun.patel@nodeconnect.dev',
      company: 'Google',
      status: 'pending',
      notes: '',
      createdAt: iso(-600),
      updatedAt: iso(-600),
    },
    {
      id: 'int-103',
      title: 'Frontend Performance & Accessibility Assessment',
      description:
        'Open mock & hiring evaluation covering Core Web Vitals, rendering pipelines, and ARIA patterns.',
      requiredSkills: ['React', 'Web Performance', 'TypeScript', 'CSS'],
      date: tomorrow,
      time: '16:00',
      duration: 45,
      roomId: 'NC-7732-OPEN',
      interviewerId: interviewer1Id,
      intervieweeId: null,
      inviteEmail: '',
      company: 'Stripe',
      status: 'open',
      notes: '',
      createdAt: iso(-400),
      updatedAt: iso(-400),
    },
    {
      id: 'int-104',
      title: 'MERN Stack Core Fundamentals — Screening',
      description: 'Completed initial screening covering Express middleware, JWT security, and React hooks.',
      requiredSkills: ['MongoDB', 'Express', 'React', 'Node.js'],
      date: new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10),
      time: '10:00',
      duration: 30,
      roomId: 'NC-3310-PAST',
      interviewerId: interviewer1Id,
      intervieweeId: interviewee1Id,
      inviteEmail: 'arjun.patel@nodeconnect.dev',
      company: 'Stripe',
      status: 'completed',
      notes: 'Strong fundamentals on event loop and schema indexing.',
      createdAt: iso(-4320),
      updatedAt: iso(-4200),
    },
  ];

  const messages: IMessage[] = [
    {
      id: 'msg-1',
      roomId: 'NC-4821-STRP',
      interviewId: 'int-101',
      senderId: interviewer1Id,
      senderName: 'Sarah Chen',
      senderRole: 'interviewer',
      content: 'Welcome to the interview room! Feel free to test your microphone and share any diagrams here.',
      imageUrl: '',
      messageType: 'text',
      deliveryStatus: 'read',
      createdAt: iso(-45),
      updatedAt: iso(-45),
    },
    {
      id: 'msg-2',
      roomId: 'NC-4821-STRP',
      interviewId: 'int-101',
      senderId: interviewee1Id,
      senderName: 'Arjun Patel',
      senderRole: 'interviewee',
      content: 'Thanks Sarah! Audio and camera are ready on my side.',
      imageUrl: '',
      messageType: 'text',
      deliveryStatus: 'read',
      createdAt: iso(-42),
      updatedAt: iso(-42),
    },
  ];

  const posts: ICommunityPost[] = [
    {
      id: 'post-1',
      authorId: interviewee1Id,
      title: 'Google L4 Backend Interview Experience — 4 Rounds Breakdown',
      content:
        'Just wrapped up my L4 loop at Google. Round 1 focused on graph traversal with state compression. Round 2 was concurrency in Go/Node.js around bounded worker pools. Round 3 was a system design deep dive on a distributed notification pipeline (idempotency keys + dead letter queues). Key takeaway: narrate trade-offs before writing code and clarify QPS constraints upfront.',
      category: 'Interview Experience',
      company: 'Google',
      jobRole: 'Software Engineer (L4)',
      experienceLevel: 'Mid-Level',
      imageUrl: '/src/assets/images/feature_community_collab_1797481024366.jpg',
      likes: [interviewer1Id, interviewer2Id],
      commentCount: 2,
      createdAt: iso(-2880),
      updatedAt: iso(-2880),
    },
    {
      id: 'post-2',
      authorId: interviewer1Id,
      title: 'What I Actually Look For in Senior Frontend System Design Rounds',
      content:
        'When interviewing at Stripe, I care far less about memorized buzzwords and much more about state boundaries, failure recovery, optimistic UI rollback, and keyboard accessibility. Always explain how you would measure latency in production and handle partial API degradation.',
      category: 'Interview Tips',
      company: 'Stripe',
      jobRole: 'Senior Frontend Engineer',
      experienceLevel: 'Senior',
      imageUrl: '',
      likes: [interviewee1Id, interviewer2Id],
      commentCount: 1,
      createdAt: iso(-2000),
      updatedAt: iso(-2000),
    },
    {
      id: 'post-3',
      authorId: interviewee1Id,
      title: 'Amazon SDE-2 Coding & Leadership Principles Experience',
      content:
        'Every technical round started with 15 minutes of Leadership Principles (Ownership and Dive Deep). For coding, I got an LRU cache variation with TTL expiration and a tree serialization problem. Prepare 6 concrete STAR stories with measurable metrics.',
      category: 'Interview Experience',
      company: 'Amazon',
      jobRole: 'SDE II',
      experienceLevel: 'Mid-Level',
      imageUrl: '',
      likes: [interviewer2Id],
      commentCount: 0,
      createdAt: iso(-1500),
      updatedAt: iso(-1500),
    },
    {
      id: 'post-4',
      authorId: interviewer2Id,
      title: 'TCS Digital & Prime Technical Interview Questions 2026',
      content:
        'Candidates interviewing for TCS Prime should expect strong coverage of SQL joins/indexing, REST API idempotency, OOP design patterns, and 2 medium array/string coding questions. Be ready to explain every project listed on your resume end-to-end.',
      category: 'Technical Interview Questions',
      company: 'TCS',
      jobRole: 'Systems Engineer Prime',
      experienceLevel: 'Entry-Level',
      imageUrl: '',
      likes: [interviewee1Id],
      commentCount: 0,
      createdAt: iso(-1100),
      updatedAt: iso(-1100),
    },
    {
      id: 'post-5',
      authorId: interviewee1Id,
      title: 'Microsoft & Infosys Culture + Interview Process Comparison',
      content:
        'Infosys Specialist Programmer emphasized dynamic programming and clean OOP code during the 3-hour assessment, followed by a practical project defense. Microsoft focused heavily on collaborative debugging and API contract design.',
      category: 'Company Reviews',
      company: 'Microsoft',
      jobRole: 'Software Engineer',
      experienceLevel: 'Mid-Level',
      imageUrl: '',
      likes: [],
      commentCount: 0,
      createdAt: iso(-720),
      updatedAt: iso(-720),
    },
    {
      id: 'post-6',
      authorId: interviewer1Id,
      title: 'Infosys Specialist Programmer — Coding Patterns to Master',
      content:
        'Focus on sliding window, monotonic stack, binary search on answer space, and BFS shortest path. Writing clean helper functions with clear edge-case handling sets candidates apart immediately.',
      category: 'Coding Questions',
      company: 'Infosys',
      jobRole: 'Specialist Programmer',
      experienceLevel: 'Entry-Level',
      imageUrl: '',
      likes: [interviewee1Id],
      commentCount: 0,
      createdAt: iso(-300),
      updatedAt: iso(-300),
    },
  ];

  const comments: IComment[] = [
    {
      id: 'cmt-1',
      postId: 'post-1',
      authorId: interviewer2Id,
      parentCommentId: null,
      content: 'Great breakdown! Did they ask you to estimate storage bandwidth for the dead-letter queue?',
      likes: [interviewee1Id],
      createdAt: iso(-2500),
      updatedAt: iso(-2500),
    },
    {
      id: 'cmt-2',
      postId: 'post-1',
      authorId: interviewee1Id,
      parentCommentId: 'cmt-1',
      content: 'Yes! We calculated 7-day retention payload sizes and discussed exponential backoff with jitter.',
      likes: [interviewer2Id],
      createdAt: iso(-2400),
      updatedAt: iso(-2400),
    },
    {
      id: 'cmt-3',
      postId: 'post-2',
      authorId: interviewee1Id,
      parentCommentId: null,
      content: 'Focusing on optimistic UI rollback really helped me in my last panel. Thanks for sharing!',
      likes: [interviewer1Id],
      createdAt: iso(-1800),
      updatedAt: iso(-1800),
    },
  ];

  const notifications: INotification[] = [
    {
      id: 'notif-1',
      userId: interviewee1Id,
      type: 'interview_invite',
      title: 'New Interview Invitation',
      message: 'Vikram Rao invited you to "Distributed Backend Systems — Invitation" at Google.',
      link: '/interviews',
      isRead: false,
      createdAt: iso(-600),
      updatedAt: iso(-600),
    },
    {
      id: 'notif-2',
      userId: interviewer1Id,
      type: 'community_comment',
      title: 'New Comment on Your Post',
      message: 'Arjun Patel commented on "What I Actually Look For in Senior Frontend System Design Rounds".',
      link: '/community',
      isRead: false,
      createdAt: iso(-1800),
      updatedAt: iso(-1800),
    },
  ];

  return { users, interviews, messages, posts, comments, notifications };
}

function loadLocalDb(): LocalDbSchema {
  if (memoryDb) return memoryDb;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      memoryDb = JSON.parse(raw) as LocalDbSchema;
      return memoryDb;
    } catch {
      // Corrupt file -> regenerate seed
    }
  }

  memoryDb = createSeedData();
  persistLocalDb();
  return memoryDb;
}

function persistLocalDb(): void {
  if (!memoryDb) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryDb, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function docToPlain<T extends { id: string }>(doc: unknown): T {
  const obj = typeof (doc as { toObject?: () => Record<string, unknown> }).toObject === 'function'
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : (doc as Record<string, unknown>);
  const id = String(obj._id || obj.id);
  const { _id: _ignore, __v: _v, ...rest } = obj;
  return { ...rest, id } as unknown as T;
}

export const dataStore = {
  // USERS
  async findUserByEmail(email: string): Promise<IUser | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({ email: normalized });
      return doc ? docToPlain<IUser>(doc) : null;
    }
    const db = loadLocalDb();
    return db.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<IUser | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findById(id).catch(() => null);
      return doc ? docToPlain<IUser>(doc) : null;
    }
    const db = loadLocalDb();
    return db.users.find((u) => u.id === id) || null;
  },

  async findUserByResetToken(tokenHash: string): Promise<IUser | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { $gt: Date.now() },
      });
      return doc ? docToPlain<IUser>(doc) : null;
    }
    const db = loadLocalDb();
    return (
      db.users.find(
        (u) =>
          u.resetPasswordToken === tokenHash &&
          typeof u.resetPasswordExpires === 'number' &&
          u.resetPasswordExpires > Date.now()
      ) || null
    );
  },

  async listUsers(role?: 'interviewer' | 'interviewee'): Promise<IUser[]> {
    if (isMongoConnected()) {
      const docs = await UserModel.find(role ? { role } : {}).sort({ createdAt: -1 });
      return docs.map((d) => docToPlain<IUser>(d));
    }
    const db = loadLocalDb();
    return role ? db.users.filter((u) => u.role === role) : [...db.users];
  },

  async createUser(input: Omit<IUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<IUser> {
    if (isMongoConnected()) {
      const doc = await UserModel.create(input);
      return docToPlain<IUser>(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const user: IUser = {
      ...input,
      id: `user-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    persistLocalDb();
    return user;
  },

  async updateUser(id: string, patch: Partial<IUser>): Promise<IUser | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).catch(() => null);
      return doc ? docToPlain<IUser>(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    db.users[idx] = {
      ...db.users[idx],
      ...patch,
      id: db.users[idx].id,
      updatedAt: new Date().toISOString(),
    };
    persistLocalDb();
    return db.users[idx];
  },

  // INTERVIEWS
  async listInterviews(): Promise<IInterview[]> {
    if (isMongoConnected()) {
      const docs = await InterviewModel.find({}).sort({ date: 1, time: 1 });
      return docs.map((d) => docToPlain<IInterview>(d));
    }
    const db = loadLocalDb();
    return [...db.interviews].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  },

  async findInterviewById(id: string): Promise<IInterview | null> {
    if (isMongoConnected()) {
      const doc = await InterviewModel.findById(id).catch(() => null);
      return doc ? docToPlain<IInterview>(doc) : null;
    }
    const db = loadLocalDb();
    return db.interviews.find((i) => i.id === id) || null;
  },

  async findInterviewByRoomId(roomId: string): Promise<IInterview | null> {
    if (isMongoConnected()) {
      const doc = await InterviewModel.findOne({ roomId });
      return doc ? docToPlain<IInterview>(doc) : null;
    }
    const db = loadLocalDb();
    return db.interviews.find((i) => i.roomId === roomId) || null;
  },

  async createInterview(input: Omit<IInterview, 'id' | 'createdAt' | 'updatedAt'>): Promise<IInterview> {
    if (isMongoConnected()) {
      const doc = await InterviewModel.create(input);
      return docToPlain<IInterview>(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const interview: IInterview = {
      ...input,
      id: `int-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    db.interviews.push(interview);
    persistLocalDb();
    return interview;
  },

  async updateInterview(id: string, patch: Partial<IInterview>): Promise<IInterview | null> {
    if (isMongoConnected()) {
      const doc = await InterviewModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).catch(() => null);
      return doc ? docToPlain<IInterview>(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.interviews.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    db.interviews[idx] = {
      ...db.interviews[idx],
      ...patch,
      id: db.interviews[idx].id,
      updatedAt: new Date().toISOString(),
    };
    persistLocalDb();
    return db.interviews[idx];
  },

  async deleteInterview(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await InterviewModel.findByIdAndDelete(id).catch(() => null);
      return Boolean(res);
    }
    const db = loadLocalDb();
    const before = db.interviews.length;
    db.interviews = db.interviews.filter((i) => i.id !== id);
    persistLocalDb();
    return db.interviews.length < before;
  },

  // MESSAGES
  async listMessagesByRoom(roomId: string): Promise<IMessage[]> {
    if (isMongoConnected()) {
      const docs = await MessageModel.find({ roomId }).sort({ createdAt: 1 });
      return docs.map((d) => docToPlain<IMessage>(d));
    }
    const db = loadLocalDb();
    return db.messages
      .filter((m) => m.roomId === roomId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async createMessage(input: Omit<IMessage, 'id' | 'createdAt' | 'updatedAt'>): Promise<IMessage> {
    if (isMongoConnected()) {
      const doc = await MessageModel.create(input);
      return docToPlain<IMessage>(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const msg: IMessage = {
      ...input,
      id: `msg-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
    };
    db.messages.push(msg);
    persistLocalDb();
    return msg;
  },

  // COMMUNITY POSTS
  async listPosts(): Promise<ICommunityPost[]> {
    if (isMongoConnected()) {
      const docs = await CommunityPostModel.find({}).sort({ createdAt: -1 });
      return docs.map((d) => docToPlain<ICommunityPost>(d));
    }
    const db = loadLocalDb();
    return [...db.posts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async findPostById(id: string): Promise<ICommunityPost | null> {
    if (isMongoConnected()) {
      const doc = await CommunityPostModel.findById(id).catch(() => null);
      return doc ? docToPlain<ICommunityPost>(doc) : null;
    }
    const db = loadLocalDb();
    return db.posts.find((p) => p.id === id) || null;
  },

  async createPost(input: Omit<ICommunityPost, 'id' | 'createdAt' | 'updatedAt'>): Promise<ICommunityPost> {
    if (isMongoConnected()) {
      const doc = await CommunityPostModel.create(input);
      return docToPlain<ICommunityPost>(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const post: ICommunityPost = {
      ...input,
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    db.posts.unshift(post);
    persistLocalDb();
    return post;
  },

  async updatePost(id: string, patch: Partial<ICommunityPost>): Promise<ICommunityPost | null> {
    if (isMongoConnected()) {
      const doc = await CommunityPostModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).catch(() => null);
      return doc ? docToPlain<ICommunityPost>(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.posts.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    db.posts[idx] = {
      ...db.posts[idx],
      ...patch,
      id: db.posts[idx].id,
      updatedAt: new Date().toISOString(),
    };
    persistLocalDb();
    return db.posts[idx];
  },

  async deletePost(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await CommunityPostModel.findByIdAndDelete(id).catch(() => null);
      await CommentModel.deleteMany({ postId: id });
      return Boolean(res);
    }
    const db = loadLocalDb();
    const before = db.posts.length;
    db.posts = db.posts.filter((p) => p.id !== id);
    db.comments = db.comments.filter((c) => c.postId !== id);
    persistLocalDb();
    return db.posts.length < before;
  },

  // COMMENTS
  async listCommentsByPost(postId: string): Promise<IComment[]> {
    if (isMongoConnected()) {
      const docs = await CommentModel.find({ postId }).sort({ createdAt: 1 });
      return docs.map((d) => docToPlain<IComment>(d));
    }
    const db = loadLocalDb();
    return db.comments.filter((c) => c.postId === postId);
  },

  async findCommentById(id: string): Promise<IComment | null> {
    if (isMongoConnected()) {
      const doc = await CommentModel.findById(id).catch(() => null);
      return doc ? docToPlain<IComment>(doc) : null;
    }
    const db = loadLocalDb();
    return db.comments.find((c) => c.id === id) || null;
  },

  async createComment(input: Omit<IComment, 'id' | 'createdAt' | 'updatedAt'>): Promise<IComment> {
    if (isMongoConnected()) {
      const doc = await CommentModel.create(input);
      await CommunityPostModel.findByIdAndUpdate(input.postId, { $inc: { commentCount: 1 } }).catch(() => null);
      return docToPlain<IComment>(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const comment: IComment = {
      ...input,
      id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    db.comments.push(comment);
    const postIdx = db.posts.findIndex((p) => p.id === input.postId);
    if (postIdx !== -1) {
      db.posts[postIdx].commentCount += 1;
    }
    persistLocalDb();
    return comment;
  },

  async updateComment(id: string, patch: Partial<IComment>): Promise<IComment | null> {
    if (isMongoConnected()) {
      const doc = await CommentModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).catch(() => null);
      return doc ? docToPlain<IComment>(doc) : null;
    }
    const db = loadLocalDb();
    const idx = db.comments.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    db.comments[idx] = {
      ...db.comments[idx],
      ...patch,
      id: db.comments[idx].id,
      updatedAt: new Date().toISOString(),
    };
    persistLocalDb();
    return db.comments[idx];
  },

  // NOTIFICATIONS
  async listNotificationsByUser(userId: string): Promise<INotification[]> {
    if (isMongoConnected()) {
      const docs = await NotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(30);
      return docs.map((d) => docToPlain<INotification>(d));
    }
    const db = loadLocalDb();
    return db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 30);
  },

  async createNotification(
    input: Omit<INotification, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<INotification> {
    if (isMongoConnected()) {
      const doc = await NotificationModel.create(input);
      return docToPlain<INotification>(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const notif: INotification = {
      ...input,
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    db.notifications.unshift(notif);
    persistLocalDb();
    return notif;
  },

  async markNotificationRead(id: string, userId: string): Promise<boolean> {
    if (isMongoConnected()) {
      const doc = await NotificationModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: { isRead: true } }
      ).catch(() => null);
      return Boolean(doc);
    }
    const db = loadLocalDb();
    const item = db.notifications.find((n) => n.id === id && n.userId === userId);
    if (!item) return false;
    item.isRead = true;
    item.updatedAt = new Date().toISOString();
    persistLocalDb();
    return true;
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (isMongoConnected()) {
      await NotificationModel.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
      return;
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    for (const n of db.notifications) {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        n.updatedAt = now;
      }
    }
    persistLocalDb();
  },
};
