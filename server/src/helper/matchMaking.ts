import { Socket } from 'socket.io';
import Game from '../models/Game.js'; 


const generateRoomId = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export type QueueEntry = { socket: Socket; userId: string };

// Remove in place. `queue = queue.filter(...)` only rebinds the local
// parameter and leaves the shared queue untouched — that was the ghost bug.
export const removeFromQueue = (queue: QueueEntry[], userId?: string) => {
  for (let i = queue.length - 1; i >= 0; i--) {
    if (queue[i].userId === userId) queue.splice(i, 1);
  }
};

export const attemptMatchmaking = async (matchmakingQueue: QueueEntry[]) => {
  // Prune ghosts: disconnected sockets and duplicate users can never match.
  const seen = new Set<string>();
  for (let i = matchmakingQueue.length - 1; i >= 0; i--) {
    const entry = matchmakingQueue[i];
    if (!entry.socket.connected || seen.has(entry.userId)) {
      matchmakingQueue.splice(i, 1);
    } else {
      seen.add(entry.userId);
    }
  }

  // 2 distinct, connected players -> pair. One player alone waits.
  while (matchmakingQueue.length >= 2) {
    const player1 = matchmakingQueue.shift(); 
    const player2 = matchmakingQueue.shift(); 
    
    if (player1 && player2 && player1.userId !== player2.userId) {
      try {
    
        let roomId = generateRoomId();
        let existingGame = await Game.findOne({ roomId });

  
        while (existingGame) {
          roomId = generateRoomId();
          existingGame = await Game.findOne({ roomId });
        }

        // 2. Create the game directly in the database
        // We set player1 as the creator
    
        const newGame = new Game({
          roomId,
          players: [player1.userId],
          language: 'en', 
          status: 'waiting',
          history: []
        });

        await newGame.save();

        // console.log(`Match found! Game created in DB. Pairing ${player1.userId} and ${player2.userId} in room ${roomId}`);

        player1.socket.emit('match_found', { roomId });
        player2.socket.emit('match_found', { roomId });

      } catch (error) {
        console.error('Matchmaking DB creation error:', error);
        
        //  DB fails, put them back at the front of the queue
        matchmakingQueue.unshift(player2);
        matchmakingQueue.unshift(player1);
      }
    }
  }
};