import mongoose, { Schema, Document } from 'mongoose';

export interface IVoiceNote extends Document {
  roomId: string;
  playerId: string;
  mimeType: string;
  duration: number; // seconds
  data: Buffer;
  createdAt: Date;
}

const VoiceNoteSchema: Schema = new Schema({
  roomId: { type: String, required: true, index: true },
  playerId: { type: String, required: true },
  mimeType: { type: String, required: true },
  duration: { type: Number, required: true },
  data: { type: Buffer, required: true },
  // Voice notes are ephemeral: auto-delete after 7 days.
  createdAt: { type: Date, default: Date.now, expires: 7 * 24 * 60 * 60 },
});

export default mongoose.model<IVoiceNote>('VoiceNote', VoiceNoteSchema);
