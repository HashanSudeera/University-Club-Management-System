import http from "http";
import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRoutes from "./routes/auth.js";
import { PORT, MONGO_URL } from "./config.js";
import eventRoutes from "./routes/event.js";
import eventRegisterRoutes from "./routes/eventRegisterRoutes.js";

import adminRoutes from "./routes/admin.js";
import clubadminRoutes from "./routes/clubAdmin.js";
import clubRoutes from "./routes/club.js";
import { startTicketCleanup } from "./utils/ticketCleanup.js";
import { initSocket } from "./utils/socket.js";

import userRoutes from "./routes/userRoutes.js";
import announcementRoutes from "./routes/announcementRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import universityAdminRoutes from "./routes/universityAdmin.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";

const app = express();
const httpServer = http.createServer(app);

app.use(
  cors({
    origin: "http://localhost:5173", //frontend URL
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use("/tickets", express.static("tickets"));
app.use("/uploads", express.static("uploads"));

//middleware
app.use((req, res, next) => {
  console.log(`Path : ${req.path} | Method : ${req.method}`);
  next();
});

//ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/eventRegisters", eventRegisterRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/clubadmin", clubadminRoutes);
app.use("/api/clubs", clubRoutes);
app.use("/api/users", userRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/universityadmin", universityAdminRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/public", publicRoutes);

// Initialize Socket.IO with JWT auth
initSocket(httpServer);

//connect Mongo database
mongoose
  .connect(MONGO_URL)
  .then(() => {
    httpServer.listen(PORT, () => {
      console.log(`listening on port ${PORT} & DB connected (Socket.IO ready)`);
      startTicketCleanup();
    });
  })
  .catch((error) => {
    console.log(error);
  });
