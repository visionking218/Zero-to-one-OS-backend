import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './utils/database';
import userRoutes from './routes/user.routes';
import agentRoutes from './routes/agent.routes';
import chatRoutes from './routes/chat.routes';
import adminRoutes from './routes/admin.routes';
import errorRoutes from './routes/error.routes';
import imageRoutes from './routes/image.routes';
import workSpaceRoutes from './routes/workSpace.routes';
import brainStormRoutes from './routes/brainStorm.routes';

import { ChatController } from './controllers/chat.controller';
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Connect to MongoDB
connectDB().then(() => {
  // Middleware
  app.use(cors({
    origin: "*", // Reflect request origin
  }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use('/api/user', userRoutes);
  app.use('/api/agent', agentRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/errors', errorRoutes)
  app.use('/api/admin', adminRoutes);
  app.use('/api/image', imageRoutes);
  app.use('/api/workspaces', workSpaceRoutes);
  app.use('/api/brainStorm', brainStormRoutes);

  const chatController = new ChatController();

  app.use('/chat/completions', chatController.audioChat);

  app.get('/', (req, res) => {
    res.json({ message: 'Welcome to Trust Me Bro Backend!' });
  });

  app.listen(port, () => {
    console.log(`🚀 CLM Server running on port ${port}`);
    console.log(`📡 Endpoint: http://localhost:${port}/chat/completions`);
  });

  // webSocket(server);
});
