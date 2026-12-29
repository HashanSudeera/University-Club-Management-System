import Notification from "../models/Notification.js";
import { createAndEmitNotification } from "../utils/notify.js";

// 1. Get notifications for the logged-in user
export const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient_id: userId })
        .populate("sender", "firstName lastName profilePhoto")
        .populate("club", "club_name club_id")
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      Notification.countDocuments({
        recipient_id: userId,
        isRead: false,
      }),
    ]);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications",
    });
  }
};

// 2. Mark one notification as read
export const markNotificationAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = req.params.id;

    const notification = await Notification.findOneAndUpdate(
      {
        _id: notificationId,
        recipient_id: userId,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { new: true }
    )
      .populate("sender", "firstName lastName profilePhoto")
      .populate("club", "club_name club_id");

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const unreadCount = await Notification.countDocuments({
      recipient_id: userId,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
      unreadCount,
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification",
    });
  }
};

// 3. Mark all notifications as read
export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      {
        recipient_id: userId,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      unreadCount: 0,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications",
    });
  }
};

// 4. Delete a single notification
export const deleteNotification = async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = req.params.id;

    const deleted = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient_id: userId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const unreadCount = await Notification.countDocuments({
      recipient_id: userId,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      message: "Notification deleted",
      deletedId: notificationId,
      unreadCount,
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notification",
    });
  }
};

// 5. Clear all notifications for the logged-in user
export const clearAllNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.deleteMany({ recipient_id: userId });

    return res.status(200).json({
      success: true,
      message: "All notifications cleared",
      unreadCount: 0,
    });
  } catch (error) {
    console.error("Clear notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to clear notifications",
    });
  }
};

// 6. Helper retained for compatibility with announcement creation
export const createAnnouncementNotification = async ({
  recipientId,
  senderId,
  clubMongoId,
  announcementMongoId,
  announcementTitle,
}) =>
  createAndEmitNotification({
    recipientId,
    senderId,
    clubId: clubMongoId,
    type: "ANNOUNCEMENT",
    title: "New Club Announcement",
    message: announcementTitle,
    link: "/announcements",
    referenceId: announcementMongoId,
  });
