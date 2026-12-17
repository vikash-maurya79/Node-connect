import mongoose, { Schema, Document } from 'mongoose';

export const POST_CATEGORIES = [
  'Interview Experience',
  'Company Reviews',
  'Technical Interview Questions',
  'HR Interview Questions',
  'Coding Questions',
  'Interview Tips',
  'Career Guidance',
  'General Discussion',
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export interface ICommunityPost {
  id: string;
  authorId: string;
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

export interface CommunityPostDocument extends Document, Omit<ICommunityPost, 'id'> {}

const CommunityPostSchema = new Schema<CommunityPostDocument>(
  {
    authorId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: POST_CATEGORIES, required: true },
    company: { type: String, default: '', trim: true, maxlength: 100 },
    jobRole: { type: String, default: '', trim: true, maxlength: 100 },
    experienceLevel: { type: String, default: 'Mid-Level', trim: true, maxlength: 60 },
    imageUrl: { type: String, default: '' },
    likes: { type: [String], default: [] },
    commentCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CommunityPostModel =
  mongoose.models.CommunityPost ||
  mongoose.model<CommunityPostDocument>('CommunityPost', CommunityPostSchema);
