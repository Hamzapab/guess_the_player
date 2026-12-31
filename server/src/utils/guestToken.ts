import { createHmac, timingSafeEqual } from 'crypto';

// Guest tokens: HMAC-signed, no Clerk account needed.
// Format: guest.<base64url payload>.<base64url signature>
const PREFIX = 'guest.';
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const secret = () => process.env.CLERK_SECRET_KEY || 'dev-guest-secret';

const sign = (payloadB64: string) =>
  createHmac('sha256', secret()).update(payloadB64).digest('base64url');

export const createGuestToken = (guestId: string, username: string): string => {
  const payload = Buffer.from(
    JSON.stringify({ sub: guestId, username, exp: Date.now() + TTL_MS })
  ).toString('base64url');
  return `${PREFIX}${payload}.${sign(payload)}`;
};

export const verifyGuestToken = (
  token: string
): { userId: string; username: string } | null => {
  if (!token.startsWith(PREFIX)) return null;
  const [payload, signature] = token.slice(PREFIX.length).split('.');
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data.sub?.startsWith('guest_') || !data.exp || data.exp < Date.now()) {
      return null;
    }
    return { userId: data.sub, username: data.username || 'Guest' };
  } catch {
    return null;
  }
};
