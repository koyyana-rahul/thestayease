const path = require("path");
// load environment variables from server-level .env (placed in server/)
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const http = require("http");
const mongoose = require("mongoose");
const createApp = require("./app");
const { connectDB } = require("./config/db");

const PORT = Number(process.env.PORT || 5000);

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

// handle server errors such as EADDRINUSE
server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE") {
    console.error(
      `Port ${err.port || PORT} is already in use. Another process is listening on that port.`,
    );
    if (process.env.AUTO_PORT_FALLBACK === "true") {
      const fallback = (Number(err.port) || PORT) + 1;
      console.warn(
        `AUTO_PORT_FALLBACK enabled — attempting to listen on ${fallback}`,
      );
      server.listen(fallback);
      return;
    }
    console.error(
      "Stop the process using the port or set PORT in your environment (e.g., PORT=5001) and restart.",
    );
    // give nodemon/launcher a non-zero exit so it doesn't keep crashing silently
    process.exit(1);
  }

  console.error("Server error:", err);
  process.exit(1);
});

server.on("listening", () => {
  const addr = server.address();
  const port = typeof addr === "string" ? addr : addr.port;
  console.log(`Server running on port ${port}`);
});

async function start() {
  await connectDB();
  server.listen(PORT);
}

start();

// graceful shutdown
process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down");
  await mongoose.disconnect();
  server.close(() => process.exit(0));
});
