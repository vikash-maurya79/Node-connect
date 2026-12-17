export type UserRole = 'interviewer' | 'interviewee';

export interface EducationItem {
  institution: string;
  degree: string;
  year: string;
}

export interface WorkExperienceItem {
  company: string;
  role: string;
  duration: string;
  summary: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  bio: string;
  skills: string[];
  company: string;
  designation: string;
  experienceYears: number;
  expertise: string[];
  education: EducationItem[];
  workExperience: WorkExperienceItem[];
  resumeUrl: string;
  resumeName: string;
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

export type InterviewStatus =
  | 'open'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Interview {
  id: string;
  title: string;
  description: string;
  requiredSkills: string[];
  date: string;
  time: string;
  duration: number;
  roomId: string;
  interviewerId: string;
  intervieweeId?: string | null;
  inviteEmail?: string;
  company: string;
  status: InterviewStatus;
  notes?: string;
  interviewer?: User | null;
  interviewee?: User | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  interviewId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  imageUrl?: string;
  messageType: 'text' | 'image' | 'mixed';
  deliveryStatus: 'sent' | 'delivered' | 'read';
  createdAt: string;
  clientTempId?: string;
}

export type PostCategory =
  | 'Interview Experience'
  | 'Company Reviews'
  | 'Technical Interview Questions'
  | 'HR Interview Questions'
  | 'Coding Questions'
  | 'Interview Tips'
  | 'Career Guidance'
  | 'General Discussion';

export interface PostAuthor {
  id: string;
  name: string;
  role: UserRole;
  avatarUrl: string;
  company: string;
  designation: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  author?: PostAuthor | null;
  title: string;
  content: string;
  category: PostCategory;
  company: string;
  jobRole: string;
  experienceLevel: string;
  imageUrl?: string;
  likes: string[];
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  parentCommentId?: string | null;
  content: string;
  likes: string[];
  author: PostAuthor | null;
  replies: PostComment[];
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type:
    | 'interview_invite'
    | 'interview_response'
    | 'interview_starting'
    | 'community_comment'
    | 'community_like'
    | 'system';
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}
