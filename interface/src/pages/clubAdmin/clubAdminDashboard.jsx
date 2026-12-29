import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Image as ImageIcon,
  Calendar as CalendarIcon,
  Clock,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

import TopNavbar from "../../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../../components/Dashboard/SideNavbar.jsx";
import SmallFullCalendar from "../../components/Dashboard/SmallCalendar.jsx";

const ClubAdminDashboard = () => {
  const { auth } = useAuth();

  const [adminClubs, setAdminClubs] = useState([]);
  const [joinedClubs, setJoinedClubs] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Mock upcoming events
  const eventsList = [
    {
      date: "14",
      month: "OCT",
      title: "Sport Meeting",
      time: "4:00 PM - 6:30 PM",
    },
    {
      date: "14",
      month: "OCT",
      title: "Sport Meeting",
      time: "4:00 PM - 6:30 PM",
    },
    {
      date: "14",
      month: "OCT",
      title: "Sport Meeting",
      time: "4:00 PM - 6:30 PM",
    },
  ];

  const calendarEvents = [
    {
      title: "Sport Meeting",
      date: "2026-07-14",
      backgroundColor: "#EF4444",
    },
    {
      title: "Web Dev Workshop",
      date: "2026-07-18",
      backgroundColor: "#F59E0B",
    },
    {
      title: "Hackathon Kickoff",
      date: "2026-07-25",
      backgroundColor: "#3B82F6",
    },
  ];

  const handleDateSelection = (dateStr) => {
    alert(`You clicked on: ${dateStr}`);
  };

  // Fetch clubs created by the logged-in Club Admin
  useEffect(() => {
    const fetchCreatedClubs = async () => {
      if (!auth?.accessToken) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError("");

        const response = await axios.get(
          "http://localhost:4000/api/clubadmin/my-clubs",
          {
            headers: {
              Authorization: `Bearer ${auth.accessToken}`,
            },
            withCredentials: true,
          },
        );

        setAdminClubs(response.data.data || []);
      } catch (error) {
        console.error("Error fetching clubs:", error);

        setError(error.response?.data?.message || "Unable to load your clubs.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCreatedClubs();
  }, [auth?.accessToken]);

  // Fetch clubs joined by the logged-in Club Admin
  useEffect(() => {
    const fetchJoinedClubs = async () => {
      if (!auth?.accessToken) {
        setJoinedClubs([]);
        return;
      }

      try {
        const response = await axios.get(
          "http://localhost:4000/api/clubadmin/joined-clubs",
          {
            headers: {
              Authorization: `Bearer ${auth.accessToken}`,
            },
            withCredentials: true,
          },
        );

        // Remove duplicate clubs
        const uniqueClubs = Array.from(
          new Map(
            (response.data.data || [])
              .filter((club) => club && club._id)
              .map((club) => [club._id, club]),
          ).values(),
        );

        setJoinedClubs(uniqueClubs);
      } catch (error) {
        console.error("Error fetching joined clubs:", error);
      }
    };

    fetchJoinedClubs();
  }, [auth?.accessToken]);

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <div className="flex flex-1 flex-col lg:flex-row overflow-y-auto">
          <main className="flex-1 p-4 md:p-6 lg:p-8 order-1">
            <div className="max-w-5xl mx-auto space-y-8">
              {/* Welcome Section */}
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
                  <h2 className="text-xl md:text-2xl font-bold text-blue-950">
                    Manage Club
                  </h2>

                  {/* Add Club button only when admin has no club */}
                  {!isLoading && adminClubs.length === 0 && !error && (
                    <Link
                      to="/clubRegister"
                      className="bg-blue-500 hover:bg-blue-300 text-white text-xs md:text-sm font-semibold px-5 md:px-6 py-2 md:py-2.5 rounded-lg transition-colors shadow-sm"
                    >
                      Add Club
                    </Link>
                  )}
                </div>

                {/* Loading */}
                {isLoading ? (
                  <div className="flex justify-center items-center h-48 bg-white rounded-xl shadow-sm border border-blue-100">
                    <span className="text-blue-900 font-semibold animate-pulse">
                      Loading club details...
                    </span>
                  </div>
                ) : error ? (
                  <div className="bg-red-100 text-red-700 p-4 rounded-lg">
                    {error}
                  </div>
                ) : adminClubs.length > 0 ? (
                  /* Display Created Clubs */
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {adminClubs.map((adminClub) => (
                      <div
                        key={adminClub._id}
                        className="bg-white rounded-xl overflow-hidden shadow-sm border border-blue-100 flex flex-col"
                      >
                        {/* Club Image */}
                        <div className="h-48 bg-[#899bb1] flex items-center justify-center">
                          {adminClub.logo_path ? (
                            <img
                              src={adminClub.logo_path}
                              alt={adminClub.club_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon
                              size={64}
                              className="text-[#031428]"
                              strokeWidth={1.5}
                            />
                          )}
                        </div>

                        {/* Club Details */}
                        <div className="bg-[#031428] p-5 flex-1 flex flex-col justify-between text-white space-y-4">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h3 className="text-lg md:text-xl font-bold leading-tight">
                                {adminClub.club_name}
                              </h3>

                              <p className="text-gray-300 text-xs md:text-sm mt-1 line-clamp-2">
                                {adminClub.description ||
                                  "No description provided."}
                              </p>
                            </div>

                            <span className="bg-[#f0c05a] text-[#031428] px-3.5 py-1 rounded text-xs font-bold shrink-0">
                              {adminClub.category}
                            </span>
                          </div>

                          {/* Member Count */}
                          <div className="flex items-center gap-3 py-1">
                            <div className="w-10 h-10 bg-[#899bb1] rounded-lg flex items-center justify-center text-[#031428] shrink-0">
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

                          {/* Approval Status */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm text-gray-300">
                              Status:
                            </span>

                            <span
                              className={`px-3 py-1 rounded text-xs font-bold ${
                                adminClub.status === "approved"
                                  ? "bg-green-200 text-green-800"
                                  : adminClub.status === "rejected"
                                    ? "bg-red-200 text-red-800"
                                    : "bg-yellow-200 text-yellow-800"
                              }`}
                            >
                              {adminClub.status?.toUpperCase() || "PENDING"}
                            </span>
                          </div>

                          {/* Approved Club */}
                          {adminClub.status === "approved" && (
                            <Link
                              to="/clubmanage"
                              className="block bg-[#324861] hover:bg-[#405b7a] text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-inner"
                            >
                              Manage Club
                            </Link>
                          )}

                          {/* Pending Club */}
                          {adminClub.status === "pending" && (
                            <p className="text-yellow-300 text-sm text-center">
                              Waiting for University Admin approval.
                            </p>
                          )}

                          {/* Rejected Club - Edit and Resubmit */}
                          {adminClub.status === "rejected" && (
                            <div className="space-y-3">
                              <p className="text-red-300 text-sm text-center">
                                This club request was rejected. You can edit and
                                resubmit your club.
                              </p>

                              <Link
                                to="/clubRegister"
                                state={{ club: adminClub }}
                                className="block bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors text-center"
                              >
                                Edit & Resubmit
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* No Clubs */
                  <div className="bg-white rounded-xl p-8 shadow-sm border border-blue-100 flex flex-col items-center justify-center text-center">
                    <Users size={48} className="text-blue-300 mb-4" />

                    <h3 className="text-lg font-bold text-blue-900 mb-2">
                      No Club Created Yet
                    </h3>

                    <p className="text-gray-500 text-sm max-w-md">
                      You haven't registered a club yet. Click the "Add Club"
                      button above to get started.
                    </p>
                  </div>
                )}
              </div>

              {/* Joined Clubs */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 shadow-sm">
                <div className="border-b-2 border-blue-900 mb-6 pb-3">
                  <h2 className="text-xl md:text-2xl font-bold text-blue-950">
                    Joined Clubs
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  {joinedClubs.length > 0 ? (
                    joinedClubs.map((club) => (
                      <Link to="/club" key={club._id}>
                        <div className="rounded-xl overflow-hidden shadow-sm flex flex-col bg-white border border-blue-100">
                          <div className="h-40 md:h-48 bg-[#899bb1] flex items-center justify-center">
                            {club.logo_path ? (
                              <img
                                src={club.logo_path}
                                alt={club.club_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon
                                size={56}
                                className="text-[#031428] md:w-16 md:h-16"
                                strokeWidth={1.5}
                              />
                            )}
                          </div>

                          <div className="bg-[#031428] p-4 flex justify-between items-center min-h-20">
                            <div className="pr-2">
                              <h3 className="text-white text-lg font-semibold leading-tight">
                                {club.club_name}
                              </h3>

                              <p className="text-gray-300 text-sm md:text-base line-clamp-1">
                                {club.description || "No description available"}
                              </p>
                            </div>

                            <span className="bg-[#f0c05a] text-[#031428] px-4 py-1 rounded text-xs md:text-sm font-bold shrink-0">
                              {club.category}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="col-span-full text-center py-10 bg-white rounded-xl border border-blue-100">
                      <Users size={40} className="mx-auto text-blue-300 mb-3" />

                      <p className="text-gray-500">
                        You haven't joined any clubs yet.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>

          {/* Right Sidebar */}
          <aside className="w-full lg:w-95 bg-blue-50 shrink-0 p-4 md:p-6 lg:border-l border-t lg:border-t-0 border-blue-100/80 space-y-6 order-2">
            <div className="max-w-md mx-auto lg:max-w-none">
              <SmallFullCalendar
                events={calendarEvents}
                onDateClick={handleDateSelection}
              />
            </div>

            {/* Upcoming Events */}
            <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-5 md:p-6 shadow-sm max-w-md mx-auto lg:max-w-none">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-blue-950">
                  Upcoming Events
                </h3>

                <CalendarIcon size={20} className="text-blue-500" />
              </div>

              <div className="space-y-4">
                {eventsList.map((event, index) => (
                  <div key={index} className="flex gap-4 items-center">
                    <div className="w-12 h-12 md:w-14 md:h-14 bg-blue-200/70 rounded-lg flex flex-col items-center justify-center shrink-0 text-[#031428]">
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        {event.month}
                      </span>

                      <span className="text-lg md:text-xl font-bold leading-none mt-0.5">
                        {event.date}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-base text-blue-950">
                        {event.title}
                      </h4>

                      <div className="flex items-center gap-1.5 text-blue-600 font-medium mt-1">
                        <Clock size={12} />

                        <span className="text-xs md:text-sm">{event.time}</span>
                      </div>
                    </div>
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
