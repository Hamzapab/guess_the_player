import mongoose, { Schema, Document } from 'mongoose';

export interface IReport extends Document {
  category: 'bug' | 'suggestion' | 'other';
  message: string;
  userId?: string;
  username?: string;
  isGuest: boolean;
  context: {
    page?: string;
    roomId?: string;
    userAgent?: string;
    language?: string;
    screen?: string;
  };
  status: 'new' | 'seen' | 'fixed';
  createdAt: Date;
}

const ReportSchema = new Schema<IReport>({
  category: { type: String, enum: ['bug', 'suggestion', 'other'], default: 'bug' },
  message: { type: String, required: true, maxlength: 2000 },
  userId: { type: String, index: true },
  username: { type: String },
  isGuest: { type: Boolean, default: false },
  context: {
    page: { type: String },
    roomId: { type: String },
    userAgent: { type: String },
    language: { type: String },
    screen: { type: String },
  },
  status: { type: String, enum: ['new', 'seen', 'fixed'], default: 'new', index: true },
}, { timestamps: true });

export const Report = mongoose.model<IReport>('Report', ReportSchema);
