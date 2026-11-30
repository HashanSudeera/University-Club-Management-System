import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Calendar as CalendarIcon, Clock, Users } from 'lucide-react';
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext.jsx";

import TopNavbar from '../../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../../components/Dashboard/SideNavbar.jsx';
import SmallFullCalendar from '../../components/Dashboard/SmallCalendar.jsx';
import MemberTierCard from '../../components/MemberTierCard.jsx';
import ClubTierBadge from '../../components/ClubTierBadge.jsx';

const API_BASE_URL = 'http://localhost:4000';

const getImageUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('/') ||
    path.startsWith('data:')
  ) {
    return path;
  }
  return `${API_BASE_URL}/${path}`;
};

const getImagePosition = (path) => {
  const match = String(path || '').match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  return match ? `${match[1]}% ${match[2]}%` : '50% 50%';
};

const ClubMemberDashboard = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();

  // State for real joined clubs and events
  const [joinedClubs, setJoinedClubs] = useState([]);
  const [loadingClubs, setLoadingClubs] = useState(true);
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  // 1. Fetch member's joined clubs & their specific upcoming events
  useEffect(() => {
    const fetchMemberDashboard = async () => {
      if (!auth?.accessToken) return;

      try {
        // Fetch joined clubs
        const clubRes = await axios.get("http://localhost:4000/api/clubs/my-clubs", {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
          withCredentials: true,
        });
        const myClubs = clubRes.data?.data || [];
        setJoinedClubs(myClubs);

        // Fetch events and filter for joined clubs only
        const eventRes = await axios.get("http://localhost:4000/api/events");
        const allEvents = eventRes.data?.data || [];

        const myClubIds = myClubs.map((c) => c.club_id);
        const myClubMongoIds = myClubs.map((c) => c._id?.toString());

        // Keep events only if they belong to joined clubs OR if student registered for it
        const memberEvents = allEvents.filter((ev) => {
          const isClubEvent =
            (ev.club_id && myClubIds.includes(ev.club_id)) ||
            (ev.club_id && myClubMongoIds.includes(String(ev.club_id)));

          const isRegistered = ev.participants?.some(
            (p) => (p._id || p)?.toString() === auth.user?.id
          );

          return isClubEvent || isRegistered;
        });

        setEvents(memberEvents);
      } catch (err) {
        console.error("Error loading member dashboard data:", err);
      } finally {
        setLoadingClubs(false);
        setLoadingEvents(false);
      }
    };

    fetchMemberDashboard();
  }, [auth]);

  // Format events for SmallFullCalendar indicator dots
  const calendarEvents = events.map((event) => {
    let dateStr = '';
    if (event.date) {
      dateStr = new Date(event.date).toISOString().split('T')[0];
    }
    return {
      id: event._id,
      title: event.title,
      start: dateStr,
      date: dateStr,
      backgroundColor: event.type === 'register' ? '#F59E0B' : '#2563EB',
    };
  });

  // Sort upcoming events: future events first
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const upcomingOnly = events
    .filter((e) => e.date && new Date(e.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const recentPast = events
    .filter((e) => e.date && new Date(e.date) < now)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const displayUpcoming = [...upcomingOnly, ...recentPast].slice(0, 4);

  // Helper to format date and time
  const formatEventDate = (dateString) => {
    if (!dateString) return { month: 'TBD', date: '--', time: 'Time TBA' };
    const d = new Date(dateString);
    const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const date = d.getDate();
    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return { month, date, time };
  };

  const handleDateSelection = () => {
    navigate('/eventcalendar');
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <div className="flex flex-1 flex-col lg:flex-row overflow-y-auto">
          {/* Main Content Area */}
          <main className="flex-1 p-4 md:p-6 lg:p-8 order-1">
            <div className="max-w-5xl mx-auto space-y-6">
              
              {/* Mobile-Only Welcome Greeting */}
              <div className="block md:hidden mb-4">
                <h1 className="text-xl font-bold text-blue-900">
                  Welcome to <span className="text-blue-600">{auth?.user?.firstName || 'Dashboard'}</span> 👋
                </h1>
                <p className="text-xs text-blue-400 mt-0.5">
                  Here is what&apos;s happening with your clubs today.
                </p>
              </div>

              {/* Joined Clubs Section */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 shadow-sm">
                <div className="border-b-2 border-blue-600 mb-6 pb-2 flex justify-between items-center">
                  <h2 className="text-2xl md:text-3xl font-bold text-blue-600">Joined Clubs</h2>
                  <span className="text-xs font-semibold text-blue-900 bg-blue-100 px-3 py-1 rounded-full">
                    {joinedClubs.length} Active
                  </span>
                </div>
                
                {loadingClubs ? (
                  <div className="py-12 text-center text-blue-500 font-semibold animate-pulse text-sm">
                    Loading your joined clubs...
                  </div>
                ) : joinedClubs.length === 0 ? (
                  <div className="bg-white rounded-xl p-8 border border-blue-100 text-center">
                    <Users size={36} className="text-blue-300 mx-auto mb-2" />
                    <h3 className="font-bold text-base text-blue-900">No Joined Clubs Yet</h3>
                    <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                      You haven't joined any clubs yet. Explore clubs across the university and join to see their events here.
                    </p>
                    <Link to="/explore" className="mt-4 inline-block bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors shadow-sm">
                      Explore Clubs
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {joinedClubs.map((club) => {
                      const cardImage = club.banner_path || club.logo_path;
                      return (
                        <Link to={`/club/${club._id}`} key={club._id}>
                          <div className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col bg-white border border-blue-100 group cursor-pointer h-full">
                            {/* Club Banner Image + Top-Right Tier Ribbon */}
                            <div className="h-40 md:h-48 bg-[#899bb1] group-hover:bg-[#7a8da5] transition-colors flex items-center justify-center overflow-hidden relative">
                              {cardImage ? (
                                <img
                                  src={getImageUrl(cardImage)}
                                  alt={club.club_name}
                                  style={{ objectPosition: getImagePosition(cardImage) }}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <ImageIcon size={56} className="text-[#031428] md:w-16 md:h-16" strokeWidth={1.5} />
                              )}
                              <ClubTierBadge
                                variant="ribbon"
                                clubTier={club.clubTier}
                                score={club.gamificationScore}
                              />
                              <span className="absolute bottom-2.5 right-2.5 bg-[#031428]/80 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                                <Users size={12} />
                                {club.membership?.length || 0}
                              </span>
                            </div>
                            <div className="bg-[#031428] p-4 flex justify-between items-center min-h-[5rem] flex-1">
                              <div className="pr-2 min-w-0">
                                <h3 className="text-white text-lg font-semibold leading-tight group-hover:text-[#f0c05a] transition-colors truncate">
                                  {club.club_name}
                                </h3>
                                <p className="text-gray-300 text-sm line-clamp-1 mt-0.5">
                                  {club.description || 'No description provided.'}
                                </p>
                              </div>
                              <span className="bg-[#f0c05a] text-[#031428] px-3.5 py-1 rounded text-xs font-bold shrink-0 shadow-sm">
                                {club.category}
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </main>

          {/* Right Sidebar: Joined Club Events Only */}
          <aside className="w-full lg:w-[380px] bg-blue-50 shrink-0 p-4 md:p-6 lg:border-l border-t lg:border-t-0 border-blue-100/80 space-y-6 order-2">
            
            {/* FullCalendar Mini Widget */}
            <div className="max-w-md mx-auto lg:max-w-none">
              <SmallFullCalendar events={calendarEvents} onDateClick={handleDateSelection} />
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 md:p-6 shadow-sm max-w-md mx-auto lg:max-w-none">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold text-blue-600">Upcoming Events</h3>
                <CalendarIcon size={20} className="text-blue-400" />
              </div>

              <div className="space-y-3">
                {loadingEvents ? (
                  <div className="py-6 text-center text-xs text-blue-400 font-medium animate-pulse">
                    Loading upcoming events...
                  </div>
                ) : displayUpcoming.length === 0 ? (
                  <div className="py-6 text-center text-xs text-gray-400 font-medium">
                    No upcoming events from your joined clubs.
                  </div>
                ) : (
                  displayUpcoming.map((event) => {
                    const { month, date, time } = formatEventDate(event.date);
                    return (
                      <div 
                        key={event._id} 
                        onClick={() => navigate(`/events/${event._id}`)}
                        className="flex gap-3.5 items-center p-2 rounded-xl hover:bg-blue-100/60 transition-all cursor-pointer group"
                      >
                        <div className="w-12 h-12 bg-blue-100 group-hover:bg-blue-600 rounded-xl flex flex-col items-center justify-center shrink-0 transition-colors shadow-2xs">
                          <span className="text-[10px] font-bold uppercase text-blue-400 group-hover:text-blue-100">{month}</span>
                          <span className="text-lg font-extrabold text-blue-600 group-hover:text-white leading-none mt-0.5">{date}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-sm text-blue-600 group-hover:text-blue-800 transition-colors truncate">
                            {event.title}
                          </h4>
                          <div className="flex items-center gap-1.5 text-blue-400 font-medium mt-0.5">
                            <Clock size={11} className="shrink-0" />
                            <span className="text-xs truncate">{time}</span>
                            {event.location && (
                              <span className="text-xs text-gray-400 truncate">• {event.location}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* View Calendar Button */}
              <button 
                onClick={() => navigate('/eventcalendar')}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all text-sm shadow-sm active:scale-98 cursor-pointer"
              >
                View Calendar
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default ClubMemberDashboard;
