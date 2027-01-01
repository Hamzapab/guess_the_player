import { Server, Socket } from 'socket.io';
import Game from '../models/Game.js';
import Player from '../models/Player.js';
import User from '../models/User.js';
import scheduleRoomWaitTimeout from '../helper/roomJoinLobby.js';
import { clearRoomWaitTimer } from '../helper/roomJoinLobby.js';

export const registerRoomHandlers = (
  io: Server,
  socket: Socket,
  startTurnTimer: (roomId: string) => void
) => {
  const user = socket.data.user;

  socket.on('join_room', async ({ roomId }: { roomId: string }) => {
    // console.log('[roomHandlers] join_room received. roomId:', roomId);
    // console.log('[roomHandlers] join_room user:', user?.userId);

    try {
      const game = await Game.findOne({ roomId });
      // console.log('[roomHandlers] game found?', !!game);

      if (!game) {
        // console.log('[roomHandlers] game not found -> emitting error');
        socket.emit('error', { message: 'Game room not found' });
        return;
      }

      // 2. The Lock: Check if the game is already finished
      if (game.status === 'finished') {
        // console.log('[roomHandlers] game already finished -> emitting error');
        socket.emit('error', { message: 'This match has already ended.' });
        return;
      }

      const currentUserId = user?.userId;
      const isAlreadyInRoom = game.players.includes(currentUserId);
      // console.log('[roomHandlers] currentUserId:', currentUserId, 'isAlreadyInRoom:', isAlreadyInRoom, 'players in DB:', game.players);

      // 3. If this is a NEW player trying to join
      if (!isAlreadyInRoom) {

        // Check if the room is already full
        if (game.players.length >= 2 || game.status === 'active') {
          // console.log('[roomHandlers] room full or active -> emitting error. players.length:', game.players.length, 'status:', game.status);
          socket.emit('error', { message: 'This game room is full.' });
          return;
        }

        // Add them to the database array
        game.players.push(currentUserId);
        // console.log('[roomHandlers] pushed currentUserId. players now:', game.players);

      }

      // 4. Join the Socket.io room (Safe for both new joins and page refreshes)
      socket.join(roomId);
      // console.log('[roomHandlers] socket joined room:', roomId);

      // Get OP Id
      const socketsInRoom = await io.in(roomId).fetchSockets();
      // console.log('[roomHandlers] socketsInRoom count:', socketsInRoom.length);

      const opponentSocket = socketsInRoom.find(
        (s) => (s as any).user?.userId !== currentUserId
      );
      // console.log('[roomHandlers] opponentSocket found?', !!opponentSocket);

      // Send current players list to the client who just joined
      socket.emit('room_joined', {
        roomId,
        players: game.players,
        opponentOnline: !!opponentSocket,
        message: `Successfully joined room ${roomId}`
      });
      // console.log('[roomHandlers] emitted room_joined with players:', game.players);

      // Storing data with Socket.IO speacial object socket.data
      socket.data.roomId = roomId;

      // Notify the other player in the room
      socket.to(roomId).emit('user_joined', {
        userId: currentUserId
      });
      // console.log('[roomHandlers] emitted user_joined to others');

      // Game Engine ###############
      if (game.players.length === 1) {
        // console.log('[roomHandlers] players.length === 1 -> scheduling room wait timeout');
        // First player is in — start the countdown for an opponent to show up.
        scheduleRoomWaitTimeout(roomId, io);
        await game.save();
        // console.log('[roomHandlers] game saved after first player join');
      } else if (game.players.length === 2) {
        // console.log('[roomHandlers] players.length === 2 -> starting game setup');

        // Opponent joined in time — cancel the pending deletion.
        clearRoomWaitTimer(roomId);

        // Change Game Status
        game.status = "active"
        // console.log('[roomHandlers] game.status set to active');

        // Start timing
        startTurnTimer(roomId);

        // Fetch Players from DB.
        const randomPlayersCards = await Player.aggregate([
          { $sample: { size: 10 } }
        ]);
        // console.log('[roomHandlers] randomPlayersCards fetched count:', randomPlayersCards.length);

        if (randomPlayersCards.length < 2) {
          // console.log('[roomHandlers] not enough player cards -> emitting error');
          socket.emit('error', { message: 'Not enough player cards in database to start game.' });
          return;
        }

        // Randomly assign target cards to each player
        const shuffledCards = [...randomPlayersCards].sort(() => 0.5 - Math.random());
        const player1Id = game.players[0];
        const player2Id = game.players[1];
        // console.log('[roomHandlers] player1Id:', player1Id, 'player2Id:', player2Id);

        // Map the player's User ID to their secret assigned Footballer Card ID
        game.targetPlayers = new Map([
          [player1Id, shuffledCards[0]._id.toString()],
          [player2Id, shuffledCards[1]._id.toString()]
        ]);

        // Decide who goes first (50/50 coin flip)
        game.currentTurn = Math.random() < 0.5 ? game.players[0] : game.players[1];
        // console.log('[roomHandlers] currentTurn decided:', game.currentTurn);

        // resolve both players' public profile info from DB
        const users = await User.find({
          clerkId: { $in: [player1Id, player2Id] },
        }).select('clerkId username imageUrl');
        // console.log('[roomHandlers] users fetched from DB count:', users.length);
        // console.log('[roomHandlers] users raw:', users.map(u => ({ clerkId: u.clerkId, username: u.username, hasImage: !!u.imageUrl })));

        const defaultAvatar = 'https://upload.wikimedia.org/wikipedia/commons/a/ac/Default_pfp.jpg';
        game.playersInfo = new Map(
          [player1Id, player2Id].map((id) => {
            const found = users.find((u) => u.clerkId === id);
            return [id, {
              username: found?.username || (id.startsWith('guest_') ? 'Guest' : 'Player'),
              imageUrl: found?.imageUrl || defaultAvatar,
            }];
          })
        );
        // console.log('[roomHandlers] playersInfo map built. size:', game.playersInfo.size);
        await game.save();
        // console.log('[roomHandlers] game saved after second player join');
      } else {
        // console.log('[roomHandlers] players.length is neither 1 nor 2 (it is', game.players.length, ') -> just saving');
        await game.save();
      }

      if (game.status === 'active') {
        const payload = {
          roomId,
          currentTurn: game.currentTurn,
          status: game.status,
          lives: Object.fromEntries(game.remainingGuesses),
          players: Object.fromEntries(game.playersInfo),
        };
        // console.log('[roomHandlers] emitting game_start_signal with payload:', payload);
        // console.log('[roomHandlers] game_start_signal -> players field:', payload.players);
        io.to(roomId).emit('game_start_signal', payload);
        // console.log('[roomHandlers] game_start_signal emitted to room:', roomId);
      } else {
        // console.log('[roomHandlers] game.status is NOT active (it is', game.status, ') -> NOT emitting game_start_signal');
      }

      // console.log(`User ${currentUserId} joined room: ${roomId}`);
      // console.log(`Players in DB for room: ${game.players.length}`);

    } catch (error) {
      console.error('[roomHandlers] Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Quiting Search
  socket.on('quit_search', async ({ roomId }: { roomId: string }) => {
    // console.log('[roomHandlers] quit_search received. roomId:', roomId);
    try {
      const game = await Game.findOne({ roomId });
      // console.log('[roomHandlers] quit_search game found?', !!game, 'status:', game?.status);
      if (!game || game.status === 'finished') {
        // console.log('[roomHandlers] quit_search game not found or finished -> emitting error');
        socket.emit('error', { message: 'Game not found or already finished.' });
        return;
      }

      await Game.deleteOne({ roomId });
      // console.log('[roomHandlers] quit_search deleted game from DB');

      // Clean up socket room
      socket.leave(roomId);
      socket.data.roomId = undefined;
      // console.log('[roomHandlers] quit_search left socket room and cleared roomId');

    } catch (error) {
      console.error('[roomHandlers] Error handling quit game:', error);
      socket.emit('error', { message: 'Failed to quit game.' });
    }
  });
};