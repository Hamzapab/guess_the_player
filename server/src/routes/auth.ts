import { Router } from 'express';
import { randomUUID } from 'crypto';
import { getMe } from '../controllers/authController.js';
import { authMwr } from '../middleware/authMwr.js';
import User from '../models/User.js';
import { createGuestToken } from '../utils/guestToken.js';

const router = Router();

router.get('/me', authMwr, getMe);

// POST /api/auth/guest — play without an account.
// Creates a lightweight user record so profiles/leaderboard work the same,
// and returns an HMAC-signed guest token (30 days).
router.post('/guest', async (req, res) => {
  try {
    const raw = typeof req.body?.username === 'string' ? req.body.username : '';
    const clean = raw.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 20);
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const username = clean ? `${clean}-${suffix}` : `Guest-${suffix}`;
    const guestId = `guest_${randomUUID()}`;
    const imageUrl = 'https://upload.wikimedia.org/wikipedia/commons/a/ac/Default_pfp.jpg';

    await User.create({
      clerkId: guestId,
      username,
      // Unique placeholder: the users collection has a unique index on email,
      // and multiple guests with email=null would collide (E11000).
      email: `${guestId}@guest.pitchguessfc.com`,
      imageUrl,
      stats: { wins: 0, losses: 0, totalGames: 0 },
    });

    return res.status(201).json({
      id: guestId,
      username,
      imageUrl,
      token: createGuestToken(guestId, username),
    });
  } catch (error) {
    console.error('Guest sign-in error:', error);
    return res.status(500).json({ message: 'Guest sign-in failed' });
  }
});

export default router;
