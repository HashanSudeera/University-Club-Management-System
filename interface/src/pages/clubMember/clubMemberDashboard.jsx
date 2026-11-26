import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

import TopNavbar from '../../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../../components/Dashboard/SideNavbar.jsx';
import SmallFullCalendar from '../../components/Dashboard/SmallCalendar.jsx';
import MemberTierCard, { TierBadge } from '../../components/MemberTierCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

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

const ClubMemberDashboard = () => {
  const { auth } = useAuth();
  const token = auth?.accessToken || localStorage.getItem('token');

  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMemberProfile = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get(`${API_BASE_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const user = res.data;
        if (user) {
          setMemberships(user.memberships || []);
        }
      } catch (err) {
        console.error('Error loading member dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMemberProfile();
  }, [token]);

  const eventsList = [
    { date: '14', month: 'JUL', title: 'Sport Meeting', time: '4:00 PM - 6:30 PM' },
    { date: '18', month: 'JUL', title: 'Web Dev Workshop', time: '1:00 PM - 3:00 PM' },
    { date: '25', month: 'JUL', title: 'Hackathon Kickoff', time: '9:00 AM - 5:00 PM' },
  ];

  const calendarEvents = [
    { title: 'Sport Meeting', date: '2026-07-14', backgroundColor: '#EF4444' },
    { title: 'Web Dev Workshop', date: '2026-07-18', backgroundColor: '#F59E0B' },
    { title: 'Hackathon Kickoff', date: '2026-07-25', backgroundColor: '#3B82F6' },
  ];

  const handleDateSelection = (dateStr) => {
    alert(`You clicked on: ${dateStr}`);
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
              <div className="block md:hidden mb-4">
                <h1 className="text-xl font-bold text-blue-900">
                  Welcome, <span className="text-blue-600">{auth?.user?.firstName || 'Member'}</span> 👋
                </h1>
                <p className="text-xs text-blue-400 mt-0.5">
                  Here is what&apos;s happening with your clubs today.
                </p>
              </div>

              {/* Joined Clubs Header */}
              <div className="flex items-center justify-between border-b-2 border-blue-600 pb-2">
                <h2 className="text-2xl md:text-3xl font-bold text-blue-600">Joined Clubs</h2>
                <Link
                  to="/explore"
                  className="text-xs md:text-sm font-semibold text-blue-700 hover:underline"
                >
                  Explore More Clubs →
                </Link>
              </div>

              {/* Joined Clubs Grid with Per-Club Tier Badge */}
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="rounded-xl overflow-hidden bg-white h-60 animate-pulse" />
                  ))}
                </div>
              ) : memberships.length === 0 ? (
                <div className="bg-white rounded-xl p-10 text-center border border-dashed border-blue-200 space-y-3">
                  <p className="text-base font-bold text-blue-950">
                    You haven&apos;t joined any clubs yet
                  </p>
                  <p className="text-xs text-gray-500">
                    Explore university clubs and join one to earn +20 XP in that club!
                  </p>
                  <Link
                    to="/explore"
                    className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors"
                  >
                    Explore Clubs
                  </Link>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {memberships.map((m) => {
                      const club = typeof m.club_id === 'object' ? m.club_id : null;
                      if (!club) return null;
                      const cardImg = club.banner_path || club.logo_path;

                      return (
                        <Link to={`/club/${club._id}`} key={m._id}>
                          <div className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col bg-white border border-blue-100">
                            <div className="h-40 md:h-48 bg-blue-200 flex items-center justify-center overflow-hidden relative">
                              {cardImg ? (
                                <img
                                  src={getImageUrl(cardImg)}
                                  alt={club.club_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon
                                  size={56}
                                  className="text-blue-300 md:w-16 md:h-16"
                                  strokeWidth={1.5}
                                />
                              )}
                              <div className="absolute top-3 right-3 bg-white/95 rounded-full shadow-xs">
                                <TierBadge tier={m.tier} xp={m.xp} showXp={true} />
                              </div>
                            </div>
                            <div className="bg-blue-600 p-4 flex justify-between items-center min-h-[5rem]">
                              <div className="pr-2 min-w-0">
                                <h3 className="text-white text-lg font-semibold leading-tight truncate">
                                  {club.club_name}
                                </h3>
                                <p className="text-blue-100 text-sm md:text-base line-clamp-1">
                                  {club.description || 'No description provided.'}
                                </p>
                              </div>
                              <span className="bg-yellow-500 text-blue-900 px-4 py-1 rounded text-xs md:text-sm font-semibold shrink-0">
                                {club.category}
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Separate Progress Card for Each Joined Club */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-lg font-bold text-blue-950">My Club Progress Cards</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {memberships.map((m) => {
                        const club = typeof m.club_id === 'object' ? m.club_id : null;
                        if (!club) return null;
                        return (
                          <Link key={`tier-${m._id}`} to={`/clubmemberprofile/${club._id}`}>
                            <MemberTierCard
                              xp={m.xp ?? 0}
                              tier={m.tier || 'Bronze'}
                              userName={`${club.club_name} • ${m.club_role || 'Member'}`}
                              className="h-full hover:opacity-95 transition-opacity"
                            />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </main>

          {/* Right Sidebar (Calendar & Events) */}
          <aside className="w-full lg:w-100 bg-blue-50 shrink-0 p-4 md:p-6 lg:border-l border-t lg:border-t-0 border-blue-100/80 space-y-6 order-2">
            <div className="max-w-md mx-auto lg:max-w-none">
              <SmallFullCalendar events={calendarEvents} onDateClick={handleDateSelection} />
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 md:p-6 shadow-sm max-w-md mx-auto lg:max-w-none">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-blue-600">Upcoming Events</h3>
                <CalendarIcon size={20} className="text-blue-400" />
              </div>

              <div className="space-y-4">
                {eventsList.map((event, index) => (
                  <div key={index} className="flex gap-4 items-center">
                    <div className="w-12 h-12 md:w-14 md:h-14 bg-blue-100 rounded-lg flex flex-col items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-blue-400">{event.month}</span>
                      <span className="text-lg md:text-xl font-bold text-blue-600 leading-none mt-0.5">
                        {event.date}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-bold text-base text-blue-600">{event.title}</h4>
                      <div className="flex items-center gap-1.5 text-blue-300 mt-1">
                        <Clock size={12} />
                        <span className="text-xs md:text-sm">{event.time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors text-sm md:text-base">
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
