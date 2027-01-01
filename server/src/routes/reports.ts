import { Router, Request, Response, NextFunction } from 'express';
import { verifyToken } from '@clerk/backend';
import { verifyGuestToken } from '../utils/guestToken.js';
import { Report } from '../models/Report.js';
import type { AuthRequest } from '../middleware/authMwr.js';

const router = Router();

// Simple in-memory rate limit: 5 reports per hour per user/IP.
const hits = new Map<string, number[]>();
const rateLimited = (key: string): boolean => {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (recent.length >= 5) return true;
  recent.push(now);
  hits.set(key, recent);
  return false;
};

// Optional auth: signed-in and guest users are identified, anonymous allowed.
const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    const guest = verifyGuestToken(token);
    if (guest) {
      req.user = { clerkId: guest.userId };
    } else {
      try {
        const payload = await verifyToken(token, {
          secretKey: process.env.CLERK_SECRET_KEY,
        });
        req.user = { clerkId: payload.sub };
      } catch {
        // Invalid token: treat as anonymous rather than rejecting the report.
      }
    }
  }
  next();
};

const notifyByEmail = async (report: InstanceType<typeof Report>) => {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.REPORT_NOTIFY_EMAIL;
  if (!apiKey || !to) return; // Email is optional; the DB record is the source of truth.
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.REPORT_FROM_EMAIL || 'PitchGuess FC <onboarding@resend.dev>',
        to,
        subject: `[PitchGuess] ${report.category} report from ${report.username || 'anonymous'}`,
        text: [
          report.message,
          '',
          `User: ${report.username || 'anonymous'} (${report.userId || 'no id'}${report.isGuest ? ', guest' : ''})`,
          `Page: ${report.context.page || '-'}`,
          `Room: ${report.context.roomId || '-'}`,
          `Device: ${report.context.userAgent || '-'}`,
          `Language: ${report.context.language || '-'}`,
        ].join('\n'),
      }),
    });
  } catch (err) {
    console.warn('Report email notification failed (report is saved):', err);
  }
};

// POST /api/reports
router.post('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { category, message, username, context } = req.body ?? {};
    const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 2000) : '';
    if (cleanMessage.length < 3) {
      return res.status(400).json({ message: 'Message is too short' });
    }
    const userId = req.user?.clerkId;
    if (rateLimited(userId || req.ip || 'unknown')) {
      return res.status(429).json({ message: 'Too many reports, try again later' });
    }

    const report = await Report.create({
      category: ['bug', 'suggestion', 'other'].includes(category) ? category : 'bug',
      message: cleanMessage,
      userId,
      username: typeof username === 'string' ? username.slice(0, 40) : undefined,
      isGuest: !!userId?.startsWith('guest_'),
      context: {
        page: typeof context?.page === 'string' ? context.page.slice(0, 200) : undefined,
        roomId: typeof context?.roomId === 'string' ? context.roomId.slice(0, 40) : undefined,
        userAgent: req.headers['user-agent']?.slice(0, 300),
        language: typeof context?.language === 'string' ? context.language.slice(0, 20) : undefined,
        screen: typeof context?.screen === 'string' ? context.screen.slice(0, 30) : undefined,
      },
    });

    void notifyByEmail(report);
    return res.status(201).json({ success: true, id: report._id });
  } catch (error) {
    console.error('Report create error:', error);
    return res.status(500).json({ message: 'Failed to save report' });
  }
});

// GET /api/reports — admin only, header: x-admin-token: $REPORT_ADMIN_TOKEN
router.get('/', async (req: Request, res: Response) => {
  const adminToken = process.env.REPORT_ADMIN_TOKEN;
  if (!adminToken || req.headers['x-admin-token'] !== adminToken) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const status = req.query.status as string | undefined;
  const reports = await Report.find(status ? { status: status as 'new' | 'seen' | 'fixed' } : {})
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.json({ success: true, reports });
});

export default router;
