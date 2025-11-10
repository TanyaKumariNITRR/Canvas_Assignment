const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;

// Serve static frontend
app.use(express.static(path.join(__dirname, '../client')));

// WebSocket connections
io.on('connection', (socket) => {
  console.log('🟢 User connected:', socket.id);

  // When one client sends a draw event
  socket.on('draw', (data) => {
    // Broadcast to all other connected clients
    socket.broadcast.emit('draw', data);
  });

  socket.on('disconnect', () => {
    console.log('🔴 User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
