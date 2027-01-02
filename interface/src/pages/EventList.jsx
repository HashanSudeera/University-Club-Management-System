import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  MapPin, 
  Users, 
  ChevronRight, 
  Ticket, 
  Plus, 
  Download, 
  Trash2, 
  Compass,
  QrCode,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Clock,
  Copy,
  Search,
  Crown
} from 'lucide-react';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { Can, useAbility } from '@casl/react';
import { useAuth } from '../context/AuthContext.jsx';

const getPosterUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path;
  }
  return `http://localhost:4000${path.startsWith('/') ? path : `/${path}`}`;
};

const EventList = () => {
  const [activeTab, setActiveTab] = useState('explore'); // 'explore', 'my-events', or 'registrations'
  const [events, setEvents] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const navigate = useNavigate();
  const { auth } = useAuth();
  const ability = useAbility();
  const canRegisterEvents = ability.can('register', 'Event');

  // Fetch all events & user registrations
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      // 1. Fetch public events
      try {
        const eventRes = await axios.get("http://localhost:4000/api/events/", {
          withCredentials: true,
        });
        setEvents(eventRes.data.data || []);
      } catch {
        setError("Failed to load events data");
      }

      // 2. Fetch user's personal registrations if permitted by CASL
      if (auth?.accessToken && canRegisterEvents) {
        try {
          const regRes = await axios.get("http://localhost:4000/api/eventRegisters/my", {
            headers: { Authorization: `Bearer ${auth.accessToken}` },
            withCredentials: true,
          });
          setMyRegistrations(regRes.data.data || []);
        } catch (err) {
          console.error("Could not fetch personal registrations:", err);
        }
      }

      setLoading(false);
    };

    fetchData();
  }, [auth, canRegisterEvents]);

  // Direct File Download to Computer's Downloads Folder
  const handleDownloadTicket = (imageUrl, filename) => {
    toast.loading("Preparing ticket download...", { id: "dl-ticket" });
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = filename || `Ticket-${filename || 'Pass'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Ticket saved to your Downloads folder!", { id: "dl-ticket" });
    };
    img.onerror = () => {
      window.open(imageUrl, '_blank');
      toast.dismiss("dl-ticket");
    };
    img.src = imageUrl;
  };

  // Cancel registration
  const handleCancelRegistration = async (regId) => {
    if (!window.confirm("Are you sure you want to cancel this registration?")) return;

    setCancellingId(regId);
    try {
      await axios.delete(`http://localhost:4000/api/eventRegisters/${regId}`, {
        headers: { Authorization: `Bearer ${auth?.accessToken}` },
        withCredentials: true,
      });

      setMyRegistrations((prev) => prev.filter((item) => item._id !== regId));
      toast.success("Registration cancelled successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel registration.");
    } finally {
      setCancellingId(null);
    }
  };

  // Identify events created by or assigned to the logged-in Club Admin
  const isClubAdmin = auth?.role === 'Club Admin';
  const currentUserId = String(auth?.user?._id || auth?.user?.id || '');
  const managedClubIds = Array.isArray(auth?.user?.managedClubIds)
    ? auth.user.managedClubIds.map((cid) => String(cid))
    : [];

  const isMyEvent = (evt) => {
    if (!isClubAdmin) return false;
    const creatorId = typeof evt.createdBy === 'object' ? evt.createdBy?._id : evt.createdBy;
    const createdByMe = Boolean(currentUserId && creatorId && String(creatorId) === currentUserId);
    const belongsToMyClub = Boolean(evt.club_id && managedClubIds.includes(String(evt.club_id)));
    return createdByMe || belongsToMyClub;
  };

  const myEvents = events.filter(isMyEvent);
  const baseEventList = activeTab === 'my-events' ? myEvents : events;

  // Filter and sort events so newly created events appear at the top
  const filteredEvents = baseEventList
    .filter((evt) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        evt.title?.toLowerCase().includes(term) ||
        evt.location?.toLowerCase().includes(term) ||
        evt.club_id?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'All' ||
        evt.status?.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const timeDiff =
        new Date(b.createdAt || b.date || 0).getTime() -
        new Date(a.createdAt || a.date || 0).getTime();
      if (timeDiff !== 0) return timeDiff;
      return String(b._id || '').localeCompare(String(a._id || ''));
    });

  // Live dynamic counter per status
  const statusCounts = {
    All: baseEventList.length,
    Ongoing: baseEventList.filter((e) => e.status?.toLowerCase() === 'ongoing').length,
    completed: baseEventList.filter((e) => e.status?.toLowerCase() === 'completed').length,
    postponed: baseEventList.filter((e) => e.status?.toLowerCase() === 'postponed').length,
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />
      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* Main Outer Container */}
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-6 md:p-8 shadow-sm space-y-8">

              {/* ========================================================
                  PAGE HEADER WITH GENEROUS DISTANCE & PROFESSIONAL LOOK
              ======================================================== */}
              <div className="border-b-2 border-blue-900 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
                
                {/* Left Side: Title and Subtitle */}
                <div>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-[#031428] tracking-tight">
                    Events Hub
                  </h1>
                  <p className="text-sm text-gray-500 mt-1 font-medium">
                    Discover campus activities, workshops & manage your entrance passes
                  </p>
                </div>

                {/* Right Side: Add Event Button (CASL: Uni Admin, Club Admin, Secretary) */}
                <Can I="create" a="Event">
                  <button
                    onClick={() => navigate('/AddEvent')}
                    className="inline-flex items-center gap-2 bg-[#031428] hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow hover:shadow-md shrink-0 self-start md:self-auto cursor-pointer"
                  >
                    <Plus size={16} />
                    Add Event
                  </button>
                </Can>
              </div>

              {/* ========================================================
                  PRETTY & MODERN TAB CONTROLS
              ======================================================== */}
              <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-blue-100 shadow-sm w-fit">
                
                {/* Tab 1: Explore Events */}
                <button
                  onClick={() => setActiveTab('explore')}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
                    activeTab === 'explore'
                      ? 'bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] text-white shadow-md shadow-blue-950/15'
                      : 'text-slate-600 hover:text-[#031428] hover:bg-blue-50/70'
                  }`}
                >
                  <Compass size={16} className={activeTab === 'explore' ? 'text-amber-400' : 'text-blue-600'} />
                  <span>Explore Events</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ml-0.5 ${
                    activeTab === 'explore' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {events.length}
                  </span>
                </button>

                {/* Tab 2: My Events (Exclusive to Club Admin) */}
                {isClubAdmin && (
                  <button
                    onClick={() => setActiveTab('my-events')}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
                      activeTab === 'my-events'
                        ? 'bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] text-white shadow-md shadow-blue-950/15'
                        : 'text-slate-600 hover:text-[#031428] hover:bg-blue-50/70'
                    }`}
                  >
                    <Crown size={16} className={activeTab === 'my-events' ? 'text-amber-400' : 'text-amber-500'} />
                    <span>My Events</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ml-0.5 ${
                      activeTab === 'my-events'
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                        : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                    }`}>
                      {myEvents.length}
                    </span>
                  </button>
                )}

                {/* Tab 3: My Registrations (Passes) */}
                <Can I="register" a="Event">
                  <button
                    onClick={() => setActiveTab('registrations')}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
                      activeTab === 'registrations'
                        ? 'bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] text-white shadow-md shadow-blue-950/15'
                        : 'text-slate-600 hover:text-[#031428] hover:bg-blue-50/70'
                    }`}
                  >
                    <Ticket size={16} className={activeTab === 'registrations' ? 'text-amber-400' : 'text-blue-600'} />
                    <span>My Registrations</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ml-0.5 ${
                      activeTab === 'registrations' ? 'bg-white/15 text-white' : 'bg-blue-50 text-blue-800 border border-blue-200/80'
                    }`}>
                      {myRegistrations.length}
                    </span>
                  </button>
                </Can>

              </div>

              {/* Loading & Error States */}
              {loading && <p className="text-center text-gray-500 py-12">Loading events...</p>}
              {error && <p className="text-center text-red-500 py-12">{error}</p>}

              {/* ========================================================
                  TAB 1 & 2 CONTENT: EXPLORE / MY EVENTS GRID
              ======================================================== */}
              {!loading && !error && (activeTab === 'explore' || activeTab === 'my-events') && (
                <div className="space-y-6">

                  {/* Executive Banner when viewing "My Events" */}
                  {activeTab === 'my-events' && (
                    <div className="bg-gradient-to-r from-[#031428] via-[#072142] to-[#031428] text-white rounded-2xl px-6 py-4 border border-blue-900/60 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                          <Crown size={19} className="text-amber-400" />
                        </div>
                        <div>
                          <h2 className="text-sm md:text-base font-extrabold tracking-tight text-white">
                            Your Managed Events
                          </h2>
                          <p className="text-xs text-slate-300">
                            Events created by you or assigned to your club
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white/10 border border-white/15 text-amber-300">
                          <ShieldCheck size={13} className="text-amber-400" />
                          <span>{myEvents.length} Owned {myEvents.length === 1 ? 'Event' : 'Events'}</span>
                        </span>
                      </div>
                    </div>
                  )}

                  {/* ========================================================
                      🌟 EXECUTIVE DISCOVERY & LIVE EVENT FILTER BAR
                  ======================================================== */}
                  <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 md:p-5 border border-slate-200/90 shadow-[0_4px_25px_rgba(3,20,40,0.04)] space-y-4">
                    
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                      
                      {/* 1. High-Tech Search Input with Clear Button */}
                      <div className="relative flex-1 group">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center transition-transform group-focus-within:scale-105 pointer-events-none">
                          <Search size={15} />
                        </div>
                        <input
                          type="text"
                          placeholder="Search campus events by name, hall, or club ID..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full bg-slate-50/80 hover:bg-slate-50 border border-slate-200/90 rounded-2xl pl-13 pr-10 py-3 text-xs md:text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#031428] focus:ring-4 focus:ring-blue-900/10 transition-all shadow-2xs font-sans"
                        />
                        {searchTerm && (
                          <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center text-xs transition-colors cursor-pointer"
                            title="Clear search"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* 2. Executive Status Filter Pills with Live Indicators */}
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 shrink-0 scrollbar-none">
                        
                        {/* All Events Pill */}
                        <button
                          type="button"
                          onClick={() => setStatusFilter('All')}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer shrink-0 shadow-xs active:scale-95 ${
                            statusFilter === 'All'
                              ? 'bg-[#031428] text-white shadow-md shadow-blue-950/20'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          <Sparkles size={13} className={statusFilter === 'All' ? 'text-amber-400' : 'text-slate-400'} />
                          <span>All Events</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-extrabold ${
                            statusFilter === 'All' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {statusCounts.All}
                          </span>
                        </button>

                        {/* Ongoing Pill */}
                        <button
                          type="button"
                          onClick={() => setStatusFilter('Ongoing')}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer shrink-0 shadow-xs active:scale-95 ${
                            statusFilter === 'Ongoing'
                              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-700/20'
                              : 'bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 border border-emerald-200/80'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${statusFilter === 'Ongoing' ? 'bg-white animate-pulse' : 'bg-emerald-500'}`} />
                          <span>Ongoing</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-extrabold ${
                            statusFilter === 'Ongoing' ? 'bg-white/20 text-white' : 'bg-emerald-200/80 text-emerald-900'
                          }`}>
                            {statusCounts.Ongoing}
                          </span>
                        </button>

                        {/* Postponed Pill */}
                        <button
                          type="button"
                          onClick={() => setStatusFilter('postponed')}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer shrink-0 shadow-xs active:scale-95 ${
                            statusFilter === 'postponed'
                              ? 'bg-amber-600 text-white shadow-md shadow-amber-700/20'
                              : 'bg-amber-50/70 hover:bg-amber-100/70 text-amber-800 border border-amber-200/80'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${statusFilter === 'postponed' ? 'bg-white' : 'bg-amber-500'}`} />
                          <span>Postponed</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-extrabold ${
                            statusFilter === 'postponed' ? 'bg-white/20 text-white' : 'bg-amber-200/80 text-amber-900'
                          }`}>
                            {statusCounts.postponed}
                          </span>
                        </button>

                        {/* Completed Pill */}
                        <button
                          type="button"
                          onClick={() => setStatusFilter('completed')}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer shrink-0 shadow-xs active:scale-95 ${
                            statusFilter === 'completed'
                              ? 'bg-slate-700 text-white shadow-md'
                              : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200/80'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${statusFilter === 'completed' ? 'bg-white' : 'bg-slate-400'}`} />
                          <span>Completed</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-extrabold ${
                            statusFilter === 'completed' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
                          }`}>
                            {statusCounts.completed}
                          </span>
                        </button>

                      </div>
                    </div>

                    {/* Results Meta Banner (Shows when searching or filtering) */}
                    {(searchTerm || statusFilter !== 'All') && (
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 font-medium">
                        <span>
                          Showing <strong className="text-slate-900">{filteredEvents.length}</strong> matching {filteredEvents.length === 1 ? 'event' : 'events'}
                          {searchTerm && <> for "<strong className="text-blue-900">{searchTerm}</strong>"</>}
                          {statusFilter !== 'All' && <> with status <strong className="capitalize text-slate-900">{statusFilter}</strong></>}
                        </span>
                        <button
                          type="button"
                          onClick={() => { setSearchTerm(''); setStatusFilter('All'); }}
                          className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      </div>
                    )}

                  </div>

                  {/* Events Grid or Empty State */}
                  {filteredEvents.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-blue-100 p-12 text-center space-y-4 shadow-xs">
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#031428] flex items-center justify-center mx-auto">
                        {activeTab === 'my-events' ? <Crown size={26} className="text-amber-500" /> : <Compass size={26} className="text-blue-600" />}
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-[#031428]">
                          {activeTab === 'my-events' && myEvents.length === 0
                            ? "No Events Created Yet"
                            : "No Matching Events"}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {activeTab === 'my-events' && myEvents.length === 0
                            ? "Events you create as a Club Admin will appear here for easy management."
                            : events.length === 0
                            ? "No events currently scheduled. Check back soon!"
                            : "Try clearing your search or selecting another status filter."}
                        </p>
                      </div>
                      {activeTab === 'my-events' && myEvents.length === 0 && (
                        <button
                          onClick={() => navigate('/AddEvent')}
                          className="inline-flex items-center gap-2 bg-[#031428] hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                        >
                          <Plus size={14} className="text-amber-400" /> Create Your First Event
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredEvents.map((event) => {
                        const owned = isMyEvent(event);

                        return (
                          <div
                            key={event._id}
                            onClick={() => navigate(`/events/${event._id}`)}
                            className={`rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col bg-white group cursor-pointer hover:-translate-y-0.5 ${
                              owned
                                ? 'border-2 border-[#031428]/20 ring-1 ring-amber-400/20'
                                : 'border border-blue-100'
                            }`}
                          >
                            {/* Event Poster (Full Uncropped Image) */}
                            <div className="h-60 bg-[#031428] flex items-center justify-center overflow-hidden relative">
                              {event.poster_path ? (
                                <>
                                  <img
                                    src={getPosterUrl(event.poster_path)}
                                    alt=""
                                    aria-hidden="true"
                                    className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110 pointer-events-none"
                                  />
                                  <img
                                    src={getPosterUrl(event.poster_path)}
                                    alt={event.title}
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                    className="relative z-10 w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                  />
                                </>
                              ) : (
                                <span className="text-amber-200 text-5xl font-black opacity-20">EVT</span>
                              )}

                              {/* Top Left: Iconic Owner Pill */}
                              {owned && (
                                <div className="absolute top-3 left-3 z-20">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase shadow-md border border-amber-400/50 bg-[#031428]/90 text-amber-300 backdrop-blur-md">
                                    <Crown size={11} className="text-amber-400 shrink-0" />
                                    <span>Your Event</span>
                                  </span>
                                </div>
                              )}

                              {/* Top Right: Iconic Glassmorphic Badge */}
                              <div className="absolute top-3 right-3 z-20">
                                {event.type === 'register' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-md border border-emerald-400/40 bg-[#031428]/85 text-emerald-300 backdrop-blur-md">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    <Ticket size={13} className="text-emerald-400 shrink-0" />
                                    Register
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-md border border-blue-400/40 bg-[#031428]/85 text-blue-300 backdrop-blur-md">
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                                    Open
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Event Details */}
                            <div className="p-5 flex flex-col gap-2.5 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-base font-bold text-[#031428] group-hover:text-blue-700 transition-colors line-clamp-1">
                                  {event.title}
                                </h3>
                                {event.club_id && (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                                    {event.club_id}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <Calendar size={14} className="text-blue-600 shrink-0" />
                                <span>{new Date(event.date).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                              </div>

                              {event.location && (
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <MapPin size={14} className="text-blue-600 shrink-0" />
                                  <span className="line-clamp-1">{event.location}</span>
                                </div>
                              )}

                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <Users size={14} className="text-blue-600 shrink-0" />
                                <span>{event.participants?.length || 0} / {event.capacity} registered</span>
                              </div>

                              <div className="mt-auto pt-3 border-t border-gray-100 flex justify-between items-center gap-2">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  event.status === 'Ongoing' ? 'bg-green-100 text-green-700' :
                                  event.status === 'completed' ? 'bg-gray-100 text-gray-600' :
                                  'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {event.status}
                                </span>

                                <div className="flex items-center gap-2">
                                  {owned && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        navigate(`/events/${event._id}/participants`);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-[#031428] border border-blue-200/80 transition-colors cursor-pointer"
                                      title="Open Attendee Roster & QR Scanner"
                                    >
                                      <Users size={12} className="text-blue-600" />
                                      Roster
                                    </button>
                                  )}
                                  <span className="text-xs font-semibold text-blue-900 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                                    {owned ? 'Manage' : 'View'} <ChevronRight size={14} />
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ========================================================
                  TAB 3 CONTENT: ICONIC & CLEAN VIP EVENT PASSES
              ======================================================== */}
              {!loading && !error && activeTab === 'registrations' && (
                <div>
                  {myRegistrations.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-blue-100 p-12 text-center shadow-sm">
                      <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto text-blue-600 mb-4 shadow-xs">
                        <Ticket size={32} />
                      </div>
                      <h2 className="text-xl font-black text-slate-800 mb-1">No Active Passes Found</h2>
                      <p className="text-slate-500 text-xs mb-6 max-w-sm mx-auto font-medium">
                        You have not registered for any upcoming events yet. Discover exciting workshops and campus activities today!
                      </p>
                      <button
                        onClick={() => setActiveTab('explore')}
                        className="bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] text-white px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-blue-900 transition-all shadow-md active:scale-95 cursor-pointer"
                      >
                        Explore Campus Events
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6">
                      {myRegistrations.map((reg) => {
                        const event = reg.event_id;
                        const ticketUrl = reg.ticket_path ? getPosterUrl(reg.ticket_path) : null;
                        const eventId = event?._id || event;

                        return (
                          <div
                            key={reg._id}
                            className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col lg:flex-row relative group"
                          >
                            {/* Iconic Ticket Cutout Notches */}
                            <div className="hidden lg:block absolute left-[280px] -top-3.5 w-7 h-7 rounded-full bg-blue-50 border-b-2 border-slate-200 z-10" />
                            <div className="hidden lg:block absolute left-[280px] -bottom-3.5 w-7 h-7 rounded-full bg-blue-50 border-t-2 border-slate-200 z-10" />

                            {/* LEFT STUB: VIP TICKET IDENTITY & QR CODE */}
                            <div className="w-full lg:w-[280px] shrink-0 bg-gradient-to-br from-[#031428] via-[#07244a] to-[#04162e] text-white p-6 flex flex-col items-center justify-between relative overflow-hidden">
                              <div className="absolute top-0 right-0 -mr-12 -mt-12 w-36 h-36 bg-blue-400/15 rounded-full blur-2xl pointer-events-none" />

                              {/* Pass Top Ribbon */}
                              <div className="flex items-center justify-between w-full pb-3 border-b border-white/10 text-[10px] font-black uppercase tracking-wider z-10">
                                <span className="text-amber-400 flex items-center gap-1.5">
                                  <Ticket size={13} /> ADMIT ONE
                                </span>
                                <span className="text-emerald-300 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  ● CONFIRMED
                                </span>
                              </div>

                              {/* Pass Image / QR Graphic */}
                              <div className="my-4 w-full flex flex-col items-center justify-center z-10">
                                {ticketUrl ? (
                                  <div className="p-2 bg-white rounded-2xl shadow-xl border border-white/20 hover:scale-105 transition-transform duration-200">
                                    <img
                                      src={ticketUrl}
                                      alt="Ticket Pass"
                                      className="w-36 h-auto rounded-xl object-contain"
                                    />
                                  </div>
                                ) : (
                                  <div className="w-36 h-36 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex flex-col items-center justify-center text-center p-3 gap-2">
                                    <QrCode size={44} className="text-amber-300 animate-pulse" />
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-wider">
                                      Digital Pass Active
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Pass ID Monospace Pill with 1-Click Copy */}
                              <div className="w-full bg-white/10 backdrop-blur-md border border-white/15 rounded-xl px-3 py-2 flex items-center justify-between text-xs z-10">
                                <div className="text-left overflow-hidden mr-2">
                                  <span className="block text-[9px] uppercase font-bold text-slate-400">Pass Reference</span>
                                  <span className="font-mono font-bold text-amber-300 text-[11px] truncate block">
                                    #{reg.eventReg_id}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(reg.eventReg_id);
                                    toast.success("Pass ID copied!");
                                  }}
                                  title="Copy Pass ID"
                                  className="p-1.5 hover:bg-white/20 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                                >
                                  <Copy size={13} />
                                </button>
                              </div>
                            </div>

                            {/* Perforated Line */}
                            <div className="hidden lg:block w-0 border-r-2 border-dashed border-slate-200/90 relative" />

                            {/* RIGHT BODY: EVENT MANIFEST & LOGISTICS */}
                            <div className="p-6 md:p-8 flex-1 flex flex-col justify-between space-y-5 bg-gradient-to-br from-white via-slate-50/40 to-blue-50/20">
                              
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                  <div className="flex items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-blue-100/70 text-blue-800 border border-blue-200/60">
                                      <Sparkles size={12} className="text-blue-600" />
                                      Official Campus Entrance Pass
                                    </span>
                                    <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                                      • Issued to <strong className="text-slate-800">{auth?.user?.firstName || 'Student'}</strong>
                                    </span>
                                  </div>
                                                                    {reg.participationRole === 'Organizing Crew' ? (
                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                                      reg.crewStatus === 'approved'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : reg.crewStatus === 'rejected'
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                    }`}>
                                      <Crown size={12} />
                                      {reg.crewStatus === 'approved'
                                        ? `Crew Approved${reg.crewTitle ? ` • ${reg.crewTitle}` : ''}`
                                        : reg.crewStatus === 'rejected'
                                        ? 'Crew Request Declined'
                                        : `Crew Pending${reg.crewTitle ? ` • ${reg.crewTitle}` : ''}`}
                                    </span>
                                  ) : (
                                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                                      <ShieldCheck size={14} className="text-emerald-500" /> Fast-Track QR Check-in
                                    </span>
                                  )}
                                </div>

                                <h3 
                                  onClick={() => eventId && navigate(`/events/${eventId}`)}
                                  className="text-2xl md:text-3xl font-black text-[#031428] hover:text-blue-700 transition-colors cursor-pointer tracking-tight pt-1 leading-tight"
                                >
                                  {event?.title || "Event Title"}
                                </h3>
                              </div>

                                                            {/* 3-Column Logistics Metrics Grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div className="flex items-center gap-3 bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs">
                                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                    <Calendar size={18} />
                                  </div>
                                  <div className="overflow-hidden">
                                    <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider">Scheduled Date</span>
                                    <span className="block text-xs font-extrabold text-slate-800 truncate">
                                      {event?.date ? new Date(event.date).toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : "TBA"}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs">
                                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                    <MapPin size={18} />
                                  </div>
                                  <div className="overflow-hidden">
                                    <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider">Campus Venue</span>
                                    <span className="block text-xs font-extrabold text-slate-800 truncate">
                                      {event?.location || "Main Campus Hall"}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs sm:col-span-2 lg:col-span-1">
                                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                    <Clock size={18} />
                                  </div>
                                  <div className="overflow-hidden">
                                    <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider">
                                      {reg.participationRole === 'Organizing Crew' ? 'Committee Status' : 'Access Tier'}
                                    </span>
                                    <span className={`block text-xs font-extrabold truncate ${
                                      reg.participationRole === 'Organizing Crew'
                                        ? reg.crewStatus === 'approved'
                                          ? 'text-emerald-700'
                                          : reg.crewStatus === 'rejected'
                                          ? 'text-rose-600'
                                          : 'text-amber-700'
                                        : 'text-emerald-700'
                                    }`}>
                                      {reg.participationRole === 'Organizing Crew'
                                        ? reg.crewStatus === 'approved'
                                          ? 'Approved Committee'
                                          : reg.crewStatus === 'rejected'
                                          ? 'Attending as Member'
                                          : 'Pending Approval'
                                        : 'Guaranteed Admission'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              {/* Student Addons/Preferences */}
                              {reg.addons && Object.keys(reg.addons).length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                                    Profile Info:
                                  </span>
                                  {reg.addons.academicYear && (
                                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-[11px] font-extrabold border border-blue-200/80">
                                      🎓 {reg.addons.academicYear}
                                    </span>
                                  )}
                                  {reg.addons.address && (
                                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200/80">
                                      📍 {reg.addons.address}
                                    </span>
                                  )}
                                  {Object.entries(reg.addons)
                                    .filter(([k]) => !['fullName', 'email', 'address', 'academicYear'].includes(k))
                                    .map(([key, val], aIdx) => (
                                      <span key={aIdx} className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 text-[11px] font-extrabold border border-purple-200/80">
                                        ✨ {key}: {String(val)}
                                      </span>
                                    ))}
                                </div>
                              )}

                              {/* Action Buttons Toolbar */}
                              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => eventId && navigate(`/events/${eventId}`)}
                                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer"
                                >
                                  <ExternalLink size={14} className="text-blue-700" />
                                  <span>View Event Details</span>
                                </button>

                                {ticketUrl && (
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadTicket(ticketUrl, `Pass-${reg.eventReg_id}.png`)}
                                    className="inline-flex items-center gap-2 bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
                                  >
                                    <Download size={14} className="text-amber-400" />
                                    <span>Download Pass</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleCancelRegistration(reg._id)}
                                  disabled={cancellingId === reg._id}
                                  className="inline-flex items-center gap-1.5 ml-auto bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/90 px-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                >
                                  <Trash2 size={14} />
                                  <span>{cancellingId === reg._id ? "Cancelling..." : "Cancel Registration"}</span>
                                </button>
                              </div>

                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default EventList;