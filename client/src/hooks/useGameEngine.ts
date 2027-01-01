import { trackEvent } from '../utils/analytics';
import { useEffect, useRef } from 'react';
import { useSocketStore } from '../store/socketStore';
import { useGameStore } from '../store/useGameStore';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

const TURN_DURATION = 40;

export const useGameEngine = () => {
  // 1. Grab the active socket and the state updater function
  const socket = useSocketStore((state) => state.socket);
 // console.log('[useGameEngine] render — socket is:', socket);
  const setRoomState = useGameStore((state) => state.setRoomState);
  const { t } = useTranslation();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = () => {
    // console.log('[useGameEngine] startCountdown called');
    if (intervalRef.current) clearInterval(intervalRef.current);

    setRoomState({ secondsLeft: TURN_DURATION, isAskingPhase: true });
    // console.log('[useGameEngine] startCountdown -> setRoomState secondsLeft:', TURN_DURATION, 'isAskingPhase: true');

    intervalRef.current = setInterval(() => {
      const current = useGameStore.getState().secondsLeft;
      if (current <= 0) return;
      setRoomState({ secondsLeft: current - 1 });
    }, 1000);
  };

  const stopCountdown = () => {
    // console.log('[useGameEngine] stopCountdown called');
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    setRoomState({ isAskingPhase: false });
    // console.log('[useGameEngine] stopCountdown -> setRoomState isAskingPhase: false');
  };

  useEffect(() => {
    // console.log('[useGameEngine] useEffect fired. socket present?', !!socket);

    // Not connected -> close
    if (!socket) {
      // console.log('[useGameEngine] no socket, skipping listeners');
      return;
    }

    // --- THE LISTENERS ---

    // 1. You successfully joined the lobby
    socket.on('room_joined', (data) => {
      // console.log('[useGameEngine] room_joined received:', data);
      setRoomState({ roomId: data.roomId, status: 'waiting' });
      // console.log('[useGameEngine] room_joined -> setRoomState roomId/status done');
    });

    // 2. Both players are in! The match begins.
    socket.on('game_start_signal', (data) => {
      // console.log('[useGameEngine] game_start_signal received:', data);
      // console.log('[useGameEngine] game_start_signal data.players:', data.players);

      // Start timer
      setRoomState({
        status: data.status,
        currentTurn: data.currentTurn,
        isOpponentDisconnected: false,
        lives: data.lives,
        players: data.players,
        ...(Array.isArray(data.history) ? { history: data.history } : {}),
      });
      // console.log('[useGameEngine] game_start_signal -> setRoomState called with players:', data.players);

      startCountdown(); // game begins in "ask" phase

      // Ask the server for the secret card
      // console.log('[useGameEngine] game_start_signal -> emitting get_my_target_card for roomId:', data.roomId);
      socket.emit('get_my_target_card', { roomId: data.roomId });
    });

    // 3. The server hands target card
    socket.on('your_target_card', (data) => {
      // console.log('[useGameEngine] your_target_card received:', data);
      setRoomState({ myTargetCard: data.targetCard });
      // console.log('[useGameEngine] your_target_card -> setRoomState myTargetCard done');
    });

    // 4. Question
    socket.on('question_received', (data) => {
      // console.log('[useGameEngine] question_received received:', data);
      stopCountdown();
      useGameStore.setState((state) => ({
        history: [...state.history, data.question],
      }));
      // console.log('[useGameEngine] question_received -> history appended, new length:', useGameStore.getState().history.length);
    });

    // 5. YES/NO, or missed a final guess & turn change
    socket.on('turn_resolved', (data) => {
      // console.log('[useGameEngine] turn_resolved received:', data);
      setRoomState({
        history: data.history,
        currentTurn: data.newTurn,
        lives: data.lives,
      });
      // console.log('[useGameEngine] turn_resolved -> setRoomState currentTurn/lives done');
      startCountdown();
    });

    // 6. The Grand Finale! Someone won or ran out of lives.
    socket.on('game_over', (data) => {
      // Quitter already navigated home: don't resurrect the finished room.
      if (!window.location.pathname.startsWith('/game/')) return;
      trackEvent('game_finished', { reason: data.reason || 'guess' });
      stopCountdown();
      setRoomState({
        status: 'finished',
        winnerId: data.winnerId,
        history: data.history,
        isOpponentDisconnected: false,
        lives: data.lives,
      });
      // console.log('[useGameEngine] game_over -> setRoomState finished done');

      // Special alert for abandonment
      if (data.reason === 'opponent_abandoned') {
        toast.success(t("gameOver.quitWin"));
      }
    });

    // 6.5 Search timed out
    socket.on('room_timeout', () => {
      // console.log('[useGameEngine] room_timeout received');
      setRoomState({ gameCancled: true });
      // console.log('[useGameEngine] room_timeout -> setRoomState gameCancled: true');
      // Special alert for abandonment
      // alert("No Player Join");
    });

    // 7. Security or Logic Errors
    socket.on('error', (data) => {
      console.error('[useGameEngine] error received:', data.message);
      console.error('Game Error:', data.message);
      //TO DO Replace this alert with a proper UI toast notification library later!
      toast.error(data.message);
    });

    // 8. Opponent dropped connection
    socket.on('opponent_disconnected', (data) => {
      console.warn('[useGameEngine] opponent_disconnected received:', data.message);
      console.warn('Opponent disconnected:', data.message);
      // Update state so the UI can show a warning overlay/banner
      setRoomState({ isOpponentDisconnected: true });
      // console.log('[useGameEngine] opponent_disconnected -> setRoomState isOpponentDisconnected: true');
    });

    // 9. Opponent made it back in time
    socket.on('opponent_reconnected', (data) => {
      // console.log('[useGameEngine] opponent_reconnected received:', data.message);
      console.info('Opponent reconnected:', data.message);
      // Clear the warning from the UI
      setRoomState({ isOpponentDisconnected: false });
      // console.log('[useGameEngine] opponent_reconnected -> setRoomState isOpponentDisconnected: false');
    });

    // ---  THE CLEANUP ---
    // If the user navigates away from the game page, React unmounts this hook.
    //  turn off the listeners so they don't double-fire if the user comes back.
    return () => {
      // console.log('[useGameEngine] cleanup: removing listeners');
      socket.off('room_joined');
      socket.off('game_start_signal');
      socket.off('your_target_card');
      socket.off('question_received');
      socket.off('turn_resolved');
      socket.off('game_over');
      socket.off('error');
      socket.off('opponent_disconnected');
      socket.off('opponent_reconnected');
    };
  }, [socket, setRoomState, t]);
};
