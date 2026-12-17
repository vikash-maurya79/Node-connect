import mongoose, { Schema, Document } from 'mongoose';

export interface IComment {
  id: string;
  postId: string;
  authorId: string;
  parentCommentId?: string | null;
  content: string;
  likes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CommentDocument extends Document, Omit<IComment, 'id'> {}

const CommentSchema = new Schema<CommentDocument>(
  {
    postId: { type: String, required: true, index: true },
    authorId: { type: String, required: true },
    parentCommentId: { type: String, default: null },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    likes: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const CommentModel =
  mongoose.models.Comment || mongoose.model<CommentDocument>('Comment', CommentSchema);
