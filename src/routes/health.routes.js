import { Router } from 'express';
import mongoose from 'mongoose';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();

const connectionStates = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

router.get('/', (req, res) => {
  return sendSuccess(res, {
    message: 'SarBondhu API is running',
    data: {
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      database: connectionStates[mongoose.connection.readyState] || 'unknown'
    }
  });
});

export default router;
