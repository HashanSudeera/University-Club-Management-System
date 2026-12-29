import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET } from "../config.js";
import User from "../models/User.js";

let io = null;

/**
 * Attaches Socket.IO to the HTTP server with JWT authentication.
 * Each authenticated socket joins its private `user:<id>` and `role:<role>` rooms.
 */
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: "http://localhost:5173",
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith("Bearer ")
          ? socket.handshake.headers.authorization.split(" ")[1]
          : null);

      if (!rawToken) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(rawToken, ACCESS_TOKEN_SECRET);
      const user = await User.findById(decoded.id).select("_id role").lean();

      if (!user) {
        return next(new Error("User no longer exists"));
      }

      socket.userId = String(user._id);
      socket.userRole = user.role;
      next();
    } catch {
      next(new Error("Invalid or expired socket token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.userId}`);
    if (socket.userRole) {
      socket.join(`role:${socket.userRole}`);
    }
    console.log(`Socket connected: user:${socket.userId} (${socket.userRole})`);

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: user:${socket.userId}`);
    });
  });

  return io;
};

export const getIO = () => io;

export const emitNotificationToUser = (userId, notification) => {
  if (!io || !userId || !notification) return;
  io.to(`user:${String(userId)}`).emit("notification:new", notification);
};
