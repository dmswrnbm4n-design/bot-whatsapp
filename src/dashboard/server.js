import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config/index.js';
import { messageRepository } from '../database/repositories/messageRepository.js';
import { userRepository } from '../database/repositories/userRepository.js';
import { reminderRepository } from '../database/repositories/reminderRepository.js';
import { logger } from '../utils/logger.js';
import { qrService } from '../services/qrService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Global state shared with bot
let botState = {
  status: 'disconnected',
  qrCodeUrl: null,
  uptime: Date.now(),
};

export function updateBotStatus(status, qr = null) {
  botState.status = status;
  if (qr) {
    qrService.generateDataURL(qr).then(url => {
      botState.qrCodeUrl = url;
      io.emit('botStatus', botState);
    });
    // Also save as file for static hosting
    qrService.saveAsFile(qr, 'whatsapp-qr.png').catch(err =>
      logger.error('Failed to save QR file', { error: err.message })
    );
  } else {
    botState.qrCodeUrl = null;
    io.emit('botStatus', botState);
  }
}

export function notifyNewMessage(message) {
  io.emit('newMessage', message);
}

// Health check endpoint for Railway
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// REST API Endpoints
app.get('/api/qr/save', async (req, res) => {
  try {
    const qr = req.query.qr;
    if (!qr) {
      return res.status(400).json({ error: 'QR code data required' });
    }
    const filepath = await qrService.saveAsFile(qr);
    const publicUrl = `${req.protocol}://${req.get('host')}/qr/${path.basename(filepath)}`;
    res.json({ success: true, url: publicUrl, filepath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stats', (req, res) => {
  try {
    const totalMessages = messageRepository.countTotal()?.count || 0;
    const totalUsers = userRepository.getAll().length;
    const activeReminders = reminderRepository.getDueReminders().length;

    res.json({
      status: botState.status,
      uptime: Math.floor((Date.now() - botState.uptime) / 1000),
      totalMessages,
      totalUsers,
      activeReminders,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/messages', (req, res) => {
  try {
    const limit = parseInt(req.query.limit || '50', 10);
    const messages = messageRepository.getRecent(limit);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/users', (req, res) => {
  try {
    const users = userRepository.getAll();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Socket.io connection handler
io.on('connection', (socket) => {
  logger.info('Dashboard client connected', { socketId: socket.id });
  socket.emit('botStatus', botState);

  socket.on('disconnect', () => {
    logger.info('Dashboard client disconnected', { socketId: socket.id });
  });
});

export function startDashboard() {
  return new Promise((resolve) => {
    server.listen(config.port, () => {
      logger.info(`🖥 Dashboard Web en ligne : http://localhost:${config.port}`);
      resolve();
    });
  });
}

export function stopDashboard() {
  return new Promise((resolve) => {
    server.close(() => {
      logger.info('🛑 Dashboard Web arrêté');
      resolve();
    });
  });
}