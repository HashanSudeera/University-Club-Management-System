import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import axios from "axios";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";

const API_BASE_URL = "http://localhost:4000";

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  loading: false,
  connected: false,
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  deleteNotification: async () => {},
  clearAllNotifications: async () => {},
  refreshNotifications: async () => {},
});

export const NotificationProvider = ({ children }) => {
  const { auth } = useAuth();
  const accessToken = auth?.accessToken || null;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  const refreshNotifications = useCallback(async () => {
    if (!accessToken) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        withCredentials: true,
      });

      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  // Initial fetch + Socket.IO lifecycle tied to accessToken
  useEffect(() => {
    if (!accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const loadInitial = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          withCredentials: true,
        });
        if (!cancelled) {
          setNotifications(res.data?.notifications || []);
          setUnreadCount(res.data?.unreadCount || 0);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to fetch notifications:", error);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitial();

    const socket = io(API_BASE_URL, {
      auth: { token: accessToken },
      withCredentials: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      if (!cancelled) setConnected(true);
    });

    socket.on("disconnect", () => {
      if (!cancelled) setConnected(false);
    });

    socket.on("connect_error", () => {
      if (!cancelled) setConnected(false);
    });

    socket.on("notification:new", (incoming) => {
      if (!incoming || !incoming._id) return;

      setNotifications((prev) => {
        if (prev.some((item) => item._id === incoming._id)) {
          return prev;
        }
        return [incoming, ...prev].slice(0, 40);
      });

      if (!incoming.isRead) {
        setUnreadCount((prev) => prev + 1);
      }

      toast(
        `${incoming.title}: ${incoming.message}`,
        {
          icon: "🔔",
          duration: 4500,
        }
      );
    });

    return () => {
      cancelled = true;
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      setConnected(false);
    };
  }, [accessToken]);

  const markAsRead = useCallback(
    async (notificationId) => {
      if (!accessToken || !notificationId) return;

      let wasUnread = false;
      setNotifications((prev) =>
        prev.map((item) => {
          if (item._id === notificationId && !item.isRead) {
            wasUnread = true;
            return { ...item, isRead: true, readAt: new Date().toISOString() };
          }
          return item;
        })
      );
      if (wasUnread) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      try {
        const res = await axios.patch(
          `${API_BASE_URL}/api/notifications/${notificationId}/read`,
          {},
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            withCredentials: true,
          }
        );
        if (typeof res.data?.unreadCount === "number") {
          setUnreadCount(res.data.unreadCount);
        }
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
        refreshNotifications();
      }
    },
    [accessToken, refreshNotifications]
  );

  const markAllAsRead = useCallback(async () => {
    if (!accessToken) return;

    setNotifications((prev) =>
      prev.map((item) =>
        item.isRead
          ? item
          : { ...item, isRead: true, readAt: new Date().toISOString() }
      )
    );
    setUnreadCount(0);

    try {
      await axios.patch(
        `${API_BASE_URL}/api/notifications/read-all`,
        {},
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          withCredentials: true,
        }
      );
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      refreshNotifications();
    }
  }, [accessToken, refreshNotifications]);

  const deleteNotification = useCallback(
    async (notificationId) => {
      if (!accessToken || !notificationId) return;

      setNotifications((prev) => prev.filter((item) => item._id !== notificationId));

      try {
        const res = await axios.delete(
          `${API_BASE_URL}/api/notifications/${notificationId}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            withCredentials: true,
          }
        );
        if (typeof res.data?.unreadCount === "number") {
          setUnreadCount(res.data.unreadCount);
        }
      } catch (error) {
        console.error("Failed to delete notification:", error);
        refreshNotifications();
      }
    },
    [accessToken, refreshNotifications]
  );

  const clearAllNotifications = useCallback(async () => {
    if (!accessToken) return;

    setNotifications([]);
    setUnreadCount(0);

    try {
      await axios.delete(`${API_BASE_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        withCredentials: true,
      });
    } catch (error) {
      console.error("Failed to clear notifications:", error);
      refreshNotifications();
    }
  }, [accessToken, refreshNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications: accessToken ? notifications : [],
        unreadCount: accessToken ? unreadCount : 0,
        loading,
        connected: accessToken ? connected : false,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => useContext(NotificationContext);
