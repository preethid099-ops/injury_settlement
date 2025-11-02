/**
 * @file Main server entry point for the Personal Injury Settlement Evaluation System
 * 
 * This file sets up the Express server with:
 * - API routes for handling Tally.so form submissions and data retrieval
 * - Socket.IO for real-time dashboard updates
 * - CORS and security middleware
 * - Error handling
 */

import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Import route modules
import tallyWebhookRouter from './routes/tallyWebhook.route';
import submissionsRouter from './routes/submissions.route';

//----------------------------------------
// Server Setup
//----------------------------------------

// Initialize Express and HTTP server
const app = express();
const server = http.createServer(app);

// Configure Socket.IO with CORS settings
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

//----------------------------------------
// Middleware Configuration
//----------------------------------------

// Configure CORS for API requests
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Configure request body parsing
// Increased limits for handling PDF uploads and large form submissions
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

//----------------------------------------
// Socket.IO Configuration
//----------------------------------------

// Setup Socket.IO connection handlers
io.on('connection', (socket) => {
  console.log('A client connected to Socket.IO');
  
  socket.on('disconnect', () => {
    console.log('Client disconnected from Socket.IO');
  });
});

// Make Socket.IO instance available to route handlers
app.set('io', io);

//----------------------------------------
// Routes
//----------------------------------------

// Tally.so webhook routes for form submission processing
app.use('/api/webhook/tally', tallyWebhookRouter);

// Submission data routes for dashboard and API access
app.use('/api/submissions', submissionsRouter);

// Health check endpoint for monitoring
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    message: 'Server is healthy',
    timestamp: new Date().toISOString()
  });
});

//----------------------------------------
// Error Handling
//----------------------------------------

// Global error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

//----------------------------------------
// Server Startup
//----------------------------------------

// Start the server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log(`For testing with ngrok, run: ngrok http ${PORT}`);
});

// Export app and io for testing and module imports
export { app, io };
