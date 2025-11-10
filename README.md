# Canvas

This project is a real-time collaborative drawing application that allows multiple users to draw together on the same canvas simultaneously.  
All drawings are synchronized live, so everyone can see updates instantly as others draw.

---

# Project Overview

The goal of this project is to build a multi-user drawing platform using WebSockets and HTML5 Canvas without relying on external frameworks or drawing libraries.  
It focuses on smooth rendering, synchronization, and handling concurrent edits efficiently.

---

# Features

- **Brush & Eraser Tools** – Choose colors and adjust stroke width.  
- **Real-Time Sync** – Every stroke appears instantly across all connected users.  
- **Cursor Indicators** – Shows where other users are currently drawing.  
- **Global Undo/Redo** – Works for all users across the shared canvas.  
- **User Management** – Displays connected users and assigns each a unique color.  
- **Conflict Handling** – Manages simultaneous edits without breaking the canvas state.

---

# Tech Stack

- **Frontend:** HTML, CSS, JavaScript (Canvas API)  
- **Backend:** Node.js, Express, WebSockets (Socket.io)  
- **Protocol:** Real-time data transfer using WebSocket events

---

# How to Run Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/collaborative-canvas.git
   cd collaborative-canvas
