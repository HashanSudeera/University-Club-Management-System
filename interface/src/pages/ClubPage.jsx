import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import TopNavbar from '../components/Dashboard/TopNavbar';
import SideNavbar from '../components/Dashboard/SideNavbar';
import ImageUploadModal from '../components/ImageUploadModal';

const API_BASE_URL = 'http://localhost:4000';

// Roles allowed to see the Edit Mode switch
const ADMIN_ROLES = ['ADMIN', 'Club Admin', 'PRESIDENT', 'OWNER'];

// Helper to handle both full URLs and relative backend paths (e.g., "uploads/banner.jpg")
const getImageUrl = (path, fallback = '') => {
  if (!path) return fallback;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
    return path;
  }
  return `${API_BASE_URL}/${path}`;
};

// Helper to get initials from a name
const getInitials = (name = 'U') => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Helper to get current logged-in user from localStorage ('user' object or JWT 'token')
const getCurrentUser = () => {
  try {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      return JSON.parse(storedUser);
    }

    const token = localStorage.getItem('token');
    if (token && token.split('.').length === 3) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    }
  } catch (err) {
    console.error('Failed to parse user info:', err);
  }
  return null;
};

function ClubPage() {
  const { id } = useParams();

  const [club, setClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [postText, setPostText] = useState('');

  // Always starts in Public View (false)
  const [isEditMode, setIsEditMode] = useState(false);

  // Modal states
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [showPostMediaModal, setShowPostMediaModal] = useState(false);

  const currentUser = useMemo(() => getCurrentUser(), []);

  useEffect(() => {
    // Reset to Public View whenever switching to a different club
    setIsEditMode(false);

    const fetchClub = async () => {
      try {
        setLoading(true);
        setError('');
        const token = localStorage.getItem('token');

        const res = await axios.get(`${API_BASE_URL}/api/clubs/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        setClub(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load club details.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchClub();
    }
  }, [id]);

  // Determine if the current user is a Club Admin
  const isClubAdmin = useMemo(() => {
    if (!club || !currentUser) return false;

    const currentUserId = currentUser._id || currentUser.id || currentUser.userId;
    if (!currentUserId) return false;

    // 1. Check if user is the club creator
    const creatorId = typeof club.createdBy === 'object' ? club.createdBy?._id : club.createdBy;
    if (creatorId && String(creatorId) === String(currentUserId)) {
      return true;
    }

    // 2. Check if user has an admin role in club.membership
    const membersList = club.membership || [];
    const userMembership = membersList.find((m) => {
      const memberUserId = typeof m.user === 'object' ? m.user?._id : m.user || m.userId;
      return memberUserId && String(memberUserId) === String(currentUserId);
    });

    if (userMembership?.role && ADMIN_ROLES.includes(userMembership.role.toUpperCase())) {
      return true;
    }

    return false;
  }, [club, currentUser]);

  // Edit controls only render if user is a Club Admin AND Edit Mode is active
  const canEdit = isClubAdmin && isEditMode;

  // Text-only post publish
  const handlePublishPost = async () => {
    if (!postText.trim() || !club || !canEdit) return;

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_BASE_URL}/api/content/posts/${club._id}`,
        { content: postText.trim() },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );

      setClub((prev) => ({
        ...prev,
        club_post: [res.data, ...(prev.club_post || [])],
      }));
      setPostText('');
    } catch (err) {
      console.error('Failed to publish post:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
        <TopNavbar />
        <div className="flex flex-1">
          <SideNavbar />
          <main className="flex-1 flex items-center justify-center p-8">
            <p className="text-sm font-semibold text-gray-500">Loading club details...</p>
          </main>
        </div>
      </div>
    );
  }

  if (error || !club) {
    return (
      <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
        <TopNavbar />
        <div className="flex flex-1">
          <SideNavbar />
          <main className="flex-1 flex flex-col items-center justify-center p-8 gap-3">
            <p className="text-sm font-semibold text-red-500">{error || 'Club not found'}</p>
            <Link to="/explore" className="text-xs font-semibold text-blue-600 hover:underline">
              ← Back to Club Explore
            </Link>
          </main>
        </div>
      </div>
    );
  }

  const announcements = club.announcement || [];
  const events = club.event || [];
  const activities = club.club_post || [];
  const members = club.membership || [];

  return (
    <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
      {/* Top Navigation */}
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        {/* Sidebar Navigation */}
        <SideNavbar />

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* ==================== ADMIN VIEW MODE SWITCHER ==================== */}
            {isClubAdmin && (
              <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isEditMode ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  <span className="text-xs font-bold text-[#0b1b32]">
                    {isEditMode ? 'Edit Mode Active' : 'Public View'}
                  </span>
                  <span className="text-xs text-gray-400 hidden sm:inline">
                    {isEditMode
                      ? '• You can now update club info, posts, events, and announcements.'
                      : '• You are viewing this page as club members and visitors see it.'}
                  </span>
                </div>

                {/* Toggle Switch */}
                <div className="flex items-center gap-3">
                  <span
                    onClick={() => setIsEditMode(false)}
                    className={`text-xs font-semibold cursor-pointer transition-colors ${
                      !isEditMode ? 'text-[#0b1b32]' : 'text-gray-400'
                    }`}
                  >
                    Public View
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEditMode}
                    aria-label="Toggle Edit Mode"
                    onClick={() => setIsEditMode((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none cursor-pointer ${
                      isEditMode ? 'bg-[#0b1b32]' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                        isEditMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>

                  <span
                    onClick={() => setIsEditMode(true)}
                    className={`text-xs font-semibold cursor-pointer transition-colors ${
                      isEditMode ? 'text-[#0b1b32]' : 'text-gray-400'
                    }`}
                  >
                    Edit Mode
                  </span>
                </div>
              </div>
            )}

            {/* ==================== HERO / HEADER CARD ==================== */}
            <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-200 bg-[#0b1b32]">
              {/* Banner Image */}
              <div
                className="w-full h-52 md:h-[260px] bg-cover bg-center relative bg-slate-800"
                style={{
                  backgroundImage: `url('${getImageUrl(club.banner_path, '/sports.jpg')}')`,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1b32]/80 via-black/20 to-transparent" />

                {/* Category Pill */}
                {club.category && (
                  <span className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-white/20 uppercase tracking-wider">
                    {club.category}
                  </span>
                )}

                {/* Edit Banner Button (Edit Mode Only) */}
                {canEdit && (
                  <button
                    onClick={() => setShowBannerModal(true)}
                    className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 backdrop-blur-sm text-white text-xs font-medium px-3.5 py-2 rounded-lg border border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h4l2-2h6l2 2h4v12H3V7z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                    Edit Banner
                  </button>
                )}
              </div>

              {/* Dark Navy Club Info Bar */}
              <div className="px-6 py-4 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shrink-0 shadow-md border-2 border-slate-700 overflow-hidden">
                    {club.logo_path ? (
                      <img
                        src={getImageUrl(club.logo_path)}
                        alt={club.club_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-extrabold text-[#0b1b32]">
                        {getInitials(club.club_name)}
                      </span>
                    )}
                  </div>
                  <div>
                    <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                      {club.club_name}
                    </h1>
                    <p className="text-slate-300 text-xs md:text-sm max-w-md leading-snug mt-0.5">
                      {club.description || 'No description available for this club.'}
                    </p>
                  </div>
                </div>

                {/* Right: Roster Avatars + Action Buttons */}
                <div className="flex flex-wrap items-center gap-5 w-full lg:w-auto justify-between lg:justify-end">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {members.slice(0, 3).map((m, idx) => (
                        <div
                          key={m._id || idx}
                          className="w-7 h-7 rounded-full bg-sky-400 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-bold text-[#0b1b32]"
                        >
                          {getInitials(m.user?.name || m.name || 'M')}
                        </div>
                      ))}
                      {members.length > 3 && (
                        <div className="w-7 h-7 rounded-full bg-slate-700 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-semibold text-white">
                          +{members.length - 3}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {members.length} Total Roster
                    </span>
                  </div>

                  {/* Admin Action Buttons (Edit Mode Only) */}
                  {canEdit && (
                    <div className="flex items-center gap-2.5">
                      <Link to={`/clubmanage/${club._id}`}>
                        <button className="bg-slate-800/90 hover:bg-slate-700 text-white text-xs font-medium px-4 py-2.5 rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
                          </svg>
                          Manage Club
                        </button>
                      </Link>

                      <button className="bg-white hover:bg-gray-100 text-[#0b1b32] text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        Edit Info
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ==================== TOP ROW: ANNOUNCEMENTS & EVENTS ==================== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Latest Announcements */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-bold text-[#0b1b32]">Latest Announcements</h2>
                    <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      {announcements.length} Active
                    </span>
                  </div>
                  {canEdit && (
                    <button className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                      + New
                    </button>
                  )}
                </div>

                <hr className="border-gray-100 mb-4" />

                {announcements.length === 0 ? (
                  <div className="flex-1 bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300 flex items-center justify-center">
                    <p className="text-gray-400 text-xs">No announcements posted yet.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {announcements.map((item) => (
                      <div
                        key={item._id}
                        className="p-4 rounded-xl border border-gray-100 bg-[#fafbfd] hover:border-gray-200 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                item.priority === 'URGENT'
                                  ? 'bg-red-500 text-white'
                                  : 'bg-blue-100 text-blue-600'
                              }`}
                            >
                              {item.priority || 'UPDATE'}
                            </span>
                            <span className="text-[11px] text-gray-400">
                              {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                            </span>
                          </div>
                        </div>

                        <h3 className="text-sm font-bold text-[#0b1b32] mb-1">
                          {item.title || 'Announcement'}
                        </h3>
                        <p className="text-xs text-gray-500 leading-relaxed">
                          {item.content || item.message || item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Upcoming Events */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-bold text-[#0b1b32]">Upcoming Events</h2>
                    <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {events.length} Scheduled
                    </span>
                  </div>
                  {canEdit && (
                    <button className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                      + Add Event
                    </button>
                  )}
                </div>

                <hr className="border-gray-100 mb-4" />

                {events.length === 0 ? (
                  <div className="flex-1 bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300 flex items-center justify-center">
                    <p className="text-gray-400 text-xs">No upcoming events scheduled.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {events.map((event) => {
                      const eventDate = event.date ? new Date(event.date) : null;
                      const month = eventDate
                        ? eventDate.toLocaleString('en-US', { month: 'short' }).toUpperCase()
                        : 'TBA';
                      const day = eventDate ? eventDate.getDate() : '--';

                      return (
                        <div
                          key={event._id}
                          className="p-4 rounded-xl border border-gray-100 bg-[#fafbfd] hover:border-gray-200 transition-colors flex gap-4 items-start"
                        >
                          <div className="bg-[#0b1b32] text-white rounded-xl w-12 h-14 flex flex-col items-center justify-center shrink-0 shadow-sm">
                            <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                              {month}
                            </span>
                            <span className="text-lg font-bold leading-tight">{day}</span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-bold text-[#0b1b32] leading-snug">
                                {event.title || event.event_name || 'Club Event'}
                              </h3>
                              {event.category && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded shrink-0 bg-blue-100 text-blue-600">
                                  {event.category}
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-gray-400 mt-1">
                              {event.time || 'Time TBA'} • {event.location || 'Campus'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ==================== BOTTOM ROW: ACTIVITIES & MEMBERS ==================== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Recent Activities */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[16px] font-bold text-[#0b1b32]">Recent Activities</h2>
                  {canEdit && (
                    <button className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">
                      Feed Moderation
                    </button>
                  )}
                </div>

                {/* Create Post Box (Edit Mode Only) */}
                {canEdit && (
                  <div className="border border-gray-200 rounded-xl p-3.5 bg-[#fafbfd] mb-5">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#0b1b32] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {getInitials(club.createdBy?.name || 'A')}
                      </div>
                      <textarea
                        rows="2"
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                        placeholder="Share a club achievement, event highlight, or update..."
                        className="w-full bg-transparent text-xs text-gray-700 placeholder-gray-400 resize-none focus:outline-none pt-1.5"
                      />
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-200/70">
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => setShowPostMediaModal(true)}
                          className="text-xs text-gray-500 hover:text-[#0b1b32] flex items-center gap-1 cursor-pointer"
                        >
                          <span>🖼️</span> Media
                        </button>
                        <button className="text-xs text-gray-500 hover:text-[#0b1b32] flex items-center gap-1 cursor-pointer">
                          <span>🏆</span> Milestone
                        </button>
                      </div>
                      <button
                        onClick={handlePublishPost}
                        className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-4 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Publish
                      </button>
                    </div>
                  </div>
                )}

                {/* Activity Feed */}
                {activities.length === 0 ? (
                  <div className="bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300">
                    <p className="text-gray-400 text-xs">No club posts yet.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activities.map((post) => (
                      <div key={post._id} className="border border-gray-100 rounded-xl p-4 bg-white">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 font-bold text-xs flex items-center justify-center">
                              {getInitials(post.authorName || post.author?.name || club.club_name)}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-[#0b1b32] leading-tight">
                                {post.authorName || post.author?.name || club.club_name}
                              </h4>
                              <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">
                                {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'JUST NOW'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-gray-600 leading-relaxed mb-3">
                          {post.content || post.caption || post.description}
                        </p>

                        {(post.image_path || post.image) && (
                          <img
                            src={getImageUrl(post.image_path || post.image)}
                            alt="Activity"
                            className="w-full h-56 object-cover rounded-xl border border-gray-100"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Club Members */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-bold text-[#0b1b32]">Club Members</h2>
                    <span className="text-xs text-gray-400 font-medium">
                      {members.length} Enrolled
                    </span>
                  </div>
                  {canEdit && (
                    <button className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                      + Invite
                    </button>
                  )}
                </div>

                <hr className="border-gray-100 mb-3" />

                {members.length === 0 ? (
                  <div className="bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300">
                    <p className="text-gray-400 text-xs">No members enrolled yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {members.map((member, index) => {
                      const memberName = member.user?.name || member.name || `Member ${index + 1}`;
                      const memberEmail = member.user?.email || member.email || '';
                      const memberRole = member.role || 'MEMBER';

                      return (
                        <div key={member._id || index} className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                              {getInitials(memberName)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0b1b32] truncate">{memberName}</p>
                              {memberEmail && (
                                <p className="text-xs text-gray-400 truncate">{memberEmail}</p>
                              )}
                            </div>
                          </div>

                          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 shrink-0 uppercase">
                            {memberRole}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Footer */}
                <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between">
                  {canEdit ? (
                    <Link
                      to={`/clubmanage/${club._id}`}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      View Full Roster ({members.length})
                    </Link>
                  ) : (
                    <span className="text-xs text-gray-400">
                      {members.length} Active {members.length === 1 ? 'Member' : 'Members'}
                    </span>
                  )}
                  <span className="text-[11px] text-gray-400">
                    Status: <span className="capitalize font-medium">{club.status}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== UPLOAD MODALS (EDIT MODE ONLY) ==================== */}
      {canEdit && (
        <>
          {/* 1. Update Banner Modal */}
          <ImageUploadModal
            isOpen={showBannerModal}
            onClose={() => setShowBannerModal(false)}
            title="Update Club Banner"
            uploadUrl={`${API_BASE_URL}/api/clubs/${club._id}/banner`}
            method="put"
            fieldName="banner"
            onSuccess={(updatedClub) =>
              setClub((prev) => ({ ...prev, banner_path: updatedClub.banner_path }))
            }
          />

          {/* 2. Upload Club Post with Media Modal */}
          <ImageUploadModal
            isOpen={showPostMediaModal}
            onClose={() => setShowPostMediaModal(false)}
            title="Share Photo Post"
            uploadUrl={`${API_BASE_URL}/api/content/posts/${club._id}`}
            method="post"
            fieldName="image"
            showCaption={true}
            initialCaption={postText}
            onSuccess={(newPost) => {
              setClub((prev) => ({
                ...prev,
                club_post: [newPost, ...(prev.club_post || [])],
              }));
              setPostText('');
            }}
          />
        </>
      )}
    </div>
  );
}

export default ClubPage;