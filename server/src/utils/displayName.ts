// Placeholder names written when Clerk had no username/first name, or when
// the user document was missing at match time. Never show these if a real
// name or email prefix is available.
const PLACEHOLDERS = new Set(['user', 'player', 'guest', 'unknown player', '']);

export const resolveDisplayName = (
  username?: string | null,
  email?: string | null,
  userId?: string | null
): string => {
  const name = username?.trim();
  if (name && !PLACEHOLDERS.has(name.toLowerCase())) return name;
  const emailPrefix = email?.split('@')[0]?.trim();
  if (emailPrefix && !email?.endsWith('@guest.pitchguessfc.com')) return emailPrefix;
  return userId?.startsWith('guest_') ? 'Guest' : 'Player';
};
