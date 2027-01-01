import { useAuth, useUser } from '@clerk/react';
import { useGuestStore } from '../store/guestStore';

/**
 * The current player, whether signed in with Clerk or playing as guest.
 */
export const useCurrentUser = () => {
  const { user, isSignedIn } = useUser();
  const guest = useGuestStore((state) => state.guest);

  if (isSignedIn && user) {
    return {
      id: user.id as string | undefined,
      username: user.username ?? user.fullName ?? undefined,
      imageUrl: user.imageUrl as string | undefined,
      isGuest: false,
    };
  }
  if (guest) {
    return {
      id: guest.id as string | undefined,
      username: guest.username as string | undefined,
      imageUrl: guest.imageUrl,
      isGuest: true,
    };
  }
  return { id: undefined, username: undefined, imageUrl: undefined, isGuest: false };
};

/**
 * API token for REST calls: Clerk JWT when signed in, guest token otherwise.
 */
export const useApiToken = () => {
  const { getToken, isSignedIn } = useAuth();
  const guest = useGuestStore((state) => state.guest);

  return async (): Promise<string | null> => {
    if (isSignedIn) return getToken();
    return guest?.token ?? null;
  };
};
