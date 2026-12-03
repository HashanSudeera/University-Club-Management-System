
import Notification from "../models/Notification.js";
import getNextSequence from "../utils/generateId.js";

// 1. Get notifications for the logged-in user
export const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const notifications = await Notification.find({
      recipient_id: userId
    })
      .populate("sender", "firstName lastName")
      .populate("club", "club_name")
      .sort({ createdAt: -1 })
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient_id: userId,
      isRead: false
    });

    return res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications
    });

  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications"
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
        recipient_id: userId
      },
      {
        isRead: true,
        readAt: new Date()
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification
    });

  } catch (error) {
    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification"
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
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read"
    });

  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications"
    });
  }
};


// 4. Create a notification for one club member
export const createAnnouncementNotification = async ({
  recipientId,
  senderId,
  clubMongoId,
  announcementMongoId,
  announcementTitle
}) => {
  const notificationId = await getNextSequence(
    "notification_id",
    "NOTI"
  );

  return Notification.create({
    notifi_id: notificationId,
    recipient: "personal",
    recipient_id: recipientId,
    sender: senderId,
    club: clubMongoId,
    type: "ANNOUNCEMENT",
    title: "New Club Announcement",
    message: announcementTitle,
    referenceId: announcementMongoId
  });
};