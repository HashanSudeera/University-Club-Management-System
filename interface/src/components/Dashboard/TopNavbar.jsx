import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  User,
  LogOut,
  ChevronDown,
  CheckCheck,
  Trash2,
  X,
  Megaphone,
  CalendarDays,
  FileText,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  EyeOff,
  Award,
  UserPlus,
} from 'lucide-react';
import axios from 'axios';
import Logo from '/clublink.svg';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useNavigate, Link } from 'react-router-dom';
import UserAvatar from '../UserAvatar';

const NOTIFICATION_STYLES = {
  ADMIN_REQUEST: {
    Icon: ShieldAlert,
    boxClass: 'bg-amber-100 text-amber-700',
  },
  CLUB_APPROVED: {
    Icon: CheckCircle2,
    boxClass: 'bg-emerald-100 text-emerald-700',
  },
  CLUB_REJECTED: {
    Icon: XCircle,
    boxClass: 'bg-red-100 text-red-600',
  },
  CLUB_VISIBILITY: {
    Icon: EyeOff,
    boxClass: 'bg-amber-100 text-amber-800',
  },
  CLUB_DELETED: {
    Icon: Trash2,
    boxClass: 'bg-red-100 text-red-600',
  },
  CLUB_JOIN: {
    Icon: UserPlus,
    boxClass: 'bg-sky-100 text-sky-700',
  },
  ANNOUNCEMENT: {
    Icon: Megaphone,
    boxClass: 'bg-blue-100 text-blue-700',
  },
  CLUB_EVENT: {
    Icon: CalendarDays,
    boxClass: 'bg-purple-100 text-purple-700',
  },
  CLUB_POST: {
    Icon: FileText,
    boxClass: 'bg-indigo-100 text-indigo-700',
  },
  PROMOTION: {
    Icon: Award,
    boxClass: 'bg-yellow-100 text-amber-700',
  },
  GENERAL: {
    Icon: Bell,
    boxClass: 'bg-slate-100 text-slate-600',
  },
};

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const seconds = Math.max(0, Math.floor(diffMs / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString();
};

const TopNavbar = () => {
  const { auth, setAuth } = useAuth();
  const {
    notifications,
    unreadCount,
    loading: loadingNotifications,
    connected,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications();
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setIsNotifOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggleNotifications = () => {
    setIsMenuOpen(false);
    setIsNotifOpen((prev) => !prev);
  };

  const handleToggleProfileMenu = () => {
    setIsNotifOpen(false);
    setIsMenuOpen((prev) => !prev);
  };

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }
    setIsNotifOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleGoToProfile = () => {
    setIsMenuOpen(false);
    navigate('/userprofile');
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    setIsNotifOpen(false);
    try {
      await axios.post(
        'http://localhost:4000/api/auth/logout',
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setAuth(null);
      navigate('/login');
    }
  };

  const fullName = auth?.user?.firstName
    ? `${auth.user.firstName} ${auth.user.lastName || ''}`.trim()
    : 'User';

  return (
    <header className="h-[64px] md:h-[72px] bg-blue-900 text-white flex items-center justify-between px-4 md:px-6 shrink-0 relative z-30 shadow-md">
      {/* Logo & Brand Name */}
      <Link to="/">
        <div className="flex items-center gap-2 md:gap-3 absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0">
          <img src={Logo} alt="Logo" className="w-7 md:w-9 shrink-0" />
          <div>
            <h1 className="text-yellow-500 text-[20px] md:text-[25px] leading-tight font-bold whitespace-nowrap">
              Club Link
            </h1>
            <p className="text-[9px] md:text-[10px] text-blue-100 hidden sm:block leading-none mt-0.5">
              University Club Management System
            </p>
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-3 md:gap-6 ml-auto">
        {/* Notifications Bell Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-label="Notifications"
            aria-haspopup="menu"
            aria-expanded={isNotifOpen}
            className={`relative p-2 rounded-full transition-colors cursor-pointer ${
              isNotifOpen ? 'bg-blue-700' : 'bg-blue-800 hover:bg-blue-700'
            }`}
          >
            <Bell size={18} className="md:w-5 md:h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-blue-900 leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div
              role="menu"
              className="fixed sm:absolute right-3 sm:right-0 top-[68px] sm:top-auto sm:mt-2 w-[calc(100vw-24px)] sm:w-96 max-w-sm bg-white rounded-2xl shadow-2xl border border-blue-100 text-[#0b1b32] z-50 overflow-hidden"
            >
              {/* Dropdown Header */}
              <div className="px-4 py-3 bg-[#031428] text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell size={16} className="text-[#f0c05a] shrink-0" />
                  <h3 className="text-sm font-bold truncate">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-bold bg-[#f0c05a] text-[#031428] px-2 py-0.5 rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                  <span
                    title={connected ? 'Live updates connected' : 'Reconnecting...'}
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      connected ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      title="Mark all as read"
                      className="text-[11px] font-semibold text-blue-200 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck size={13} />
                      <span className="hidden xs:inline">Read all</span>
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllNotifications}
                      title="Clear all notifications"
                      className="text-blue-200 hover:text-red-300 p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Notifications List */}
              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                {loadingNotifications && notifications.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400 font-medium">
                    Loading notifications...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-12 px-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-400 flex items-center justify-center mx-auto mb-3">
                      <Bell size={22} />
                    </div>
                    <p className="text-sm font-bold text-[#0b1b32]">
                      You&apos;re all caught up!
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      New club alerts, events, and announcements will appear here in real time.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const style =
                      NOTIFICATION_STYLES[item.type] || NOTIFICATION_STYLES.GENERAL;
                    const ItemIcon = style.Icon;

                    return (
                      <div
                        key={item._id}
                        className={`px-4 py-3 flex items-start gap-3 transition-colors group relative ${
                          item.isRead
                            ? 'bg-white hover:bg-slate-50'
                            : 'bg-blue-50/70 hover:bg-blue-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleNotificationClick(item)}
                          className="flex items-start gap-3 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${style.boxClass}`}
                          >
                            <ItemIcon size={16} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-xs leading-snug line-clamp-1 ${
                                  item.isRead
                                    ? 'font-semibold text-slate-700'
                                    : 'font-bold text-[#0b1b32]'
                                }`}
                              >
                                {item.title}
                              </p>
                              {!item.isRead && (
                                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1" />
                              )}
                            </div>

                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                              {item.message}
                            </p>

                            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-medium">
                              <span>{formatRelativeTime(item.createdAt)}</span>
                              {item.club?.club_name && (
                                <>
                                  <span>•</span>
                                  <span className="text-blue-600 font-semibold truncate">
                                    {item.club.club_name}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(item._id);
                          }}
                          title="Delete notification"
                          aria-label="Delete notification"
                          className="p-1 text-slate-300 hover:text-red-500 rounded-md hover:bg-red-50 transition-colors cursor-pointer shrink-0 opacity-70 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative pl-2 border-l border-blue-800/80" ref={dropdownRef}>
          <button
            type="button"
            onClick={handleToggleProfileMenu}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            className="flex items-center gap-3 rounded-xl px-1.5 py-1 hover:bg-blue-800/60 transition-colors cursor-pointer focus:outline-none"
          >
            <div className="hidden md:block text-right">
              <p className="font-bold text-large-body leading-tight">
                {auth?.user?.firstName || 'User'}
              </p>
              {auth?.role && (
                <p className="text-regular-body text-blue-200">{auth.role}</p>
              )}
            </div>

            <UserAvatar
              src={auth?.user?.profilePhoto}
              name={fullName}
              sizeClass="w-10 h-10"
              fallbackClassName="bg-blue-100 text-blue-500 shadow-inner"
              fallbackIcon={<User size={22} />}
            />

            <ChevronDown
              size={16}
              className={`hidden sm:block text-blue-200 transition-transform duration-150 ${
                isMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-blue-100 py-1.5 text-[#0b1b32] z-50"
            >
              <div className="px-4 py-2.5 border-b border-gray-100">
                <p className="text-sm font-bold text-[#0b1b32] truncate">{fullName}</p>
                {auth?.user?.email && (
                  <p className="text-xs text-gray-400 truncate">{auth.user.email}</p>
                )}
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={handleGoToProfile}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#0b1b32] hover:bg-blue-50 transition-colors cursor-pointer text-left"
              >
                <User size={16} className="text-blue-600" />
                User Profile
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left border-t border-gray-100"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopNavbar;
