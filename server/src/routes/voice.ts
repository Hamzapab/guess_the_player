import express from 'express';
import mongoose from 'mongoose';
import VoiceNote from '../models/VoiceNote.js';
import Game from '../models/Game.js';
import { authMwr, AuthRequest } from '../middleware/authMwr.js';

const router = express.Router();

// GET /api/voice/:id — stream a voice note to a player of that game only.
router.get('/:id', authMwr, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Voice note not found.' });
    }

    const note = await VoiceNote.findById(id);
    if (!note) {
      return res.status(404).json({ message: 'Voice note not found or expired.' });
    }

    const clerkId = req.user?.clerkId;
    const game = await Game.findOne({ roomId: note.roomId }).select('players');
    if (!game || !clerkId || !game.players.includes(clerkId)) {
      return res.status(403).json({ message: 'Not a player in this game.' });
    }

    res.setHeader('Content-Type', note.mimeType);
    res.setHeader('Content-Length', note.data.length);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.send(note.data);
  } catch (error) {
    console.error('Error fetching voice note:', error);
    return res.status(500).json({ message: 'Failed to fetch voice note.' });
  }
});

export default router;
