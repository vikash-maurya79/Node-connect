import mongoose, { Schema, Document } from 'mongoose';

export type NotificationType =
  | 'interview_invite'
  | 'interview_response'
  | 'interview_starting'
  | 'community_comment'
  | 'community_like'
  | 'system';

export interface INotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDocument extends Document, Omit<INotification, 'id'> {}

const NotificationSchema = new Schema<NotificationDocument>(
  {
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: [
        'interview_invite',
        'interview_response',
        'interview_starting',
        'community_comment',
        'community_like',
        'system',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    link: { type: String, default: '/dashboard' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const NotificationModel =
  mongoose.models.Notification ||
  mongoose.model<NotificationDocument>('Notification', NotificationSchema);
