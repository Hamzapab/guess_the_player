import { Server, Socket } from 'socket.io';
import { randomUUID } from 'crypto';
import Game from '../models/Game.js';
import Player from '../models/Player.js';
import User from '../models/User.js';
import VoiceNote from '../models/VoiceNote.js';
import { handleMatchCompletion } from '../services/handleMatchCompletion.js';
import { countQuestionsUsed } from '../utils/countRounds.js';

export const registerGameHandlers = (
  io: Server,
  socket: Socket,
  startTurnTimer: (roomId: string) => void,
  clearRoomTimer: (roomId: string) => void
) => {
  const user = socket.data.user;

  // Player Quiting

  socket.on('quit_game', async ({ roomId }: { roomId: string }) => {
    try {
      const game = await Game.findOne({ roomId });
      if (!game || game.status === 'finished') {
        socket.emit('error', { message: 'Game not found or already finished.' });
        return;
      }


      const currentUserId = user?.userId;

      if (!game.players.includes(currentUserId)) {
        socket.emit('error', { message: 'User is not a player in this game.' });
        return;
      }


      // Determine winner (the other player)
      const opponentId = game.players.find(id => id !== currentUserId);



      if (!opponentId) {
        socket.emit('error', { message: 'Opponent not found.' });
        return;
      }

      // fetch Users info 
      const [winningUser, losingUser] = await Promise.all([
        User.findOne({ clerkId: opponentId }),
        User.findOne({ clerkId: currentUserId }),
      ]);

      // End the game
      game.status = 'finished';
      game.winner = opponentId;


      game.history.push({
        id: randomUUID(),
        action: 'surrender',
        playerId: currentUserId,
        timestamp: new Date(),
        details: { reason: 'player_quit' }
      });

      await game.save();

      // Update LeaderBoard

       const [winnerUserId, loserUserId] = [opponentId, currentUserId]

      await handleMatchCompletion(
        roomId,
        winnerUserId,
        loserUserId,
        countQuestionsUsed(game.history),
        {
          username: winningUser?.username || "Player",
          avatar: winningUser?.imageUrl,
        },
        {
          username: losingUser?.username || "Player",
          avatar: losingUser?.imageUrl,
        }
      );


      // Clear timing
      clearRoomTimer(roomId);

      // Notify both players
      io.to(roomId).emit('game_over', {
        winnerId: opponentId,
        reason: 'opponent_surrendered',
        surrenderedBy: currentUserId,
        lives: Object.fromEntries(game.remainingGuesses),
        history: game.history
      });

      // Clean up socket room
      socket.leave(roomId);
      socket.data.roomId = undefined;

    } catch (error) {
      console.error('Error handlisng quit game:', error);
      socket.emit('error', { message: 'Failed to quit game.' });
    }
  });

  // Event for a player to safely discover their own assigned card without exposure
  socket.on('get_my_target_card', async ({ roomId }: { roomId: string }) => {
    // console.log("Server emit target card")
    try {
      const game = await Game.findOne({ roomId });
      if (!game || !game.targetPlayers) {
        socket.emit('error', { message: 'Game or target cards not found.' });
        return;
      }

      const currentUserId = user?.userId;
      // Look up what footballer ID belongs to this specific user
      const myCardId = game.targetPlayers.get(currentUserId);

      if (!myCardId) {
        socket.emit('error', { message: 'You do not have a card assigned in this match.' });
        return;
      }

      // Fetch the full footballer details from the database
      const cardDetails = await Player.findById(myCardId);

      socket.emit('your_target_card', { targetCard: cardDetails });
    } catch (error) {
      console.error('Error fetching target card:', error);
      socket.emit('error', { message: 'Failed to retrieve your target card.' });
    }
  });

  // Game Loop Engine

  // Question
  socket.on('submit_question', async ({ roomId, text }: { roomId: string, text: string }) => {
    try {
      const game = await Game.findOne({ roomId });
      if (!game || game.status !== 'active') return;

      const currentUserId = user?.userId;

      // 1. Security Check: Is it actually this player's turn?
      if (game.currentTurn !== currentUserId) {
        socket.emit('error', { message: 'It is not your turn to ask a question!' });
        return;
      }

      // 2. Add the question to the game history
      const newHistoryItem = {
        id: randomUUID(),
        action: 'question',
        playerId: currentUserId,
        timestamp: new Date(),
        details: {
          text: text,
          answer: 'pending'
        }
      };

      game.history.push(newHistoryItem);
      await game.save();

      // 3. Forward the question to the room so the opponent sees it
      io.to(roomId).emit('question_received', {
        question: newHistoryItem,
        message: 'Opponent asked a question. Waiting for answer...'
      });

      // clear timing
      clearRoomTimer(roomId);

    } catch (error) {
      console.error('Error submitting question:', error);
      socket.emit('error', { message: 'Failed to submit question.' });
    }
  });

  // Voice question (Messenger-style voice note, no transcription)
  socket.on('submit_voice_question', async (
    { roomId, audio, mimeType, duration }:
    { roomId: string; audio: ArrayBuffer; mimeType: string; duration: number }
  ) => {
    try {
      const game = await Game.findOne({ roomId });
      if (!game || game.status !== 'active') return;

      const currentUserId = user?.userId;
      if (game.currentTurn !== currentUserId) {
        socket.emit('error', { message: 'It is not your turn to ask a question!' });
        return;
      }

      const allowedMime = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav'];
      const baseMime = (mimeType || '').split(';')[0].trim().toLowerCase();
      const buffer = Buffer.from(audio);
      if (!allowedMime.includes(baseMime) || buffer.length === 0 || buffer.length > 1.5 * 1024 * 1024) {
        socket.emit('error', { message: 'Invalid voice note.' });
        return;
      }
      const safeDuration = Math.min(31, Math.max(0, Number(duration) || 0));

      const note = await VoiceNote.create({
        roomId,
        playerId: currentUserId,
        mimeType: baseMime,
        duration: safeDuration,
        data: buffer,
      });

      const newHistoryItem = {
        id: randomUUID(),
        action: 'question',
        playerId: currentUserId,
        timestamp: new Date(),
        details: {
          voiceId: note._id.toString(),
          duration: safeDuration,
          mimeType: baseMime,
          answer: 'pending'
        }
      };

      game.history.push(newHistoryItem);
      await game.save();

      io.to(roomId).emit('question_received', {
        question: newHistoryItem,
        message: 'Opponent asked a voice question. Waiting for answer...'
      });

      clearRoomTimer(roomId);
    } catch (error) {
      console.error('Error submitting voice question:', error);
      socket.emit('error', { message: 'Failed to submit voice question.' });
    }
  });

  // Response
  socket.on('submit_answer', async ({ roomId, answer }: { roomId: string, answer: 'yes' | 'no' }) => {
    try {
      const game = await Game.findOne({ roomId });
      if (!game || game.status !== 'active') return;

      const currentUserId = user?.userId;

      // 1. Security Check: The person answering must NOT be the person whose turn it is
      if (game.currentTurn === currentUserId) {
        socket.emit('error', { message: 'You cannot answer your own question!' });
        return;
      }

      // 2. Find the last pending question in the history
      const lastHistoryIndex = game.history.length - 1;
      if (lastHistoryIndex < 0 || game.history[lastHistoryIndex].details.answer !== 'pending') {
        socket.emit('error', { message: 'There is no pending question to answer.' });
        return;
      }

      // 3. Record the answer
      game.history.push({
        id: randomUUID(),
        action: 'answer',
        playerId: currentUserId,
        timestamp: new Date(),
        details: {
          answer: answer
        }
      });

      // 4. Switch the turn!
      // If it was Player 1's turn, make it Player 2's turn, and vice versa.
      const player1Id = game.players[0];
      const player2Id = game.players[1];
      game.currentTurn = (game.currentTurn === player1Id) ? player2Id : player1Id;

      await game.save();

      // Start ask timing
      startTurnTimer(roomId);

      // 5. Broadcast the result and the new turn to both players
      io.to(roomId).emit('turn_resolved', {
        history: game.history,
        lives: Object.fromEntries(game.remainingGuesses),
        newTurn: game.currentTurn
      });

    } catch (error) {
      console.error('Error submitting answer:', error);
      socket.emit('error', { message: 'Failed to submit answer.' });
    }
  });

  socket.on('submit_final_guess', async ({ roomId, guessedPlayerId, guessedPlayer }: { roomId: string, guessedPlayerId: string, guessedPlayer: string }) => {
    // console.log('HIT FINAL GUESS')
    try {
      const game = await Game.findOne({ roomId });
      if (!game || game.status !== 'active') return;

      const currentUserId = user?.userId;

      if (!game.players.includes(currentUserId)) {
        socket.emit('error', { message: 'User is not a player in this game.' });
        return;
      }


      // Security Check: Is it their turn?
      if (game.currentTurn !== currentUserId) {
        socket.emit('error', { message: 'It is not your turn to guess!' });
        return;
      }

      const player1Id = game.players[0];
      const player2Id = game.players[1];
      const opponentId = (currentUserId === player1Id) ? player2Id : player1Id;
      const opponentTargetCardId = game.targetPlayers.get(opponentId);

      if (!opponentId) {
        socket.emit('error', { message: 'Opponent not found.' });
        return;
      }


      if (!opponentTargetCardId) return;

      // --- THE 3 LIVES LOGIC ---

      if (guessedPlayerId === opponentTargetCardId) {
        //  CORRECT GUESS!.
        game.status = 'finished';
        game.winner = currentUserId;

        game.history.push({
          id: randomUUID(),
          action: 'final_guess',
          playerId: currentUserId,
          timestamp: new Date(),
          details: {
            guessedPlayerId: guessedPlayerId,
            guessedPlayer: guessedPlayer,
            answer: 'correct'
          }
        });

        await game.save();

        // fetch Users info 
        const [winningUser, losingUser] = await Promise.all([
          User.findOne({ clerkId: currentUserId }),
          User.findOne({ clerkId: opponentId }),
        ]);
         
         const [winnerUserId, loserUserId] = [currentUserId, opponentId]

        // Update Leaderboard Stats
        await handleMatchCompletion(
          roomId,
          winnerUserId,
          loserUserId,
          countQuestionsUsed(game.history),
          {
            username: winningUser?.username || "Player",
            avatar: winningUser?.imageUrl,
          },
          {
            username: losingUser?.username || "Player",
            avatar: losingUser?.imageUrl,
          }
        );

        io.to(roomId).emit('game_over', {
          winnerId: winnerUserId,
          isCorrectGuess: true,
          guessedPlayerId: guessedPlayerId,
          guessedPlayer: guessedPlayer,
          actualTargetId: opponentTargetCardId,
          lives: Object.fromEntries(game.remainingGuesses),
          history: game.history
        });

        // clear timinig
        clearRoomTimer(roomId);

      } else {
        // WRONG GUESS! Lose a life.
        // Get current lives (default to 3 if not set)
        let currentLives = game.remainingGuesses.get(currentUserId) ?? 3;
        currentLives -= 1;
        // console.log("wrong guess , remaining lives " + currentLives)
        game.remainingGuesses.set(currentUserId, currentLives);

        game.history.push({
          id: randomUUID(),
          action: 'final_guess',
          playerId: currentUserId,
          timestamp: new Date(),
          details: {
            guessedPlayerId: guessedPlayerId,
            guessedPlayer: guessedPlayer,
            answer: 'incorrect'
          }
        });

        if (currentLives <= 0) {
          // OUT OF LIVES! Game Over. Opponent wins.
          game.status = 'finished';
          game.winner = opponentId;
          await game.save();


          // fetch Users info 
          const [winningUser, losingUser] = await Promise.all([
            User.findOne({ clerkId: opponentId }),
            User.findOne({ clerkId: currentUserId }),
          ]);

          const [winnerUserId, loserUserId] = [opponentId, currentUserId]

          // Update Leaderboard Stats
          await handleMatchCompletion(
            roomId,
            winnerUserId,
            loserUserId,
            countQuestionsUsed(game.history),
            {
              username: winningUser?.username || "Player",
              avatar: winningUser?.imageUrl,
            },
            {
              username: losingUser?.username || "Player",
              avatar: losingUser?.imageUrl,
            }
          );

          io.to(roomId).emit('game_over', {
            winnerId: opponentId,
            isCorrectGuess: false,
            guessedPlayerId: guessedPlayerId,
            actualTargetId: opponentTargetCardId,
            lives: Object.fromEntries(game.remainingGuesses),
            reason: 'out_of_lives',
            history: game.history
          });

          // Clear timing
          clearRoomTimer(roomId);

        } else {
          // STILL ALIVE! Switch turn and continue.
          game.currentTurn = opponentId;
          await game.save();

          // We emit 'turn_resolved' just like a normal question so the UI updates
          io.to(roomId).emit('turn_resolved', {
            history: game.history,
            newTurn: game.currentTurn,
            lives: Object.fromEntries(game.remainingGuesses),
            systemMessage: `Wrong guess! The opponent has ${currentLives} guesses remaining.`
          });
        }
      }

    } catch (error) {
      console.error('Error submitting final guess:', error);
      socket.emit('error', { message: 'Failed to process final guess.' });
    }
  });
};