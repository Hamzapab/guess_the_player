import { useSocketStore } from './socketStore';
import { useGameStore } from './useGameStore';

/**
 * Join a specific multiplayer match room
 */
export const joinRoom = (roomId: string) => {
  const socket = useSocketStore.getState().socket;
  
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }
  
  if (!socket.connected) {
    console.error('Socket is not connected!');
    socket.connect();
    return;
  }
  
  // console.log('Emitting join_room with roomId:', roomId);
  socket.emit('join_room', { roomId });
};

// Quiting Game

export const quitGame = () => {
  const socket = useSocketStore.getState().socket;
  const roomId = useGameStore.getState().roomId;

  if (!socket || !roomId) {
    console.error('Missing socket or roomId');
    return;
  }

  if (!socket.connected) {
    console.error('Socket is not connected!');
    return;
  }

  socket.emit('quit_game', { roomId });
};
// Quit Search
export const quitSearch = () => {
  const socket = useSocketStore.getState().socket;
  const roomId = useGameStore.getState().roomId;

  if (!socket || !roomId) {
    console.error('Missing socket or roomId');
    return;
  }

  if (!socket.connected) {
    console.error('Socket is not connected!');
    return;
  }

  socket.emit('quit_search', { roomId });
};

/**
 * Box 1: Send an open-ended natural language question to the opponent
 */
export const submitQuestion = (text: string) => {
  const socket = useSocketStore.getState().socket;
  const roomId = useGameStore.getState().roomId;
  
  if (!socket || !roomId) return console.error('Missing socket or roomId');

  socket.emit('submit_question', { roomId, text });
};

/**
 * Send a voice-note question (raw audio, no transcription)
 */
export const submitVoiceQuestion = async (blob: Blob, duration: number) => {
  const socket = useSocketStore.getState().socket;
  const roomId = useGameStore.getState().roomId;

  if (!socket || !roomId) return console.error('Missing socket or roomId');

  const audio = await blob.arrayBuffer();
  socket.emit('submit_voice_question', {
    roomId,
    audio,
    mimeType: blob.type,
    duration,
  });
};

// Get Target Card

export const getMyCard = ( roomId : string) =>{
   const socket = useSocketStore.getState().socket;
  
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }
  
  if (!socket.connected) {
    console.error('Socket is not connected!');
    socket.connect();
    return;
  }
    // console.log('Emitting get my card with roomId:', roomId);
  socket.emit('get_my_target_card', { roomId });
}

/**
 * Send a YES or NO answer back to the opponent's pending question
 */
export const submitAnswer = (answer: 'yes' | 'no') => {
  const socket = useSocketStore.getState().socket;
  const roomId = useGameStore.getState().roomId;

  if (!socket || !roomId) return console.error('Missing socket or roomId');

  socket.emit('submit_answer', { roomId, answer });
};

/**
 * Box 2: Use the Sniper Autocomplete to risk a final guess on a player ID
 */
export const submitFinalGuess = (guessedPlayerId: string, guessedPlayer: string) => {
  const socket = useSocketStore.getState().socket;
  const roomId = useGameStore.getState().roomId;

  if (!socket || !roomId) return console.error('Missing socket or roomId');

  socket.emit('submit_final_guess', { roomId, guessedPlayerId , guessedPlayer});
};