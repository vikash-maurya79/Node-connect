import mongoose, { Schema, Document } from 'mongoose';

export type InterviewStatus =
  | 'open'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface IInterview {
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
  createdAt: string;
  updatedAt: string;
}

export interface InterviewDocument extends Document, Omit<IInterview, 'id'> {}

const InterviewSchema = new Schema<InterviewDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    requiredSkills: { type: [String], default: [] },
    date: { type: String, required: true },
    time: { type: String, required: true },
    duration: { type: Number, required: true, min: 15, max: 240 },
    roomId: { type: String, required: true, unique: true, trim: true },
    interviewerId: { type: String, required: true, index: true },
    intervieweeId: { type: String, default: null, index: true },
    inviteEmail: { type: String, default: '' },
    company: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['open', 'pending', 'accepted', 'rejected', 'scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'open',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const InterviewModel =
  mongoose.models.Interview || mongoose.model<InterviewDocument>('Interview', InterviewSchema);
