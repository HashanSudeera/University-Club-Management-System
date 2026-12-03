import express from 'express';
import mongoose from 'mongoose';
import cookieParser from "cookie-parser";
import cors from "cors";

import authRoutes from "./routes/auth.js";
import { PORT, MONGO_URL } from './config.js';
import eventRoutes from "./routes/event.js";
import eventRegisterRoutes from "./routes/eventRegisterRoutes.js";

import adminRoutes from './routes/admin.js';
import clubadminRoutes from './routes/clubAdmin.js';
import clubRoutes from "./routes/club.js";
import { startTicketCleanup } from "./utils/ticketCleanup.js";

import userRoutes from "./routes/userRoutes.js";
import announcementRoutes from "./routes/announcementRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import universityAdminRoutes from "./routes/universityAdmin.js";



const app = express();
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

//mmiddleware
app.use((req, res, next) => {
    console.log(`Path : ${req.path} | Method : ${req.method}`);
    next();
})

//ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/events",eventRoutes);
app.use("/api/eventRegisters", eventRegisterRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/clubadmin", clubadminRoutes);
app.use("/api/clubs", clubRoutes);
app.use("/api/users", userRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/universityadmin", universityAdminRoutes);

//connect Mongo database
mongoose.connect(MONGO_URL)
    .then(() => {
        app.listen(PORT, () => {
            console.log(`listeneing on port ${PORT} & DB connected`);
            startTicketCleanup();
        })
    })
    .catch((error) => {
        console.log(error);
    })
