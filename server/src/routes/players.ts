import express from 'express';
import { getAllPlayers, searchPlayers } from '../controllers/playersControllers.js';
import { authMwr } from '../middleware/authMwr.js';

const router = express.Router();

// Footballer dataset: signed-in and guest players only, no public scraping.
router.get('/search', authMwr, searchPlayers);
router.get('/', authMwr, getAllPlayers);

export default router;
