import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Users,
  Calendar,
  Clock,
  MapPin,
  ArrowRight,
  Image as ImageIcon,
  Ticket,
  Sparkles,
  Trophy,
  Star,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ClubTierBadge from "../components/ClubTierBadge";
import { useAuth } from "../context/AuthContext";
import heroImage from "../assets/campus-cover.jpg";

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

const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("") || "CL";

const getCategoryBadgeClass = (category = "") => {
  const key = category.toLowerCase();
  if (key.includes("tech") || key.includes("it") || key.includes("academ")) {
    return "bg-sky-100 text-sky-800 border-sky-200";
  }
  if (key.includes("cultur") || key.includes("art") || key.includes("music")) {
    return "bg-amber-100 text-amber-800 border-amber-200";
  }
  if (key.includes("sport") || key.includes("fit")) {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (key.includes("social") || key.includes("communit")) {
    return "bg-purple-100 text-purple-800 border-purple-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
};

const WHY_JOIN_BENEFITS = [
  {
    title: "Make Friends",
    description:
      "Connect with like-minded students who share your interests and passions.",
    Icon: Users,
    iconWrapClass: "bg-sky-100 text-sky-600 ring-sky-200/70",
    accentClass: "hover:border-sky-300",
  },
  {
    title: "Develop Skills",
    description:
      "Gain valuable leadership, communication, and organizational skills.",
    Icon: Trophy,
    iconWrapClass: "bg-emerald-100 text-emerald-600 ring-emerald-200/70",
    accentClass: "hover:border-emerald-300",
  },
  {
    title: "Build Resume",
    description:
      "Enhance your resume with meaningful extracurricular activities and achievements.",
    Icon: Star,
    iconWrapClass: "bg-amber-100 text-amber-600 ring-amber-200/70",
    accentClass: "hover:border-amber-300",
  },
];

function Home() {
  const { auth } = useAuth();
  const isLoggedIn = Boolean(auth?.accessToken || auth?.user);

  const [stats, setStats] = useState({
    activeStudents: 0,
    registeredClubs: 0,
    completedEvents: 0,
  });
  const [featuredClubs, setFeaturedClubs] = useState([]);
  const [latestEvents, setLatestEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        setLoading(true);
        setLoadError("");
        const res = await axios.get(`${API_BASE_URL}/api/public/home`);
        const payload = res.data?.data;
        if (payload) {
          setStats({
            activeStudents: payload.stats?.activeStudents ?? 0,
            registeredClubs: payload.stats?.registeredClubs ?? 0,
            completedEvents: payload.stats?.completedEvents ?? 0,
          });
          setFeaturedClubs((payload.featuredClubs || []).slice(0, 6));
          setLatestEvents((payload.upcomingEvents || []).slice(0, 6));
        }
      } catch (err) {
        console.error("Failed to load home page data:", err);
        setLoadError("Unable to load live club and event data right now.");
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  const formatEventDate = (dateStr) => {
    if (!dateStr) {
      return { month: "TBA", day: "--", time: "Time TBA", full: "Date TBA" };
    }
    const d = new Date(dateStr);
    return {
      month: d.toLocaleString("en-US", { month: "short" }).toUpperCase(),
      day: d.getDate(),
      time: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      full: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <main className="flex-1">
        {/* ================= HERO SECTION ================= */}
        <section className="relative min-h-screen flex flex-col overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${heroImage})` }}
          />
          <div className="absolute inset-0 bg-slate-950/65" />

          <div className="relative z-20">
            <Navbar />
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center px-6 text-center">
            <div className="max-w-4xl">
              <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-5 py-2 mb-6 backdrop-blur-sm">
                <span className="text-sm font-medium text-slate-200">
                  University Club Management System
                </span>
              </div>

              <h1 className="text-5xl md:text-7xl font-black tracking-tight text-yellow-400 leading-tight">
                Welcome to
                <span className="block text-yellow-400">ClubLink</span>
              </h1>

              <p className="mt-6 max-w-2xl mx-auto text-base md:text-xl leading-relaxed text-slate-200">
                Your ultimate gateway to explore, join, and manage university
                clubs seamlessly.
              </p>

              <div className="mt-10 flex flex-col sm:flex-row justify-center gap-4">
                <Link
                  to={isLoggedIn ? "/dashboard" : "/register"}
                  className="rounded-full border border-white/30 bg-white/10 px-8 py-3.5 text-sm md:text-base font-semibold text-white backdrop-blur-sm transition duration-300 hover:bg-white/20"
                >
                  {isLoggedIn ? "Go to Dashboard" : "Get Started"}
                </Link>
              </div>
            </div>
          </div>

          <div className="relative z-10 pb-8 text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-300">
              Discover • Connect • Grow
            </p>
          </div>
        </section>

        {/* ================= STATISTICS SECTION ================= */}
        <section className="bg-white border-b border-slate-200 shadow-sm">
          <div className="max-w-6xl mx-auto px-6 py-10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
              {/* Active Students */}
              <div>
                <h3 className="text-4xl font-black text-slate-900 tabular-nums">
                  {loading ? (
                    <span className="inline-block h-9 w-20 rounded-lg bg-slate-200 animate-pulse" />
                  ) : (
                    stats.activeStudents.toLocaleString()
                  )}
                </h3>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  Active Students
                </p>
              </div>

              {/* Registered Clubs */}
              <div className="sm:border-l sm:border-r border-slate-200">
                <h3 className="text-4xl font-black text-slate-900 tabular-nums">
                  {loading ? (
                    <span className="inline-block h-9 w-16 rounded-lg bg-slate-200 animate-pulse" />
                  ) : (
                    stats.registeredClubs.toLocaleString()
                  )}
                </h3>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  Registered Clubs
                </p>
              </div>

              {/* Completed Events */}
              <div>
                <h3 className="text-4xl font-black text-slate-900 tabular-nums">
                  {loading ? (
                    <span className="inline-block h-9 w-16 rounded-lg bg-slate-200 animate-pulse" />
                  ) : (
                    stats.completedEvents.toLocaleString()
                  )}
                </h3>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  Completed Events
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURED CLUBS (6 CLUBS, 2 ROWS) ================= */}
        <section
          className="max-w-7xl mx-auto px-6 md:px-12 py-14"
          aria-label="Featured Clubs"
        >
          <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2">
                
                <h2 className="text-2xl md:text-3xl font-extrabold text-[#0b1b3d] tracking-tight">
                  Featured Clubs
                </h2>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Explore the top-ranked clubs shaping student life on campus
              </p>
            </div>

            <Link
              to={isLoggedIn ? "/explore" : "/register"}
              className="text-sm font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
            >
              {isLoggedIn ? "View All Clubs" : "Join to Explore All"} &rarr;
            </Link>
          </div>

          {loadError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-4 mb-6">
              {loadError}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse"
                >
                  <div className="h-40 bg-slate-200" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 w-20 bg-slate-200 rounded-full" />
                    <div className="h-5 w-2/3 bg-slate-200 rounded" />
                    <div className="h-3 w-full bg-slate-200 rounded" />
                    <div className="h-9 w-full bg-slate-200 rounded-lg mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : featuredClubs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <p className="text-sm font-semibold text-slate-500">
                No featured clubs available yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredClubs.map((club) => {
                const bannerSrc = club.banner_path || club.logo_path;
                const clubLink = `/club/${club.club_id || club._id}`;

                return (
                  <div
                    key={club._id}
                    className="group bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-200 overflow-hidden flex flex-col h-full transition-all duration-300 hover:-translate-y-1"
                  >
                    {/* Banner with Club Tier Ribbon */}
                    <div className="h-40 bg-[#899bb1] relative overflow-hidden flex items-center justify-center">
                      {bannerSrc ? (
                        <img
                          src={getImageUrl(bannerSrc)}
                          alt={club.club_name}
                          style={{ objectPosition: getImagePosition(bannerSrc) }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <ImageIcon
                          size={48}
                          className="text-[#031428]/60"
                          strokeWidth={1.5}
                        />
                      )}
                      <ClubTierBadge
                        variant="ribbon"
                        clubTier={club.clubTier}
                        score={club.gamificationScore}
                      />
                    </div>

                    {/* Card Body */}
                    <div className="px-5 pb-5 pt-0 flex-1 flex flex-col justify-between bg-[#031428] text-white">
                      <div>
                        <div className="flex items-end justify-between -mt-7 mb-3 relative z-10">
                          <div className="w-14 h-14 rounded-full border-[3px] border-[#031428] bg-white shadow-md overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-[#f0c05a]/40 group-hover:ring-[#f0c05a] transition-all">
                            {club.logo_path ? (
                              <img
                                src={getImageUrl(club.logo_path)}
                                alt={`${club.club_name} logo`}
                                style={{
                                  objectPosition: getImagePosition(
                                    club.logo_path
                                  ),
                                }}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-extrabold text-[#031428]">
                                {getInitials(club.club_name)}
                              </span>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-1 bg-white/10 text-slate-200 border border-white/15 text-[11px] font-semibold px-2.5 py-1 rounded-full">
                            <Users size={12} className="text-[#f0c05a]" />
                            {club.memberCount}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                          <h3 className="text-base font-bold text-white leading-snug">
                            {club.club_name}
                          </h3>
                          {club.status === "approved" && (
                            <svg
                              viewBox="0 0 24 24"
                              className="w-4 h-4 shrink-0"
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
                        </div>

                        <div className="flex items-center gap-2 flex-wrap mb-2.5">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(
                              club.category
                            )}`}
                          >
                            {club.category}
                          </span>
                         
                        </div>

                        <p className="text-xs text-slate-300 line-clamp-2 min-h-[2rem]">
                          {club.description ||
                            "Explore upcoming events and announcements from this club."}
                        </p>
                      </div>

                      <div className="pt-4">
                        <Link
                          to={clubLink}
                          className="flex items-center justify-center gap-1.5 w-full py-2.5 bg-[#f0c05a] hover:bg-[#e5b347] text-[#031428] rounded-xl text-xs font-bold transition-colors"
                        >
                          View Club
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= LATEST & UPCOMING EVENTS (6 EVENTS, 2 ROWS) ================= */}
        <section className="max-w-7xl mx-auto px-6 md:px-12 pb-14">
          <div className="bg-[#0b1b3d] text-white rounded-3xl p-6 md:p-10 shadow-lg">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold mb-1 tracking-tight">
                  Latest &amp; Upcoming Events
                </h2>
                <p className="text-xs md:text-sm text-slate-300">
                  Check out scheduled workshops, competitions, and recent campus activities.
                </p>
              </div>
              <Link
                to={isLoggedIn ? "/events" : "/register"}
                className="text-xs md:text-sm font-semibold text-[#f0c05a] hover:underline inline-flex items-center gap-1"
              >
                {isLoggedIn ? "View All Events" : "Register to Join Events"} &rarr;
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="bg-[#112752] rounded-2xl border border-sky-900/50 overflow-hidden animate-pulse"
                  >
                    <div className="h-44 bg-slate-800/70" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 w-3/4 bg-slate-700/70 rounded" />
                      <div className="h-3 w-1/2 bg-slate-700/70 rounded" />
                      <div className="h-9 w-full bg-slate-700/70 rounded-xl mt-3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : latestEvents.length === 0 ? (
              <div className="bg-[#112752] rounded-2xl border border-dashed border-sky-800/70 p-10 text-center">
                <Ticket className="w-8 h-8 text-sky-400/70 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-200">
                  No events available right now.
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Check back soon for new club workshops and activities.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {latestEvents.map((ev) => {
                  const dateInfo = formatEventDate(ev.date);
                  const statusLower = String(ev.status || "").toLowerCase();
                  const isCompleted = statusLower === "completed";
                  const isPostponed = statusLower === "postponed";

                  const statusLabel = isCompleted
                    ? "Completed"
                    : isPostponed
                    ? "Postponed"
                    : !ev.isUpcoming
                    ? "Recent Event"
                    : ev.type === "register"
                    ? "Registration Open"
                    : "Open Event";

                  const statusClass = isCompleted
                    ? "bg-slate-600/40 text-slate-200 border-slate-400/40"
                    : isPostponed
                    ? "bg-amber-500/20 text-amber-200 border-amber-400/40"
                    : !ev.isUpcoming
                    ? "bg-indigo-500/25 text-indigo-200 border-indigo-400/40"
                    : ev.type === "register"
                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                    : "bg-sky-500/20 text-sky-200 border-sky-400/40";

                  return (
                    <Link
                      key={ev._id}
                      to={`/events/${ev._id}`}
                      className="group bg-[#112752] rounded-2xl border border-sky-900/60 hover:border-[#f0c05a]/70 overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                    >
                      {/* Event Poster */}
                      <div className="h-48 bg-[#031428] relative overflow-hidden flex items-center justify-center">
                        {ev.poster_path ? (
                          <>
                            <img
                              src={getImageUrl(ev.poster_path)}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-110 pointer-events-none"
                            />
                            <img
                              src={getImageUrl(ev.poster_path)}
                              alt={ev.title}
                              className="relative z-10 w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                            />
                          </>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 text-sky-300/40">
                            <Ticket className="w-10 h-10" />
                            <span className="text-[10px] font-bold uppercase tracking-widest">
                              Campus Event
                            </span>
                          </div>
                        )}

                        {/* Date Badge */}
                        <div className="absolute top-3 left-3 z-20 bg-amber-100 text-amber-950 rounded-xl px-2.5 py-1.5 text-center font-extrabold shadow-md leading-tight">
                          <span className="block text-[9px] uppercase tracking-wider text-amber-700">
                            {dateInfo.month}
                          </span>
                          <span className="text-base">{dateInfo.day}</span>
                        </div>

                        {/* Status Badge */}
                        <span
                          className={`absolute top-3 right-3 z-20 text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm border ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      {/* Event Card Body */}
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            {ev.clubLogo ? (
                              <img
                                src={getImageUrl(ev.clubLogo)}
                                alt={ev.clubName}
                                className="w-5 h-5 rounded-full object-cover bg-white shrink-0"
                              />
                            ) : (
                              <span className="w-5 h-5 rounded-full bg-white/15 text-[#f0c05a] text-[9px] font-extrabold flex items-center justify-center shrink-0">
                                {getInitials(ev.clubName)}
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-sky-300 truncate">
                              {ev.clubName}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-white group-hover:text-[#f0c05a] transition-colors line-clamp-2 leading-snug">
                            {ev.title}
                          </h3>

                          <div className="space-y-1.5 text-xs text-slate-300">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3.5 h-3.5 text-[#f0c05a] shrink-0" />
                              <span className="truncate">{dateInfo.full}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="w-3.5 h-3.5 text-[#f0c05a] shrink-0" />
                              <span>{dateInfo.time}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#f0c05a] shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-3">
                          {ev.capacity > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                              <Users className="w-3.5 h-3.5 text-sky-300" />
                              {ev.participantCount} / {ev.capacity}
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-400">
                              Open seats
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1 bg-[#f0c05a] group-hover:bg-[#e5b347] text-[#031428] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors">
                            View Details
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ================= WHY JOIN A CLUB SECTION ================= */}
        <section className="bg-white border-t border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-6 md:px-12">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl md:text-3xl font-extrabold text-[#0b1b3d] tracking-tight">
                Why Join a Club?
              </h2>
              <p className="text-sm md:text-base text-slate-500 mt-2">
                Discover the amazing benefits of being part of our community
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WHY_JOIN_BENEFITS.map((benefit) => (
                <div
                  key={benefit.title}
                  className={`group bg-slate-50/70 rounded-2xl border border-slate-200 p-8 text-center shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 ${benefit.accentClass}`}
                >
                  <div
                    className={`w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center ring-4 transition-transform duration-300 group-hover:scale-105 ${benefit.iconWrapClass}`}
                  >
                    {React.createElement(benefit.Icon, {
                      className: "w-7 h-7",
                      strokeWidth: 2,
                    })}
                  </div>
                  <h3 className="text-lg font-extrabold text-[#0b1b3d] mb-2.5">
                    {benefit.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-xs mx-auto">
                    {benefit.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Home;
