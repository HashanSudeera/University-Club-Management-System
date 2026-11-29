import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Calendar as CalendarIcon, Clock, Users, Settings } from 'lucide-react';
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext.jsx";


// Import components
import TopNavbar from '../../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../../components/Dashboard/SideNavbar.jsx';
import SmallFullCalendar from '../../components/Dashboard/SmallCalendar.jsx';
import ClubTierBadge from '../../components/ClubTierBadge.jsx';
import { Can } from '@casl/react';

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

const ClubAdminDashboard = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();

  // State for fetching the created club
  const [adminClub, setAdminClub] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // State for real events from database
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
    
  // Mock data for joined clubs
  const clubs = Array(5).fill({
    name: 'Club name',
    description: 'This is a club description',
    category: 'Sport',
  });

  // 1. Fetch created club data
  useEffect(() => {
    const fetchCreatedClub = async () => {
      if (!auth?.user?.user_id) {
        setIsLoading(false);
        return;
      }

      try {
        const adminId = auth.user.user_id;
        const token = auth?.accessToken || localStorage.getItem('token');
        const response = await fetch(`http://localhost:4000/api/clubadmin/${adminId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const result = await response.json();

        if (response.ok && result.success) {
          setAdminClub(result.data);
        }
      } catch (error) {
        console.error('Error fetching admin club:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCreatedClub();
  }, [auth?.user?.user_id, auth?.accessToken]);

    // Fetch clubs and events filtered specifically to admin's clubs
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!auth?.accessToken) return;

      try {
        // 1. Fetch admin's joined/managed clubs
        const clubRes = await axios.get("http://localhost:4000/api/clubs/my-clubs", {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
          withCredentials: true,
        });
        const myClubs = clubRes.data?.data || [];

        // 2. Fetch all events and filter for admin's clubs only
        const eventRes = await axios.get("http://localhost:4000/api/events");
        const allEvents = eventRes.data?.data || [];

        const myClubIds = myClubs.map((c) => c.club_id);
        const myClubMongoIds = myClubs.map((c) => c._id?.toString());

        const filteredEvents = allEvents.filter((ev) => {
          const isClubEvent =
            (ev.club_id && myClubIds.includes(ev.club_id)) ||
            (ev.club_id && myClubMongoIds.includes(String(ev.club_id)));

          const isCreator = (ev.createdBy?._id || ev.createdBy)?.toString() === auth.user?.id;

          return isClubEvent || isCreator;
        });

        setEvents(filteredEvents);
      } catch (err) {
        console.error("Error loading admin dashboard data:", err);
      } finally {
        setLoadingEvents(false);
      }
    };

    fetchDashboardData();
  }, [auth]);
  
  // Format real events for SmallFullCalendar dots
  const calendarEvents = events.map((event) => {
    let dateStr = '';
    if (event.date) {
      dateStr = new Date(event.date).toISOString().split('T')[0];
    }
    return {
      id: event._id,
      title: event.title,
      date: dateStr,
      backgroundColor: event.type === 'register' ? '#F59E0B' : '#031428',
    };
  });

      // Sort upcoming events: future events first, then recent events
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const upcomingOnly = events
    .filter((e) => e.date && new Date(e.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const recentPast = events
    .filter((e) => e.date && new Date(e.date) < now)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const displayUpcoming = [...upcomingOnly, ...recentPast].slice(0, 4);
  // Helper to format month, date, and time for display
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
          <main className="flex-1 p-4 md:p-6 lg:p-8 order-1">
            <div className="max-w-5xl mx-auto space-y-8">
              <div className="block md:hidden">
                <h1 className="text-xl font-bold text-blue-900">
                  Welcome to <span className="text-blue-600">Admin</span> 👋
                </h1>
                <p className="text-xs text-blue-400 mt-0.5">
                  Here is what's happening with your clubs today.
                </p>
              </div>

              {/* Manage Club Section */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 shadow-sm">
                <div className="flex justify-between items-center border-b-2 border-blue-900 mb-6 pb-3">
                  <h2 className="text-xl md:text-2xl font-bold text-blue-950">Manage Club</h2>
                  <Can I="create" a="Club">
                    {!isLoading && !adminClub && (
                      <Link
                        to="/clubRegister"
                        className="bg-blue-500 hover:bg-blue-300 text-white text-xs md:text-sm font-semibold px-5 md:px-6 py-2 md:py-2.5 rounded-lg transition-colors shadow-sm"
                      >
                        Add Club
                      </Link>
                    )}
                  </Can>
                </div>

                {/* Conditional UI based on fetch state */}
                {isLoading ? (
                  <div className="flex justify-center items-center h-48 bg-white rounded-xl shadow-sm border border-blue-100 max-w-2xl">
                    <span className="text-blue-900 font-semibold animate-pulse">
                      Loading club details...
                    </span>
                  </div>
                ) : adminClub ? (
                  <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md border border-blue-100 flex flex-col md:flex-row max-w-2xl transition-shadow">
                    <div className="h-48 md:h-auto md:w-1/2 bg-[#899bb1] flex items-center justify-center shrink-0 overflow-hidden">
                      {adminClub.banner_path ? (
                        <img
                          src={getImageUrl(adminClub.banner_path)}
                          alt={adminClub.club_name}
                          style={{ objectPosition: getImagePosition(adminClub.banner_path) }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon size={64} className="text-[#031428]" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="bg-[#031428] p-5 md:p-6 flex-1 flex flex-col justify-between text-white space-y-4">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg md:text-xl font-bold leading-tight">
                              {adminClub.club_name}
                            </h3>
                            <ClubTierBadge
                              clubTier={adminClub.clubTier}
                              score={adminClub.gamificationScore}
                              showScore={true}
                              size="sm"
                            />
                          </div>
                          <p className="text-gray-300 text-xs md:text-sm mt-0.5 line-clamp-2">
                            {adminClub.description || 'No description provided.'}
                          </p>
                        </div>
                        <span className="bg-[#f0c05a] text-[#031428] px-3.5 py-1 rounded text-xs font-bold shrink-0">
                          {adminClub.category}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 py-1">
                        <div className="w-10 h-10 bg-[#899bb1] rounded-lg flex items-center justify-center text-[#031428] shrink-0 font-bold">
                          <Users size={20} strokeWidth={2.2} />
                        </div>
                        <div>
                          <span className="text-[11px] text-gray-300 uppercase tracking-wider block font-semibold leading-none">
                            Member Count
                          </span>
                          <span className="text-base md:text-lg font-bold text-[#f0c05a] leading-tight">
                            {adminClub.membership?.length || 0} Students
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 pt-1">
                        <Link
                          to={`/club/${adminClub._id}`}
                          className="flex-1 bg-[#324861] hover:bg-[#405b7a] text-white text-xs md:text-sm font-semibold py-2.5 px-3 rounded-lg transition-colors text-center shadow-inner"
                        >
                          View Club Page
                        </Link>
                        <Link
                          to={`/clubmanage/${adminClub._id}`}
                          className="flex-1 bg-[#f0c05a] hover:bg-[#e5b347] text-[#031428] text-xs md:text-sm font-bold py-2.5 px-3 rounded-lg transition-colors text-center shadow-sm"
                        >
                          Manage Club
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl p-8 shadow-sm border border-blue-100 flex flex-col items-center justify-center text-center max-w-2xl">
                    <Users size={48} className="text-blue-300 mb-4" />
                    <h3 className="text-lg font-bold text-blue-900 mb-2">No Club Created Yet</h3>
                    <p className="text-gray-500 text-sm max-w-md">
                      You haven't registered a club yet. Click the "Add Club" button above to get
                      started.
                    </p>
                  </div>
                )}
              </div>

              {/* Joined Clubs */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 shadow-sm">
                <div className="border-b-2 border-blue-900 mb-6 pb-3">
                  <h2 className="text-xl md:text-2xl font-bold text-blue-950">Joined Clubs</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  {clubs.map((club, index) => (
                    <Link to={`/club/${club._id || index}`} key={index}>
                      <div className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col bg-white border border-blue-100">
                        <div className="h-40 md:h-48 bg-[#899bb1] flex items-center justify-center">
                          <ImageIcon
                            size={56}
                            className="text-[#031428] md:w-16 md:h-16"
                            strokeWidth={1.5}
                          />
                        </div>
                        <div className="bg-[#031428] p-4 flex justify-between items-center min-h-[5rem]">
                          <div className="pr-2">
                            <h3 className="text-white text-lg font-semibold leading-tight">
                              {club.name}
                            </h3>
                            <p className="text-gray-300 text-sm md:text-base line-clamp-1">
                              {club.description}
                            </p>
                          </div>
                          <span className="bg-[#f0c05a] text-[#031428] px-4 py-1 rounded text-xs md:text-sm font-bold shrink-0">
                            {club.category}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </main>

          {/* Right Sidebar: Dynamic Calendar & Live Upcoming Events */}
          <aside className="w-full lg:w-[380px] bg-blue-50 shrink-0 p-4 md:p-6 lg:border-l border-t lg:border-t-0 border-blue-100/80 space-y-6 order-2">
            
            {/* Mini Calendar */}
            <div className="max-w-md mx-auto lg:max-w-none">
              <SmallFullCalendar events={calendarEvents} onDateClick={handleDateSelection} />
            </div>

            {/* Upcoming Events Box */}
            <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-5 md:p-6 shadow-sm max-w-md mx-auto lg:max-w-none">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold text-blue-950">Upcoming Events</h3>
                <CalendarIcon size={20} className="text-blue-500" />
              </div>

              <div className="space-y-3">
                {loadingEvents ? (
                  <div className="py-6 text-center text-xs text-blue-400 font-medium animate-pulse">
                    Loading upcoming events...
                  </div>
                ) : displayUpcoming.length === 0 ? (
                  <div className="py-6 text-center text-xs text-gray-400 font-medium">
                    No upcoming events scheduled yet.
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
                        <div className="w-12 h-12 bg-blue-200/70 group-hover:bg-[#031428] rounded-xl flex flex-col items-center justify-center shrink-0 text-[#031428] group-hover:text-white transition-colors shadow-2xs">
                          <span className="text-[10px] font-bold uppercase tracking-wider">{month}</span>
                          <span className="text-lg font-extrabold leading-none mt-0.5">{date}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-sm text-blue-950 group-hover:text-blue-700 transition-colors truncate">
                            {event.title}
                          </h4>
                          <div className="flex items-center gap-1.5 text-blue-600 font-medium mt-0.5">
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
                className="w-full mt-6 bg-[#031428] hover:bg-blue-900 text-white font-semibold py-3 rounded-xl transition-all text-sm shadow-sm active:scale-98 cursor-pointer"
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

export default ClubAdminDashboard;