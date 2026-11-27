import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

// Import components
import TopNavbar from '../../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../../components/Dashboard/SideNavbar.jsx';
import SmallFullCalendar from '../../components/Dashboard/SmallCalendar.jsx'; 

const ClubMemberDashboard = () => {
  const navigate = useNavigate();

  // State for real events from database
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  // Mock data for clubs
  const clubs = Array(5).fill({
    name: 'Club name',
    description: 'This is a club description',
    category: 'Sport',
  });

  // Fetch live events for mini calendar and upcoming events widget
  useEffect(() => {
    const fetchLiveEvents = async () => {
      try {
        const res = await axios.get("http://localhost:4000/api/events");
        if (res.data?.success) {
          setEvents(res.data.data || []);
        }
      } catch (err) {
        console.error("Error fetching events for member calendar:", err);
      } finally {
        setLoadingEvents(false);
      }
    };

    fetchLiveEvents();
  }, []);

  // Format real events for SmallFullCalendar indicator dots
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

  // Helper to format month, day, and time
  const formatEventDate = (dateString) => {
    if (!dateString) return { month: 'TBD', date: '--', time: 'Time TBA' };
    const d = new Date(dateString);
    const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const date = d.getDate();
    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return { month, date, time };
  };

  const handleDateSelection = (dateStr) => {
    navigate('/eventcalendar');
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        
        {/* Left Navbar */}
        <SideNavbar />

        <div className="flex flex-1 flex-col lg:flex-row overflow-y-auto">
          
          {/* Main Content Area */}
          <main className="flex-1 p-4 md:p-6 lg:p-8 order-1">
            <div className="max-w-5xl mx-auto">
              
              {/* Mobile-Only Welcome Greeting */}
              <div className="block md:hidden mb-4">
                <h1 className="text-xl font-bold text-blue-900">
                  Welcome to <span className="text-blue-600">Dashboard</span> 👋
                </h1>
                <p className="text-xs text-blue-400 mt-0.5">Here is what's happening with your clubs today.</p>
              </div>

              {/* Joined Clubs Header */}
              <div className="border-b-2 border-blue-600 mb-6 pb-2">
                <h2 className="text-2xl md:text-3xl font-bold text-blue-600">Joined Clubs</h2>
              </div>
              
              {/* Clubs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {clubs.map((club, index) => (
                  <Link to='/club' key={index}>
                    <div className="rounded-xl overflow-hidden shadow-sm flex flex-col bg-white">
                      <div className="h-40 md:h-48 bg-blue-200 flex items-center justify-center">
                        <ImageIcon size={56} className="text-blue-300 md:w-16 md:h-16" strokeWidth={1.5} />
                      </div>
                      <div className="bg-blue-600 p-4 flex justify-between items-center min-h-[5rem]">
                        <div className="pr-2">
                          <h3 className="text-white text-lg font-semibold leading-tight">{club.name}</h3>
                          <p className="text-blue-100 text-sm md:text-base line-clamp-1">{club.description}</p>
                        </div>
                        <span className="bg-yellow-500 text-blue-900 px-4 py-1 rounded text-xs md:text-sm font-semibold shrink-0">
                          {club.category}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </main>

          {/* Right Sidebar: Dynamic Mini Calendar & Upcoming Events */}
          <aside className="w-full lg:w-[380px] bg-blue-50 shrink-0 p-4 md:p-6 lg:border-l border-t lg:border-t-0 border-blue-100/80 space-y-6 order-2">
            
            {/* FullCalendar Mini Widget */}
            <div className="max-w-md mx-auto lg:max-w-none">
              <SmallFullCalendar 
                events={calendarEvents}
                onDateClick={handleDateSelection} 
              />
            </div>

            {/* Upcoming Events Widget */}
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