import { Router } from 'express';
import { getLeaderboard, getUserStats } from '../controllers/leaderboardController.js';
import { authMwr } from '../middleware/authMwr.js';

const router = Router();

// router.get('/', authMwr , getLeaderboard);

// For Ded only
router.get('/' , getLeaderboard);
router.get('/user-stats/:userId', getUserStats);

export default router;