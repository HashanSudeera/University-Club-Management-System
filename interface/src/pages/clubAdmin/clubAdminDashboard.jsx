import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
  Image as ImageIcon,
  Calendar as CalendarIcon,
  Clock,
  Users,
  EyeOff,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

import TopNavbar from "../../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../../components/Dashboard/SideNavbar.jsx";
import SmallFullCalendar from "../../components/Dashboard/SmallCalendar.jsx";

const API_BASE_URL = "http://localhost:4000";

const getImageUrl = (path) => {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const getImagePosition = (path) => {
  const match = String(path || "").match(
    /#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/
  );
  return match ? `${match[1]}% ${match[2]}%` : "50% 50%";
};

const ClubAdminDashboard = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();

  const [adminClubs, setAdminClubs] = useState([]);
  const [joinedClubs, setJoinedClubs] = useState([]);
  const [events, setEvents] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [error, setError] = useState("");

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
          `${API_BASE_URL}/api/clubadmin/my-clubs`,
          {
            headers: {
              Authorization: `Bearer ${auth.accessToken}`,
            },
            withCredentials: true,
          }
        );

        setAdminClubs(response.data.data || []);
      } catch (err) {
        console.error("Error fetching clubs:", err);
        setError(err.response?.data?.message || "Unable to load your clubs.");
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
          `${API_BASE_URL}/api/clubadmin/joined-clubs`,
          {
            headers: {
              Authorization: `Bearer ${auth.accessToken}`,
            },
            withCredentials: true,
          }
        );

        // Remove duplicate clubs
        const uniqueClubs = Array.from(
          new Map(
            (response.data.data || [])
              .filter((club) => club && club._id)
              .map((club) => [club._id, club])
          ).values()
        );

        setJoinedClubs(uniqueClubs);
      } catch (err) {
        console.error("Error fetching joined clubs:", err);
      }
    };

    fetchJoinedClubs();
  }, [auth?.accessToken]);

  // Fetch live events for admin's managed or joined clubs
  useEffect(() => {
    const fetchDashboardEvents = async () => {
      if (!auth?.accessToken) {
        setLoadingEvents(false);
        return;
      }

      try {
        const clubRes = await axios.get(`${API_BASE_URL}/api/clubs/my-clubs`, {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
          withCredentials: true,
        });
        const myClubs = clubRes.data?.data || [];

        const eventRes = await axios.get(`${API_BASE_URL}/api/events`);
        const allEvents = eventRes.data?.data || [];

        const myClubIds = myClubs.map((c) => c.club_id).filter(Boolean);
        const myClubMongoIds = myClubs
          .map((c) => c._id?.toString())
          .filter(Boolean);
        const currentUserId = auth?.user?.id || auth?.user?._id;

        const filteredEvents = allEvents.filter((ev) => {
          const isClubEvent =
            (ev.club_id && myClubIds.includes(ev.club_id)) ||
            (ev.club_id && myClubMongoIds.includes(String(ev.club_id)));
          const isCreator =
            currentUserId &&
            (ev.createdBy?._id || ev.createdBy)?.toString() ===
              String(currentUserId);

          return isClubEvent || isCreator;
        });

        setEvents(filteredEvents);
      } catch (err) {
        console.error("Error loading admin dashboard events:", err);
      } finally {
        setLoadingEvents(false);
      }
    };

    fetchDashboardEvents();
  }, [auth?.accessToken, auth?.user?.id, auth?.user?._id]);

  // Exclude clubs owned/managed by this admin from the Joined Clubs list
  const otherJoinedClubs = useMemo(() => {
    const ownedMongoIds = new Set(
      adminClubs.map((c) => c._id && String(c._id)).filter(Boolean)
    );
    const ownedClubIds = new Set(
      adminClubs.map((c) => c.club_id).filter(Boolean)
    );
    const currentUserId = auth?.user?.id || auth?.user?._id;
    const currentCustomUserId = auth?.user?.user_id;

    return joinedClubs.filter((club) => {
      if (!club) return false;
      if (club._id && ownedMongoIds.has(String(club._id))) return false;
      if (club.club_id && ownedClubIds.has(club.club_id)) return false;

      const creatorId =
        typeof club.createdBy === "object"
          ? club.createdBy?._id
          : club.createdBy;
      if (
        currentUserId &&
        creatorId &&
        String(creatorId) === String(currentUserId)
      ) {
        return false;
      }
      if (
        club.clubadmin_id &&
        ((currentCustomUserId && club.clubadmin_id === currentCustomUserId) ||
          (currentUserId && String(club.clubadmin_id) === String(currentUserId)))
      ) {
        return false;
      }

      return true;
    });
  }, [adminClubs, joinedClubs, auth?.user?.id, auth?.user?._id, auth?.user?.user_id]);

  // Format real events for SmallFullCalendar dots
  const calendarEvents = events.map((event) => ({
    id: event._id,
    title: event.title,
    date: event.date ? new Date(event.date).toISOString().split("T")[0] : "",
    backgroundColor: event.type === "register" ? "#F59E0B" : "#031428",
  }));

  // Sort upcoming events: future events first, then recent past events
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const upcomingOnly = events
    .filter((e) => e.date && new Date(e.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const recentPast = events
    .filter((e) => e.date && new Date(e.date) < now)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const displayUpcoming = [...upcomingOnly, ...recentPast].slice(0, 4);

  const formatEventDate = (dateString) => {
    if (!dateString) return { month: "TBD", date: "--", time: "Time TBA" };
    const d = new Date(dateString);
    const month = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
    const date = d.getDate();
    const time = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    return { month, date, time };
  };

  const handleDateSelection = () => {
    navigate("/eventcalendar");
  };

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
                          {adminClub.banner_path || adminClub.logo_path ? (
                            <img
                              src={getImageUrl(
                                adminClub.banner_path || adminClub.logo_path
                              )}
                              alt={adminClub.club_name}
                              style={{
                                objectPosition: getImagePosition(
                                  adminClub.banner_path || adminClub.logo_path
                                ),
                              }}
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
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-full bg-white border-2 border-[#f0c05a]/50 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                                {adminClub.logo_path ? (
                                  <img
                                    src={getImageUrl(adminClub.logo_path)}
                                    alt={`${adminClub.club_name} logo`}
                                    style={{
                                      objectPosition: getImagePosition(
                                        adminClub.logo_path
                                      ),
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-sm font-extrabold text-[#031428]">
                                    {(adminClub.club_name || "CL")
                                      .split(/\s+/)
                                      .filter(Boolean)
                                      .slice(0, 2)
                                      .map((w) => w[0]?.toUpperCase())
                                      .join("") || "CL"}
                                  </span>
                                )}
                              </div>

                              <div className="min-w-0">
                                <h3 className="text-lg md:text-xl font-bold leading-tight flex items-center gap-1.5 flex-wrap">
                                  <span>{adminClub.club_name}</span>
                                  {adminClub.status === "approved" && (
                                    <svg
                                      viewBox="0 0 24 24"
                                      className="w-5 h-5 shrink-0"
                                      role="img"
                                      aria-label="Verified Club"
                                    >
                                      <title>Verified Club</title>
                                      <path
                                        fill="#1D9BF0"
                                        d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                                      />
                                      <path
                                        fill="#ffffff"
                                        d="M10.54 16.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"
                                      />
                                    </svg>
                                  )}
                                  {adminClub.status === "approved" &&
                                    adminClub.isVisible === false && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                                        <EyeOff size={11} />
                                        Hidden
                                      </span>
                                    )}
                                </h3>

                                <p className="text-gray-300 text-xs md:text-sm mt-1 line-clamp-2">
                                  {adminClub.description ||
                                    "No description provided."}
                                </p>
                              </div>
                            </div>

                            <span className="bg-[#f0c05a] text-[#031428] px-3.5 py-1 rounded text-xs font-bold shrink-0">
                              {adminClub.category}
                            </span>
                          </div>

                          {/* Member Count */}

                          {/* Approval Status (only shown for pending/rejected clubs) */}
                          {adminClub.status !== "approved" && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm text-gray-300">
                                Status:
                              </span>

                              <span
                                className={`px-3 py-1 rounded text-xs font-bold ${
                                  adminClub.status === "rejected"
                                    ? "bg-red-200 text-red-800"
                                    : "bg-yellow-200 text-yellow-800"
                                }`}
                              >
                                {adminClub.status?.toUpperCase() || "PENDING"}
                              </span>
                            </div>
                          )}

                          {/* Approved Club */}
                          {adminClub.status === "approved" && (
                            <div className="grid grid-cols-2 gap-3">
                              <Link
                                to={`/clubmanage/${adminClub.club_id || adminClub._id}`}
                                className="block bg-[#324861] hover:bg-[#405b7a] text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-inner"
                              >
                                Manage Club
                              </Link>
                              <Link
                                to={`/club/${adminClub.club_id || adminClub._id}`}
                                className="block bg-[#f0c05a] hover:bg-[#e5b347] text-[#031428] text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors text-center shadow-inner"
                              >
                                View Club
                              </Link>
                            </div>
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
                              {adminClub.rejectionFeedback ? (
                                <div className="rounded-lg bg-red-950/60 border border-red-400/40 p-3 text-left">
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-red-300 mb-1">
                                    University Admin Feedback
                                  </p>
                                  <p className="text-xs text-red-100 leading-relaxed whitespace-pre-wrap">
                                    {adminClub.rejectionFeedback}
                                  </p>
                                </div>
                              ) : (
                                <p className="text-red-300 text-sm text-center">
                                  This club request was rejected. You can edit and
                                  resubmit your club.
                                </p>
                              )}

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
                  {otherJoinedClubs.length > 0 ? (
                    otherJoinedClubs.map((club) => (
                      <Link
                        to={`/club/${club.club_id || club._id}`}
                        key={club._id}
                      >
                        <div className="rounded-xl overflow-hidden shadow-sm flex flex-col bg-white border border-blue-100">
                          <div className="h-40 md:h-48 bg-[#899bb1] flex items-center justify-center">
                            {club.banner_path || club.logo_path ? (
                              <img
                                src={getImageUrl(
                                  club.banner_path || club.logo_path
                                )}
                                alt={club.club_name}
                                style={{
                                  objectPosition: getImagePosition(
                                    club.banner_path || club.logo_path
                                  ),
                                }}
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

          {/* Right Sidebar: Dynamic Calendar & Live Upcoming Events */}
          <aside className="w-full lg:w-[380px] bg-blue-50 shrink-0 p-4 md:p-6 lg:border-l border-t lg:border-t-0 border-blue-100/80 space-y-6 order-2">
            <div className="max-w-md mx-auto lg:max-w-none">
              <SmallFullCalendar
                events={calendarEvents}
                onDateClick={handleDateSelection}
              />
            </div>

            {/* Upcoming Events */}
            <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-5 md:p-6 shadow-sm max-w-md mx-auto lg:max-w-none">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold text-blue-950">
                  Upcoming Events
                </h3>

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
                          <span className="text-[10px] font-bold uppercase tracking-wider">
                            {month}
                          </span>
                          <span className="text-lg font-extrabold leading-none mt-0.5">
                            {date}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-sm text-blue-950 group-hover:text-blue-700 transition-colors truncate">
                            {event.title}
                          </h4>
                          <div className="flex items-center gap-1.5 text-blue-600 font-medium mt-0.5">
                            <Clock size={11} className="shrink-0" />
                            <span className="text-xs truncate">{time}</span>
                            {event.location && (
                              <span className="text-xs text-gray-400 truncate">
                                • {event.location}
                              </span>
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
                onClick={() => navigate("/eventcalendar")}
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
