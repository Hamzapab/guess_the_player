import { redis } from '../config/redis.js';
import { LeaderboardStats } from '../models/LeaderboardStats.js';

interface UpdateStatsParams {
  userId: string;
  username: string;
  avatar?: string;
  seasonId: string;
  pointsEarned: number;
  won: boolean;
}

export const updateUserStats = async ({
  userId,
  username,
  avatar = '',
  seasonId,
  pointsEarned,
  won,
}: UpdateStatsParams) => {
  const now = new Date();
  const currentDate = now.toISOString().split('T')[0]; // "2026-10-11"
  const currentMonth = currentDate.substring(0, 7);     // "2026-10"

  const winIncrement = won ? 1 : 0;
  const lossIncrement = won ? 0 : 1;


  // Update Redis
  const pipeline = redis.pipeline();

  pipeline.zincrby(`lb:${seasonId}:all`, pointsEarned, userId);
  pipeline.zincrby(`lb:${seasonId}:monthly:${currentMonth}`, pointsEarned, userId);
  pipeline.zincrby(`lb:${seasonId}:daily:${currentDate}`, pointsEarned, userId);
  pipeline.zincrby(`lb:global:all`, pointsEarned, userId);

  try {
    await pipeline.exec();
  } catch (err) {
    // Redis is a cache; Mongo below is the source of truth.
    console.warn('Redis leaderboard update failed, continuing with Mongo', err);
  }

  // Update the DB

  // Update Active Season 
  // Mongoose recall => " Model.findOneAndUpdate(filter, update, options) "
  await LeaderboardStats.findOneAndUpdate(
    { userId, seasonId },
    [
      {
        $set: {
          // ---- SEASON (always accumulate) ----
          'stats.points': { $add: [{ $ifNull: ['$stats.points', 0] }, pointsEarned] },
          'stats.wins': { $add: [{ $ifNull: ['$stats.wins', 0] }, winIncrement] },
          'stats.losses': { $add: [{ $ifNull: ['$stats.losses', 0] }, lossIncrement] },
          'stats.matchesPlayed': { $add: [{ $ifNull: ['$stats.matchesPlayed', 0] }, 1] },

          // ---- MONTHLY (reset when month changed) ----
          'monthly.points': {
            $add: [
              {
                $cond: [{ $eq: ['$monthly.currentMonth', currentMonth] },
                { $ifNull: ['$monthly.points', 0] }, 0]
              },
              pointsEarned,
            ],
          },
          'monthly.wins': {
            $add: [
              {
                $cond: [{ $eq: ['$monthly.currentMonth', currentMonth] },
                { $ifNull: ['$monthly.wins', 0] }, 0]
              },
              winIncrement,
            ],
          },
          'monthly.losses': {
            $add: [
              {
                $cond: [{ $eq: ['$monthly.currentMonth', currentMonth] },
                { $ifNull: ['$monthly.losses', 0] }, 0]
              },
              lossIncrement,
            ],
          },
          'monthly.currentMonth': currentMonth,

          // ---- DAILY (reset when day changed) ----
          'daily.points': {
            $add: [
              {
                $cond: [{ $eq: ['$daily.currentDate', currentDate] },
                { $ifNull: ['$daily.points', 0] }, 0]
              },
              pointsEarned,
            ],
          },
          'daily.wins': {
            $add: [
              {
                $cond: [{ $eq: ['$daily.currentDate', currentDate] },
                { $ifNull: ['$daily.wins', 0] }, 0]
              },
              winIncrement,
            ],
          },
          'daily.losses': {
            $add: [
              {
                $cond: [{ $eq: ['$daily.currentDate', currentDate] },
                { $ifNull: ['$daily.losses', 0] }, 0]
              },
              lossIncrement,
            ],
          },
          'daily.currentDate': currentDate,

          username,
          avatar,
        },
      },
    ],
    { upsert: true, new: true ,  updatePipeline: true  }
  );
  // B. Update Global Lifetime Record (Tracks cumulative cross-season stats only)
  await LeaderboardStats.findOneAndUpdate(
    { userId, seasonId: 'global' },
    {
      $inc: {
        'stats.points': pointsEarned,
        'stats.wins': winIncrement,
        'stats.losses': lossIncrement,
        'stats.matchesPlayed': 1,
      },
      $set: {
        username,
        avatar,
      }
    },
    { upsert: true, new: true }
  );
};