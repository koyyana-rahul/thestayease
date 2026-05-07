const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const http = require("http");
const mongoose = require("mongoose");
const createApp = require("./app");
const { connectDB } = require("./config/db");

const PORT = process.env.PORT || 5000;

const app = createApp();
const server = http.createServer(app);

// Attach Socket.io
const { Server } = require("socket.io");
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "*" },
});
io.on("connection", (socket) => {
  console.log("socket connected", socket.id);
  socket.on("disconnect", () => console.log("socket disconnected", socket.id));
});

async function start() {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start();

// graceful shutdown
process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down");
  await mongoose.disconnect();
  server.close(() => process.exit(0));
});
