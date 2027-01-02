import cron from "node-cron";
import Event from "../models/Event.js";
import EventRegister from "../models/EventRegister.js";
import { deleteFromCloudinary, isCloudinaryUrl } from "./cloudinary.js";

// Automatically complete past events
export const updateCompletedEvents = async () => {
  try {
    console.log("[CRON] Checking for past events...");

    const today = new Date();

    // Beginning of the current day
    today.setHours(0, 0, 0, 0);

    const result = await Event.updateMany(
      {
        date: { $lt: today },
        status: "Ongoing",
      },
      {
        $set: {
          status: "completed",
        },
      },
      {
        runValidators: true,
      }
    );

    console.log(
      `[CRON] ${result.modifiedCount} events marked as completed.`
    );

  } catch (error) {
    console.error(
      "[CRON Error] Failed to update event status:",
      error.message
    );
  }
};

// Start the cron scheduler
export const startTicketCleanup = () => {

  // Check every day at midnight
  cron.schedule("0 0 * * *", () => {
    updateCompletedEvents();
  });

  // Check immediately when the server starts
  updateCompletedEvents();

  console.log("[CRON] Automatic event completion started.");
};