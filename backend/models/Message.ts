import mongoose, { Schema, Document } from 'mongoose';
import { UserRole } from './User';

export interface IMessage {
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
  updatedAt: string;
}

export interface MessageDocument extends Document, Omit<IMessage, 'id'> {}

const MessageSchema = new Schema<MessageDocument>(
  {
    roomId: { type: String, required: true, index: true },
    interviewId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, enum: ['interviewer', 'interviewee'], required: true },
    content: { type: String, default: '', maxlength: 2000 },
    imageUrl: { type: String, default: '' },
    messageType: { type: String, enum: ['text', 'image', 'mixed'], default: 'text' },
    deliveryStatus: { type: String, enum: ['sent', 'delivered', 'read'], default: 'delivered' },
  },
  { timestamps: true }
);

export const MessageModel =
  mongoose.models.Message || mongoose.model<MessageDocument>('Message', MessageSchema);
