import { Request, Response } from 'express';
import { redis } from '../config/redis.js';
import { LeaderboardStats } from '../models/LeaderboardStats.js';
import User from '../models/User.js';
import { resolveDisplayName } from '../utils/displayName.js';

export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const seasonId = (req.query.seasonId as string) || 'Season_1';
    const timeframe = (req.query.timeframe as string) || 'all';   // "daily", "monthly", "all"
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));       // Top N players
    const currentUserId = req.query.userId as string;              // User Rank

    const now = new Date();
    const currentDate = now.toISOString().split('T')[0];
    const currentMonth = currentDate.substring(0, 7);

    // Build Redis key
    let redisKey = `lb:${seasonId}:all`;
    if (seasonId != "global") {
      if (timeframe === 'daily') {
        redisKey = `lb:${seasonId}:daily:${currentDate}`;
      } else if (timeframe === 'monthly') {
        redisKey = `lb:${seasonId}:monthly:${currentMonth}`;
      }

    }
    // Fetch top user 
    let redisResult: string[] = [];
    try {
      redisResult = await redis.zrevrange(redisKey, 0, limit - 1, 'WITHSCORES');
    } catch (err) {
      console.warn('Redis unavailable for leaderboard, falling back to Mongo', err);
    }

    let leaderboardData = [];

    // Fetch from Redis
    if (redisResult.length > 0) {

      // console.log("HITTT REDIIIIIS");

      const userIds: string[] = [];
      const scoreMap: Record<string, number> = {};

      for (let i = 0; i < redisResult.length; i += 2) {
        const uId = redisResult[i];
        const score = parseFloat(redisResult[i + 1]);
        userIds.push(uId);
        scoreMap[uId] = score;
      }

      // Fetch corresponding user profile details (username, avatar, wins/losses) from MongoDB
      const dbStats = await LeaderboardStats.find({
        userId: { $in: userIds },
        seasonId: seasonId === 'global' ? 'global' : seasonId
      });

      const statsMap = new Map(dbStats.map(stat => [stat.userId, stat]));
      const userDocs = await User.find({ clerkId: { $in: userIds } }).select('clerkId username email imageUrl').lean();
      const userMap = new Map(userDocs.map(u => [u.clerkId, u]));

      // Build the final structured leaderboard list preserving Redis sort order
      leaderboardData = userIds.map((uId, index) => {
        const userDoc = statsMap.get(uId);
        return {
          rank: index + 1,
          userId: uId,
          username: resolveDisplayName(userMap.get(uId)?.username || userDoc?.username, userMap.get(uId)?.email, uId),
          avatar: userMap.get(uId)?.imageUrl || userDoc?.avatar || '',
          points: scoreMap[uId] || 0,
          wins: (timeframe === 'daily'
            ? (userDoc?.daily?.currentDate === currentDate ? userDoc?.daily?.wins : 0)
            : timeframe === 'monthly'
              ? (userDoc?.monthly?.currentMonth === currentMonth ? userDoc?.monthly?.wins : 0)
              : userDoc?.stats?.wins) ?? 0,
          losses: (timeframe === 'daily'
            ? (userDoc?.daily?.currentDate === currentDate ? userDoc?.daily?.losses : 0)
            : timeframe === 'monthly'
              ? (userDoc?.monthly?.currentMonth === currentMonth ? userDoc?.monthly?.losses : 0)
              : userDoc?.stats?.losses) ?? 0,
        };
      });
    } else {
      // Fallback to MongoDB if Redis key is empty/cold
      // console.log("MISS REDIIIIIS")
      let queryFilter: any = { seasonId };
      let sortField = 'stats.points';

      if (seasonId != "global") {
        if (timeframe === 'daily') {
          queryFilter['daily.currentDate'] = currentDate;
          sortField = 'daily.points';
        } else if (timeframe === 'monthly') {
          queryFilter['monthly.currentMonth'] = currentMonth;
          sortField = 'monthly.points';
        }
      }


      const mongoStats = await LeaderboardStats.find(queryFilter)
        .sort({ [sortField]: -1 })
        .limit(limit);

      const mongoUserDocs = await User.find({ clerkId: { $in: mongoStats.map(d => d.userId) } }).select('clerkId username email imageUrl').lean();
      const mongoUserMap = new Map(mongoUserDocs.map(u => [u.clerkId, u]));
      leaderboardData = mongoStats.map((doc, index) => ({
        rank: index + 1,
        userId: doc.userId,
        username: resolveDisplayName(mongoUserMap.get(doc.userId)?.username || doc.username, mongoUserMap.get(doc.userId)?.email, doc.userId),
        avatar: mongoUserMap.get(doc.userId)?.imageUrl || doc.avatar,
        points: (timeframe === 'daily' ? doc.daily?.points : timeframe === 'monthly' ? doc.monthly?.points : doc.stats?.points) ?? 0,
        wins: (timeframe === 'daily' ? doc.daily?.wins : timeframe === 'monthly' ? doc.monthly?.wins : doc.stats?.wins) ?? 0,
        losses: (timeframe === 'daily' ? doc.daily?.losses : timeframe === 'monthly' ? doc.monthly?.losses : doc.stats?.losses) ?? 0,
      }));
    }

    // Get User personal rank and score

    let currentUserData = null;

    if (currentUserId && !leaderboardData.some((p: any) => p.userId === currentUserId)) {
      let userRank: number | null = null;
      let userScore: string | null = null;

      try {
        [userRank, userScore] = await Promise.all([
          redis.zrevrank(redisKey, currentUserId),
          redis.zscore(redisKey, currentUserId),
        ]);
      } catch (err) {
        console.warn('Redis unavailable for user rank, falling back to Mongo', err);
      }

      if (userRank !== null && userScore !== null) {

        const userDbDoc = await LeaderboardStats.findOne({ userId: currentUserId, seasonId });

        currentUserData = {
          rank: userRank + 1,
          userId: currentUserId,
          username: userDbDoc?.username || 'You',
          avatar: userDbDoc?.avatar || '',
          points: parseFloat(userScore),
          wins: (timeframe === 'daily' ? userDbDoc?.daily?.wins : timeframe === 'monthly' ? userDbDoc?.monthly?.wins : userDbDoc?.stats?.wins) ?? 0,
          losses: (timeframe === 'daily' ? userDbDoc?.daily?.losses : timeframe === 'monthly' ? userDbDoc?.monthly?.losses : userDbDoc?.stats?.losses) ?? 0,
        };
      } else {
        //  Mongo fallback
        const userDbDoc = await LeaderboardStats.findOne({ userId: currentUserId, seasonId });

        if (userDbDoc) {
          const bucketName = timeframe === 'daily' ? 'daily' : timeframe === 'monthly' ? 'monthly' : 'stats';
          const bucket: any = userDbDoc[bucketName];

          const isFresh =
            timeframe === 'daily' ? bucket?.currentDate === currentDate :
              timeframe === 'monthly' ? bucket?.currentMonth === currentMonth :
                true;

          if (isFresh && bucket?.points !== undefined) {
            const filter: Record<string, unknown> = {
              seasonId,
              [`${bucketName}.points`]: { $gt: bucket.points },
            };
            if (timeframe === 'daily') filter['daily.currentDate'] = currentDate;
            if (timeframe === 'monthly') filter['monthly.currentMonth'] = currentMonth;

            const playersAhead = await LeaderboardStats.countDocuments(filter);

            currentUserData = {
              rank: playersAhead + 1,
              userId: currentUserId,
              username: userDbDoc.username || 'You',
              avatar: userDbDoc.avatar || '',
              points: bucket.points,
              wins: bucket.wins ?? 0,
              losses: bucket.losses ?? 0,
            };
          }
        }
      }
    }



    res.status(200).json({
      success: true,
      seasonId,
      timeframe,
      leaderboard: leaderboardData,
      userRank: currentUserData,
    });

  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching leaderboard' });
  }
};



export const getUserStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.params.userId as string) || (req.query.userId as string);
    const seasonId = (req.query.seasonId as string) 

    if (!userId) {
      res.status(400).json({ success: false, message: 'userId is required' });
      return;
    }

    // Fetch season + global docs in parallel
    const [seasonDoc, globalDoc] = await Promise.all([
      LeaderboardStats.findOne({ userId, seasonId }).lean(),
      LeaderboardStats.findOne({ userId, seasonId: 'global' }).lean(),
    ]);

    if (!seasonDoc && !globalDoc) {
      res.status(404).json({ success: false, message: 'No stats found for this user' });
      return;
    }

    const shape = (doc: any) => {
      if (!doc) return null;
      return {
        seasonId: doc.seasonId,
        username: doc.username || 'Unknown Player',
        avatar: doc.avatar || '',
        // lifetime / season totals
        stats: {
          points: doc.stats?.points ?? 0,
          wins: doc.stats?.wins ?? 0,
          losses: doc.stats?.losses ?? 0,
          matchesPlayed: doc.stats?.matchesPlayed ?? 0,
        },
        // current month bucket (only meaningful if currentMonth matches "now")
        monthly: {
          currentMonth: doc.monthly?.currentMonth ?? null,
          points: doc.monthly?.points ?? 0,
          wins: doc.monthly?.wins ?? 0,
          losses: doc.monthly?.losses ?? 0,
        },
        // current day bucket (only meaningful if currentDate matches "now")
        daily: {
          currentDate: doc.daily?.currentDate ?? null,
          points: doc.daily?.points ?? 0,
          wins: doc.daily?.wins ?? 0,
          losses: doc.daily?.losses ?? 0,
        },
      };
    };

    res.status(200).json({
      success: true,
      userId,
      season: shape(seasonDoc),
      global: shape(globalDoc),
    });
  } catch (error) {
    console.error('User stats fetch error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching user stats' });
  }
};