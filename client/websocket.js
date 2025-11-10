export const socket = io(); // Connects to the same server automatically


socket.on('connect', () => {
  console.log('🟢 Connected to server:', socket.id);
});