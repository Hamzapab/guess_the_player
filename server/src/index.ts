import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import http from 'http';
import connectDB from './config/db.js';
import { initializeSocket } from './socket.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

import authRoutes from './routes/auth.js';
import gameRoutes from './routes/games.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import playerRoutes from './routes/players.js';
import testToken from './routes/testToken.js';
import webhookRoot from './routes/clerkWebhook.js'
import voiceRoutes from './routes/voice.js'
import reportRoutes from './routes/reports.js'


app.get('/', (req, res) => {
  res.send('API is running');
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/players', playerRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/getToken', testToken);
app.use('/', webhookRoot);

connectDB();

const httpServer = http.createServer(app);
initializeSocket(httpServer);

httpServer.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
