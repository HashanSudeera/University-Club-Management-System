import React, { useState } from 'react';
import TopNavbar from '../components/Dashboard/TopNavbar';
import SideNavbar from '../components/Dashboard/SideNavbar';
import { Link } from 'react-router-dom';

function ClubPage() {
  const [postText, setPostText] = useState('');

  // Mock data — replace with API data from your MERN backend
  const [announcements] = useState([
    {
      id: 1,
      tag: 'URGENT',
      tagStyle: 'bg-red-500 text-white',
      timestamp: 'Today, 07:30 AM',
      author: 'Admin Ian',
      title: 'Main Indoor Track & Weightroom Maintenance',
      body: 'The high-performance lifting bay will be closed for routine floor resurfacing until 1:00 PM tomorrow. Please utilize Annex B.',
      readReceipts: '52 Read Receipts (93%)',
      pinned: true,
    },
    {
      id: 2,
      tag: 'UPDATE',
      tagStyle: 'bg-blue-100 text-blue-600',
      timestamp: 'Yesterday',
      author: 'Admin Ian',
      title: 'New Performance Tracking Sensor Sync Available',
      body: 'All varsity sprint and endurance athletes are required to link their wearable monitors by Friday.',
      readReceipts: '44 Read Receipts (78%)',
      pinned: false,
    },
  ]);

  const [events] = useState([
    {
      id: 1,
      month: 'OCT',
      day: '18',
      title: 'Inter-Collegiate Athletics Championship',
      badge: 'MAJOR',
      badgeStyle: 'bg-amber-100 text-amber-700',
      time: '08:30 AM - 05:00 PM',
      location: 'Main Arena',
      registered: 42,
      capacity: 50,
    },
    {
      id: 2,
      month: 'OCT',
      day: '24',
      title: 'Nutrition & Aerobic Recovery Seminar',
      badge: 'WORKSHOP',
      badgeStyle: 'bg-blue-100 text-blue-600',
      time: '04:00 PM - 06:00 PM',
      location: 'Lecture Hall 3',
      registered: 28,
      capacity: 35,
    },
  ]);

  const [activities, setActivities] = useState([
    {
      id: 1,
      author: 'Sasha Grey',
      initials: 'SG',
      timeAgo: '3 HOURS AGO',
      category: 'STRENGTH TRAINING',
      content: 'Incredible session today with the morning crew! We pushed hard through the final relay drills.',
      image: '/sports.jpg',
    },
  ]);

  const [members] = useState([
    {
      id: 1,
      initials: 'MR',
      avatarBg: 'bg-blue-100 text-blue-700',
      name: 'Marcus Reed',
      email: 'marcus@campus.edu',
      role: 'ELITE ATHLETE',
      roleStyle: 'bg-blue-50 text-blue-600',
    },
    {
      id: 2,
      initials: 'EV',
      avatarBg: 'bg-sky-100 text-sky-700',
      name: 'Eliza Vance',
      email: 'eliza.v@campus.edu',
      role: 'TEAM CAPTAIN',
      roleStyle: 'bg-amber-50 text-amber-700',
    },
    {
      id: 3,
      initials: 'JT',
      avatarBg: 'bg-amber-100 text-amber-700',
      name: 'Julian Thorne',
      email: 'j.thorne@campus.edu',
      role: 'MEMBER',
      roleStyle: 'bg-gray-100 text-gray-600',
    },
  ]);

  const handlePublishPost = () => {
    if (!postText.trim()) return;
    const newPost = {
      id: Date.now(),
      author: 'Admin Ian',
      initials: 'AI',
      timeAgo: 'JUST NOW',
      category: 'CLUB UPDATE',
      content: postText.trim(),
      image: null,
    };
    setActivities([newPost, ...activities]);
    setPostText('');
  };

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
            {/* ==================== HERO / HEADER CARD ==================== */}
            <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-200 bg-[#0b1b32]">
              {/* Banner Image */}
              <div
                className="w-full h-52 md:h-[260px] bg-cover bg-center relative bg-slate-800"
                style={{ backgroundImage: "url('/sports.jpg')" }}
              >
                {/* Subtle dark gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1b32]/80 via-black/20 to-transparent" />

                {/* Edit Banner Button */}
                <button className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 backdrop-blur-sm text-white text-xs font-medium px-3.5 py-2 rounded-lg border border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h4l2-2h6l2 2h4v12H3V7z" />
                    <circle cx="12" cy="13" r="3" />
                  </svg>
                  Edit Banner
                </button>
              </div>

              {/* Dark Navy Club Info Bar */}
              <div className="px-6 py-4 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                {/* Left: Logo + Title & Description */}
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-white flex flex-col items-center justify-center shrink-0 shadow-md border-2 border-slate-700">
                    <span className="text-xl leading-none">🏃</span>
                    <span className="text-[8px] font-extrabold text-[#0b1b32] uppercase tracking-tighter mt-0.5">
                      Athletic
                    </span>
                  </div>
                  <div>
                    <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                      Athletic Club
                    </h1>
                    <p className="text-slate-300 text-xs md:text-sm max-w-md leading-snug mt-0.5">
                      A vibrant club of University of Colombo to explore more sports activities.
                    </p>
                  </div>
                </div>

                {/* Right: Roster Avatars + Action Buttons */}
                <div className="flex flex-wrap items-center gap-5 w-full lg:w-auto justify-between lg:justify-end">
                  {/* Total Roster */}
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      <div className="w-7 h-7 rounded-full bg-amber-400 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-bold text-[#0b1b32]">
                        MR
                      </div>
                      <div className="w-7 h-7 rounded-full bg-sky-400 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-bold text-[#0b1b32]">
                        EV
                      </div>
                      <div className="w-7 h-7 rounded-full bg-emerald-400 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-bold text-[#0b1b32]">
                        JT
                      </div>
                      <div className="w-7 h-7 rounded-full bg-slate-700 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-semibold text-white">
                        +53
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Total Roster
                    </span>
                  </div>

                  {/* Buttons */}
                  <div className="flex items-center gap-2.5">
                    <Link to="/clubmanage">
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
                      3 Active
                    </span>
                  </div>
                  <button className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                    + New
                  </button>
                </div>

                <hr className="border-gray-100 mb-4" />

                <div className="space-y-4">
                  {announcements.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-gray-100 bg-[#fafbfd] hover:border-gray-200 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${item.tagStyle}`}>
                            {item.tag}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            {item.timestamp} • {item.author}
                          </span>
                        </div>

                        {/* Quick Action Icons */}
                        <div className="flex items-center gap-2 text-gray-400">
                          {item.pinned && (
                            <span title="Pinned" className="text-blue-500 text-xs">📌</span>
                          )}
                          <button className="hover:text-gray-600 cursor-pointer" title="Edit">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 11l6.232-6.232a2.5 2.5 0 113.536 3.536L12.536 14.536 9 15l.464-3.536z" />
                            </svg>
                          </button>
                          <button className="hover:text-red-500 cursor-pointer" title="Delete">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4h6v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-[#0b1b32] mb-1">{item.title}</h3>
                      <p className="text-xs text-gray-500 leading-relaxed mb-3">{item.body}</p>

                      <div className="flex items-center justify-between pt-2.5 border-t border-gray-100">
                        <span className="text-[11px] text-gray-400 flex items-center gap-1">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          {item.readReceipts}
                        </span>
                        <button className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer">
                          View Analytics
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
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
                  <button className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                    + Add Event
                  </button>
                </div>

                <hr className="border-gray-100 mb-4" />

                <div className="space-y-4">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className="p-4 rounded-xl border border-gray-100 bg-[#fafbfd] hover:border-gray-200 transition-colors flex gap-4 items-start"
                    >
                      {/* Date Badge */}
                      <div className="bg-[#0b1b32] text-white rounded-xl w-12 h-14 flex flex-col items-center justify-center shrink-0 shadow-sm">
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                          {event.month}
                        </span>
                        <span className="text-lg font-bold leading-tight">{event.day}</span>
                      </div>

                      {/* Event Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#0b1b32] leading-snug">
                            {event.title}
                          </h3>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${event.badgeStyle}`}>
                            {event.badge}
                          </span>
                        </div>

                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
                          </svg>
                          {event.time} • {event.location}
                        </p>

                        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-100">
                          <span className="text-xs font-medium text-gray-600">
                            👥 {event.registered} / {event.capacity} registered
                          </span>
                          <div className="flex items-center gap-3">
                            <button className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
                              Roster ({event.registered})
                            </button>
                            <button className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ==================== BOTTOM ROW: ACTIVITIES & MEMBERS ==================== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Recent Activities */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[16px] font-bold text-[#0b1b32]">Recent Activities</h2>
                  <button className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">
                    Feed Moderation
                  </button>
                </div>

                {/* Create Post Box */}
                <div className="border border-gray-200 rounded-xl p-3.5 bg-[#fafbfd] mb-5">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#0b1b32] text-white flex items-center justify-center text-xs font-bold shrink-0">
                      I
                    </div>
                    <textarea
                      rows="2"
                      value={postText}
                      onChange={(e) => setPostText(e.target.value)}
                      placeholder="Share a workout achievement, team drill, or update..."
                      className="w-full bg-transparent text-xs text-gray-700 placeholder-gray-400 resize-none focus:outline-none pt-1.5"
                    />
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-200/70">
                    <div className="flex items-center gap-4">
                      <button className="text-xs text-gray-500 hover:text-[#0b1b32] flex items-center gap-1 cursor-pointer">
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

                {/* Activity Feed */}
                <div className="space-y-4">
                  {activities.map((post) => (
                    <div key={post.id} className="border border-gray-100 rounded-xl p-4 bg-white">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 font-bold text-xs flex items-center justify-center">
                            {post.initials}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[#0b1b32] leading-tight">
                              {post.author}
                            </h4>
                            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">
                              {post.timeAgo} • {post.category}
                            </p>
                          </div>
                        </div>
                        <button className="text-gray-400 hover:text-gray-600 cursor-pointer">•••</button>
                      </div>

                      <p className="text-xs text-gray-600 leading-relaxed mb-3">{post.content}</p>

                      {post.image && (
                        <img
                          src={post.image}
                          alt="Activity"
                          className="w-full h-56 object-cover rounded-xl border border-gray-100"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Club Members */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-bold text-[#0b1b32]">Club Members</h2>
                    <span className="text-xs text-gray-400 font-medium">56 Enrolled</span>
                  </div>
                  <button className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                    + Invite
                  </button>
                </div>

                <hr className="border-gray-100 mb-3" />

                <div className="divide-y divide-gray-100">
                  {members.map((member) => (
                    <div key={member.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${member.avatarBg}`}
                        >
                          {member.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0b1b32] truncate">{member.name}</p>
                          <p className="text-xs text-gray-400 truncate">{member.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${member.roleStyle}`}
                        >
                          {member.role}
                        </span>
                        <button className="text-gray-400 hover:text-gray-600 cursor-pointer px-1">
                          ⋮
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between">
                  <Link
                    to="/clubmanage"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    View Full Roster (56)
                  </Link>
                  <span className="text-[11px] text-gray-400">Updated 12m ago</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default ClubPage;