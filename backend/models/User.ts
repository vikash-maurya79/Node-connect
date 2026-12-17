import mongoose, { Schema, Document } from 'mongoose';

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

export interface IUser {
  id: string;
  name: string;
  email: string;
  password: string;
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
  resetPasswordToken?: string;
  resetPasswordExpires?: number;
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

const EducationSchema = new Schema<EducationItem>(
  {
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const WorkExperienceSchema = new Schema<WorkExperienceItem>(
  {
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    summary: { type: String, default: '', trim: true },
  },
  { _id: false }
);

export interface UserDocument extends Document, Omit<IUser, 'id'> {}

const UserSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['interviewer', 'interviewee'], required: true },
    avatarUrl: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 600 },
    skills: { type: [String], default: [] },
    company: { type: String, default: '', trim: true },
    designation: { type: String, default: '', trim: true },
    experienceYears: { type: Number, default: 0, min: 0, max: 60 },
    expertise: { type: [String], default: [] },
    education: { type: [EducationSchema], default: [] },
    workExperience: { type: [WorkExperienceSchema], default: [] },
    resumeUrl: { type: String, default: '' },
    resumeName: { type: String, default: '' },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Number },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model<UserDocument>('User', UserSchema);
