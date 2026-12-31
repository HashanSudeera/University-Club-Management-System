import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast"; // pop-up messages
import { motion, MotionConfig } from "framer-motion"; // smooth animations
import CountUpModule from "react-countup"; // numbers that count up
import Chart from "react-apexcharts"; // modern charts
import {
  Users,
  Box,
  Bookmark,
  CalendarDays,
  CalendarCheck,
  UserCheck,
  TrendingUp,
  TrendingDown,
  Trophy,
  Rocket,
  Download,
  Filter,
  Activity,
  Inbox,
  PartyPopper,
  RefreshCw,
} from "lucide-react";

// Layout components from your group project (NOT edited)
import TopNavbar from "../../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../../components/Dashboard/SideNavbar.jsx";

// Works with both kinds of module export of react-countup
const CountUp = CountUpModule?.default || CountUpModule;

// ------------------------------------------------------------
// WHAT IS ON THIS PAGE (and what is NOT, because the side menu already has it)
//   - Club Admin Request page  -> only a count is shown here
//   - Events Calendar page     -> only event numbers/analytics are shown here (no event list)
//   - Announcements page       -> nothing about announcements is shown here
//   - Club Explore page        -> "View club" buttons open it
// ------------------------------------------------------------

// 1) DUMMY DATA

// Returns a date string (YYYY-MM-DD) that is "n" days from today.
// Using today's date means the dummy events never look old.
const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

// ---------- Clubs ----------
// lastEventDaysAgo: days since the club's last event
// joined90d: new members who joined in the last 3 months
const clubs = [
  { id: 1, name: "IT Club", members: 300, status: "active", admin: "Kasun Perera", eventsHeld: 12, lastEventDaysAgo: 8, joined90d: 46 },
  { id: 2, name: "Robotics Society", members: 78, status: "active", admin: "Nimali Silva", eventsHeld: 9, lastEventDaysAgo: 20, joined90d: 18 },
  { id: 3, name: "Photography Club", members: 69, status: "active", admin: "Oshadi Lakmali", eventsHeld: 6, lastEventDaysAgo: 25, joined90d: 9 },
  { id: 4, name: "Cricket Club", members: 210, status: "active", admin: "Dilan Fernando", eventsHeld: 15, lastEventDaysAgo: 5, joined90d: 31 },
  { id: 5, name: "Science Society", members: 64, status: "active", admin: "Isuri Madushani", eventsHeld: 5, lastEventDaysAgo: 72, joined90d: 3 },
  { id: 6, name: "Chess Club", members: 41, status: "disabled", admin: "Pasan Kumara", eventsHeld: 2, lastEventDaysAgo: 120, joined90d: 0 },
  { id: 7, name: "Environmental Club", members: 45, status: "active", admin: "Lakshi Dias", eventsHeld: 4, lastEventDaysAgo: 66, joined90d: 2 },
  { id: 8, name: "Football Club", members: 180, status: "active", admin: "Amal Jayawardena", eventsHeld: 11, lastEventDaysAgo: 15, joined90d: 22 },
  { id: 9, name: "Business Club", members: 110, status: "active", admin: "Hasini Perera", eventsHeld: 8, lastEventDaysAgo: 14, joined90d: 14 },
  { id: 10, name: "Volunteer Corps", members: 150, status: "active", admin: "Chamod Rathnayake", eventsHeld: 13, lastEventDaysAgo: 6, joined90d: 27 },
  { id: 11, name: "Art Club", members: 100, status: "active", admin: "Sanduni Jayasinghe", eventsHeld: 7, lastEventDaysAgo: 30, joined90d: 11 },
  { id: 12, name: "Drama Club", members: 95, status: "active", admin: "Ruwan Bandara", eventsHeld: 6, lastEventDaysAgo: 45, joined90d: 6 },
  { id: 13, name: "Music Circle", members: 72, status: "active", admin: "Kavindi Perera", eventsHeld: 4, lastEventDaysAgo: 90, joined90d: 4 },
  { id: 14, name: "Debate Society", members: 88, status: "active", admin: "Tharindu Wijesinghe", eventsHeld: 10, lastEventDaysAgo: 9, joined90d: 12 },
  { id: 15, name: "Law Students Union", members: 83, status: "active", admin: "Yasiru Herath", eventsHeld: 7, lastEventDaysAgo: 33, joined90d: 8 },
];

// ---------- Events ----------
// status: "upcoming" or "completed"
// registered = students who registered, attended = students who came (completed events only)
const events = [
  { id: 1, title: "Hackathon Kickoff", club: "IT Club", date: daysFromNow(3), time: "9:00 AM - 5:00 PM", status: "upcoming", registered: 120, attended: 0 },
  { id: 2, title: "Inter-Faculty Cricket Final", club: "Cricket Club", date: daysFromNow(6), time: "2:00 PM - 6:00 PM", status: "upcoming", registered: 300, attended: 0 },
  { id: 3, title: "Art Exhibition", club: "Art Club", date: daysFromNow(9), time: "10:00 AM - 4:00 PM", status: "upcoming", registered: 150, attended: 0 },
  { id: 4, title: "Debate Finals", club: "Debate Society", date: daysFromNow(12), time: "3:00 PM - 6:00 PM", status: "upcoming", registered: 90, attended: 0 },
  { id: 5, title: "Charity Run", club: "Volunteer Corps", date: daysFromNow(16), time: "6:30 AM - 9:30 AM", status: "upcoming", registered: 200, attended: 0 },
  { id: 6, title: "Career Talk", club: "Business Club", date: daysFromNow(21), time: "4:00 PM - 6:00 PM", status: "upcoming", registered: 110, attended: 0 },
  { id: 7, title: "Robotics Demo Day", club: "Robotics Society", date: daysFromNow(-4), time: "1:00 PM - 4:00 PM", status: "completed", registered: 80, attended: 62 },
  { id: 8, title: "Photography Walk", club: "Photography Club", date: daysFromNow(-9), time: "7:00 AM - 10:00 AM", status: "completed", registered: 45, attended: 38 },
  { id: 9, title: "Drama Night", club: "Drama Club", date: daysFromNow(-14), time: "6:00 PM - 9:00 PM", status: "completed", registered: 140, attended: 118 },
  { id: 10, title: "Football Friendly", club: "Football Club", date: daysFromNow(-18), time: "4:00 PM - 6:00 PM", status: "completed", registered: 160, attended: 85 },
  { id: 11, title: "Law Moot Court", club: "Law Students Union", date: daysFromNow(-25), time: "9:00 AM - 1:00 PM", status: "completed", registered: 70, attended: 66 },
  { id: 12, title: "Science Fair", club: "Science Society", date: daysFromNow(-30), time: "10:00 AM - 3:00 PM", status: "completed", registered: 200, attended: 150 },
];

// ---------- Monthly numbers (for the charts) ----------
// One row per month for the last 12 months. Generated here only for dummy data.
// From a real API you would receive the same shape.
const now = new Date();
const monthLabels = Array.from({ length: 12 }, (_, i) => {
  const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
  return d.toLocaleString("en-US", { month: "short" });
});

const monthlyData = monthLabels.map((month, i) => {
  const eventsPlanned = 8 + ((i * 3) % 6);
  return {
    month,
    newMembers: 60 + ((i * 7) % 23) * 2 + i * 3, // members who joined a club
    membersLeft: 14 + ((i * 5) % 9) + Math.floor(i / 3), // members who left a club
    eventsPlanned,
    eventsCompleted: eventsPlanned - (i % 2),
  };
});

// ---------- Club admin requests waiting for approval ----------
// The requests are managed on the "Club Admin Request" page.
// Here we only need the number of waiting requests.
const adminRequestsData = [
  { id: 1, name: "Jane Cooper", club: "Football Club" },
  { id: 2, name: "Wade Warren", club: "Music Circle" },
  { id: 3, name: "Esther Howard", club: "Chess Club" },
  { id: 4, name: "Jenny Wilson", club: "Environmental Club" },
];

// ---------- Recent activity (system log) ----------
// type: club | member | event | admin
const activities = [
  { id: 1, type: "admin", text: "Kasun Perera was approved as Club Admin of IT Club", hoursAgo: 2 },
  { id: 2, type: "member", text: "12 new students joined Cricket Club", hoursAgo: 5 },
  { id: 3, type: "event", text: "Hackathon Kickoff was scheduled by IT Club", hoursAgo: 8 },
  { id: 4, type: "club", text: "Photography Club updated its profile", hoursAgo: 30 },
  { id: 5, type: "member", text: "A member was removed from Music Circle", hoursAgo: 48 },
  { id: 6, type: "event", text: "Art Exhibition was scheduled by Art Club", hoursAgo: 52 },
  { id: 7, type: "admin", text: "Ruwan Bandara was assigned as Club Admin of Drama Club", hoursAgo: 70 },
  { id: 8, type: "club", text: "Chess Club was disabled", hoursAgo: 96 },
];

// 2) SMALL UI PIECES

// Grey pulsing block shown while data is loading
const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200 ${className}`} />
);

// White card with a title, a small gold line and an optional action (button/link).
// It fades in and slides up when it appears on the screen.
const Card = ({ id, title, subtitle, action, loading = false, className = "", children }) => (
  <motion.section
    id={id}
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.1 }}
    transition={{ duration: 0.45, ease: "easeOut" }}
    className={`scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md md:p-6 ${className}`}
  >
    {(title || action) && (
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#031428] md:text-xl">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 md:text-sm">{subtitle}</p>}
          <span className="mt-2 block h-1 w-10 rounded-full bg-[#f0c05a]" />
        </div>
        {action}
      </header>
    )}
    {/* While loading we show a grey placeholder instead of the content */}
    {loading ? (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-5/6" />
        <Skeleton className="h-10 w-4/6" />
      </div>
    ) : (
      children
    )}
  </motion.section>
);

// Dark statistic card: label, number that counts up, small note, icon and an optional mini chart.
// spark = { data: [numbers], color: "#hex" } draws a small trend line at the bottom.
// If onClick is given, the whole card becomes a button.
const StatCard = ({ label, value, suffix = "", sub, icon: Icon, iconBg, iconColor, spark, loading, onClick, index = 0 }) => {
  // Mini chart settings (useMemo so the chart does not redraw for nothing)
  const sparkOptions = useMemo(
    () => ({
      chart: { type: "area", sparkline: { enabled: true }, animations: { speed: 600 } },
      stroke: { curve: "smooth", width: 2 },
      colors: [spark?.color || "#f0c05a"],
      fill: { type: "gradient", gradient: { opacityFrom: 0.4, opacityTo: 0 } },
      tooltip: { enabled: false },
    }),
    [spark?.color]
  );

  const Tag = onClick ? motion.button : motion.div;

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
      whileHover={onClick ? { y: -3 } : undefined}
      className={`flex w-full flex-col justify-between gap-3 rounded-2xl bg-[#031428] p-5 text-left text-white shadow-sm transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f0c05a] ${onClick ? "cursor-pointer" : ""}`}
    >
      {loading ? (
        <div className="h-[92px] w-full animate-pulse rounded-lg bg-[#1e324a]" />
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-300 md:text-sm">{label}</p>
              <h3 className="mt-1 text-2xl font-bold text-[#f0c05a] md:text-3xl">
                <CountUp end={value} duration={1.2} separator="," suffix={suffix} preserveValue />
              </h3>
              <p className="mt-1 truncate text-[11px] text-slate-400">{sub}</p>
            </div>
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}>
              <Icon size={22} />
            </div>
          </div>
          {spark && <Chart type="area" height={40} options={sparkOptions} series={[{ name: label, data: spark.data }]} />}
        </>
      )}
    </Tag>
  );
};

// Small white card that highlights one interesting fact (icon, label, main value, detail)
const HighlightCard = ({ icon: Icon, label, value, detail, loading, index = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay: 0.3 + index * 0.06 }}
    className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
  >
    {loading ? (
      <Skeleton className="h-14 w-full" />
    ) : (
      <>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0c05a] text-[#031428]">
          <Icon size={22} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="truncate text-base font-bold text-[#031428]">{value}</p>
          <p className="truncate text-xs text-slate-500">{detail}</p>
        </div>
      </>
    )}
  </motion.div>
);

// Small green/red chip that shows a trend, for example "▲ 12% vs previous 6 months"
const TrendChip = ({ value, label }) => {
  if (value === null || value === undefined) return null;
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
      {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {Math.abs(value)}%<span className="hidden font-normal text-slate-500 sm:inline">{label}</span>
    </span>
  );
};

// Drop-down used in the filter bar. options = [{ value, label }]
const FilterSelect = ({ icon: Icon, label, value, onChange, options }) => (
  <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus-within:ring-2 focus-within:ring-[#031428]/20">
    <Icon size={16} className="text-slate-400" />
    <span className="sr-only">{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="cursor-pointer bg-transparent pr-1 font-medium text-[#031428] outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);

// Pill-style switch (for example 3M / 6M / 12M). The dark pill slides to the selected option.
const SegmentedControl = ({ name, value, onChange, options }) => (
  <div role="tablist" className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
    {options.map((o) => {
      const active = o.value === value;
      return (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={active}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={`relative z-10 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${active ? "text-white" : "text-slate-600 hover:text-[#031428]"}`}
        >
          {active && (
            <motion.span
              layoutId={`segment-${name}`}
              className="absolute inset-0 -z-10 rounded-lg bg-[#031428]"
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
            />
          )}
          {o.label}
        </button>
      );
    })}
  </div>
);

// Small coloured label (for example "Disabled")
const badgeTones = {
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  blue: "bg-sky-50 text-sky-700 ring-sky-200",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const Badge = ({ tone = "slate", children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${badgeTones[tone]}`}>
    {children}
  </span>
);

// Message shown when a list has no items. "action" adds an optional button.
const EmptyState = ({ icon: Icon, text, action }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-8 text-center">
    <Icon size={28} className="text-slate-400" />
    <p className="text-sm text-slate-500">{text}</p>
    {action && (
      <button type="button" onClick={action.onClick} className="mt-1 rounded-lg bg-[#031428] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1e324a]">
        {action.label}
      </button>
    )}
  </div>
);

// 3) THE PAGE

// Name shown in the greeting. Later: take it from your logged-in user (useAuth).
const ADMIN_NAME = "Alice";

// Page links used by the buttons. CHANGE these when you have the real routes.
const ROUTES = {
  clubAdminRequests: "/ClubadminRequest",
  events: "/events",
  clubs: "/clubs",
  clubDetails: "/clubs", // club id is added at the end, e.g. /clubs/3
};

// Rules used by the "Needs attention" card
const INACTIVE_DAYS = 60; // no event for this many days = inactive club
const LOW_MEMBERS = 50; // fewer members than this = low members
const LOW_ATTENDANCE = 60; // attendance % below this = low attendance

// Settings shared by the line and bar charts (no toolbar, light grid, soft grey text)
const baseChart = {
  chart: { toolbar: { show: false }, zoom: { enabled: false }, fontFamily: "inherit", animations: { speed: 700 } },
  dataLabels: { enabled: false },
  grid: { borderColor: "#e2e8f0", strokeDashArray: 4 },
  xaxis: { axisBorder: { show: false }, axisTicks: { show: false }, labels: { style: { colors: "#64748b", fontSize: "12px" } } },
  yaxis: { labels: { style: { colors: "#64748b", fontSize: "12px" }, formatter: (v) => Math.round(v) } },
  tooltip: { theme: "light" },
};

// Options for the filters
const rangeOptions = [
  { value: 3, label: "3M", title: "Last 3 months" },
  { value: 6, label: "6M", title: "Last 6 months" },
  { value: 12, label: "12M", title: "Last 12 months" },
];
const activityOptions = [
  { value: "all", label: "All activity" },
  { value: "club", label: "Clubs" },
  { value: "member", label: "Members" },
  { value: "event", label: "Events" },
  { value: "admin", label: "Club admins" },
];

// Icon for each activity type in the activity feed
const activityIcons = {
  club: Box,
  member: Users,
  event: CalendarDays,
  admin: UserCheck,
};

// Tabs for the "Needs attention" card
const attentionTabs = [
  { key: "all", label: "All" },
  { key: "inactive", label: "Inactive" },
  { key: "disabled", label: "Disabled" },
  { key: "lowMembers", label: "Low members" },
  { key: "lowAttendance", label: "Low attendance" },
];

// Left border colour for each problem type in "Needs attention"
const issueBorder = {
  disabled: "border-l-slate-300",
  inactive: "border-l-amber-400",
  lowAttendance: "border-l-rose-400",
  lowMembers: "border-l-sky-400",
};

// ---------- Small helper functions ----------

// Add up one field of many rows
const sumBy = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

// 5 -> "5h ago", 52 -> "2d ago"
const timeAgo = (hours) => (hours < 1 ? "Just now" : hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`);

// (3, "request") -> "3 requests"
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// "Good morning" / "Good afternoon" / "Good evening"
const getGreeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

// Highlights the percentage part ("13.2%") inside ApexCharts horizontal bar data labels
const highlightBarPercentages = (containerEl) => {
  if (!containerEl) return;

  requestAnimationFrame(() => {
    const labels = containerEl.querySelectorAll(".apexcharts-datalabels text");
    labels.forEach((textEl) => {
      const fullText = textEl.textContent?.trim() || "";
      const match = fullText.match(/^(\d+)\s+(\d+(?:\.\d+)?%)$/);
      if (!match) return;

      const [, countPart, pctPart] = match;
      textEl.innerHTML = `<tspan fill="#031428" font-weight="700">${countPart}</tspan><tspan dx="6" fill="#d97706" font-weight="700">${pctPart}</tspan>`;
    });
  });
};

const UniversityAdminDashboard = () => {
  const navigate = useNavigate();
  const clubBarChartWrapRef = useRef(null);

  // ---------- State ----------
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [range, setRange] = useState(6); // how many months the charts show
  const [activityType, setActivityType] = useState("all"); // activity feed filter
  const [attentionFilter, setAttentionFilter] = useState("all"); // "Needs attention" tabs

  // Fake loading time so you can see the skeletons.
  // When you connect the real API, fetch the data here and then call setLoading(false).
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(timer);
  }, []);

  // ---------- Numbers for the charts: the last "range" months ----------
  const monthly = useMemo(() => monthlyData.slice(-range), [range]);
  const months = useMemo(() => monthly.map((m) => m.month), [monthly]);

  // Number of club admin requests waiting (they are managed on the "Club Admin Request" page)
  const pendingRequests = adminRequestsData.length;

  // Growth of joined members compared with the period before
  // (for example last 6 months vs the 6 months before). Only possible when we have enough months.
  const growthPct = useMemo(() => {
    if (range * 2 > monthlyData.length) return null;
    const previous = sumBy(monthlyData.slice(-range * 2, -range), "newMembers");
    const current = sumBy(monthly, "newMembers");
    return previous ? Math.round(((current - previous) / previous) * 100) : null;
  }, [range, monthly]);

  // ---------- Statistic cards ----------
  const stats = useMemo(() => {
    const upcoming = events
      .filter((e) => e.status === "upcoming")
      .sort((a, b) => a.date.localeCompare(b.date));
    const completed = events.filter((e) => e.status === "completed");
    const registered = sumBy(completed, "registered");
    const attended = sumBy(completed, "attended");

    return {
      totalMembers: sumBy(clubs, "members"),
      joinedMembers: sumBy(monthly, "newMembers"),
      leftMembers: sumBy(monthly, "membersLeft"),
      totalClubs: clubs.length,
      activeEvents: upcoming.length,
      nextEvent: upcoming[0]?.title,
      completedEvents: sumBy(monthly, "eventsCompleted"),
      attendanceRate: registered ? Math.round((attended / registered) * 100) : 0,
      completedCount: completed.length,
    };
  }, [monthly]);

  // ---------- Highlights (interesting facts, not shown anywhere else) ----------
  const highlights = useMemo(() => {
    const fastestClub = [...clubs].sort((a, b) => b.joined90d - a.joined90d)[0];

    const bestEvent = events
      .filter((e) => e.status === "completed" && e.registered > 0)
      .map((e) => ({ ...e, rate: Math.round((e.attended / e.registered) * 100) }))
      .sort((a, b) => b.rate - a.rate)[0];

    const busiestMonth = [...monthly].sort((a, b) => b.eventsCompleted - a.eventsCompleted)[0];

    return { fastestClub, bestEvent, busiestMonth };
  }, [monthly]);

  // ---------- Most active clubs (by events held) ----------
  const activeClubs = useMemo(() => [...clubs].sort((a, b) => b.eventsHeld - a.eventsHeld).slice(0, 5), []);
  const maxEvents = activeClubs[0]?.eventsHeld || 1;

  // ---------- Club-wise members (sorted highest to lowest) ----------
  const sortedClubsByMembers = useMemo(
    () => [...clubs].sort((a, b) => b.members - a.members),
    []
  );

  const totalClubMembers = useMemo(
    () => sumBy(sortedClubsByMembers, "members"),
    [sortedClubsByMembers]
  );

  // Horizontal bar chart: fixed upper scale so longest bar leaves clean room for label + highlighted %
  const clubMembersBarChart = useMemo(() => {
    const highestMemberCount = Math.max(...sortedClubsByMembers.map((c) => c.members), 0);
    const chartMax = Math.ceil((highestMemberCount + 30) / 10) * 10;

    return {
      options: {
        ...baseChart,
        chart: {
          ...baseChart.chart,
          type: "bar",
          events: {
            mounted: () => highlightBarPercentages(clubBarChartWrapRef.current),
            updated: () => highlightBarPercentages(clubBarChartWrapRef.current),
          },
        },
        colors: ["#031428"],
        plotOptions: {
          bar: {
            horizontal: true,
            borderRadius: 6,
            barHeight: "62%",
            dataLabels: {
              position: "top",
            },
          },
        },
        dataLabels: {
          enabled: true,
          textAnchor: "start",
          offsetX: 10,
          formatter: (val) => {
            const pct = totalClubMembers ? ((val / totalClubMembers) * 100).toFixed(1) : "0.0";
            return `${val} ${pct}%`;
          },
          style: {
            colors: ["#031428"],
            fontSize: "12px",
            fontWeight: 700,
          },
        },
        xaxis: {
          ...baseChart.xaxis,
          categories: sortedClubsByMembers.map((c) => c.name),
          min: 0,
          max: chartMax,
          tickAmount: 6,
          title: {
            text: "Members & Share (%)",
            style: { color: "#64748b", fontSize: "12px", fontWeight: 500 },
          },
        },
        yaxis: {
          labels: {
            style: { colors: "#031428", fontSize: "12px", fontWeight: 600 },
          },
        },
        grid: {
          ...baseChart.grid,
          padding: {
            right: 38,
          },
        },
        tooltip: {
          theme: "light",
          y: {
            formatter: (val) => {
              const pct = totalClubMembers ? ((val / totalClubMembers) * 100).toFixed(1) : "0.0";
              return `${val} members (${pct}% of ${totalClubMembers})`;
            },
          },
        },
      },
      series: [
        {
          name: "Members",
          data: sortedClubsByMembers.map((c) => c.members),
        },
      ],
    };
  }, [sortedClubsByMembers, totalClubMembers]);

  // Re-apply percentage highlight when loading finishes or chart data updates
  useEffect(() => {
    if (!loading) {
      highlightBarPercentages(clubBarChartWrapRef.current);
    }
  }, [loading, clubMembersBarChart]);

  // ---------- Chart settings (ApexCharts) ----------

  // Members joined vs left: two smooth lines
  const memberMovementChart = useMemo(
    () => ({
      options: {
        ...baseChart,
        chart: { ...baseChart.chart, type: "area" },
        colors: ["#031428", "#ef4444"],
        stroke: { curve: "smooth", width: [3, 2] },
        fill: { type: "gradient", colors: ["#f0c05a", "#fca5a5"], gradient: { shadeIntensity: 1, opacityFrom: 0.45, opacityTo: 0.02, stops: [0, 100] } },
        markers: { size: 0, hover: { size: 5 } },
        legend: { position: "top", horizontalAlign: "right", fontSize: "12px", markers: { size: 6, shape: "circle" } },
        xaxis: { ...baseChart.xaxis, categories: months },
      },
      series: [
        { name: "Joined", data: monthly.map((m) => m.newMembers) },
        { name: "Left", data: monthly.map((m) => m.membersLeft) },
      ],
    }),
    [monthly, months]
  );

  // Events chart: planned (light) vs completed (navy) bars
  const eventsChart = useMemo(
    () => ({
      options: {
        ...baseChart,
        chart: { ...baseChart.chart, type: "bar" },
        colors: ["#b3c2d4", "#031428"],
        plotOptions: { bar: { columnWidth: "55%", borderRadius: 5, borderRadiusApplication: "end" } },
        legend: { position: "top", horizontalAlign: "right", fontSize: "12px", markers: { size: 6, shape: "circle" } },
        xaxis: { ...baseChart.xaxis, categories: months },
      },
      series: [
        { name: "Planned", data: monthly.map((m) => m.eventsPlanned) },
        { name: "Completed", data: monthly.map((m) => m.eventsCompleted) },
      ],
    }),
    [monthly, months]
  );

  // Attendance chart: registered vs attended for the last 6 completed events
  const attendanceChart = useMemo(() => {
    const recent = events
      .filter((e) => e.status === "completed")
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-6);

    return {
      options: {
        ...baseChart,
        chart: { ...baseChart.chart, type: "bar" },
        colors: ["#b3c2d4", "#031428"],
        plotOptions: { bar: { columnWidth: "55%", borderRadius: 5, borderRadiusApplication: "end" } },
        legend: { position: "top", horizontalAlign: "right", fontSize: "12px", markers: { size: 6, shape: "circle" } },
        xaxis: { ...baseChart.xaxis, categories: recent.map((e) => e.title) },
        tooltip: {
          theme: "light",
          y: { formatter: (val) => `${val} students` },
        },
      },
      series: [
        { name: "Registered", data: recent.map((e) => e.registered) },
        { name: "Attended", data: recent.map((e) => e.attended) },
      ],
    };
  }, []);

  // ---------- Attendance rate of each club (from its completed events) ----------
  const clubAttendance = useMemo(() => {
    const totals = {};
    events
      .filter((e) => e.status === "completed")
      .forEach((e) => {
        totals[e.club] = totals[e.club] || { registered: 0, attended: 0 };
        totals[e.club].registered += e.registered;
        totals[e.club].attended += e.attended;
      });

    const rates = {};
    Object.entries(totals).forEach(([club, t]) => {
      rates[club] = t.registered ? Math.round((t.attended / t.registered) * 100) : 0;
    });
    return rates;
  }, []);

  // ---------- Club activity gauge: clubs that held an event recently ----------
  const recentlyActiveCount = clubs.filter((c) => c.status === "active" && c.lastEventDaysAgo < INACTIVE_DAYS).length;
  const activityPct = Math.round((recentlyActiveCount / clubs.length) * 100);

  const activityGauge = {
    options: {
      chart: { type: "radialBar", fontFamily: "inherit" },
      colors: ["#f0c05a"],
      plotOptions: {
        radialBar: {
          hollow: { size: "62%" },
          track: { background: "#e2e8f0" },
          dataLabels: {
            name: { show: true, fontSize: "12px", color: "#64748b", offsetY: 22 },
            value: { fontSize: "34px", fontWeight: 800, color: "#031428", offsetY: -14, formatter: (v) => `${Math.round(v)}%` },
          },
        },
      },
      stroke: { lineCap: "round" },
      labels: ["Clubs active"],
    },
    series: [activityPct],
  };

  // ---------- "Needs attention" list ----------
  // Each club can have more than one problem
  const attentionItems = useMemo(
    () =>
      clubs
        .map((club) => {
          const issues = [];
          if (club.status === "disabled") issues.push("disabled");
          if (club.status === "active" && club.lastEventDaysAgo >= INACTIVE_DAYS) issues.push("inactive");
          if (clubAttendance[club.name] !== undefined && clubAttendance[club.name] < LOW_ATTENDANCE) issues.push("lowAttendance");
          if (club.status === "active" && club.members < LOW_MEMBERS) issues.push("lowMembers");
          return { club, issues };
        })
        .filter((item) => item.issues.length > 0),
    [clubAttendance]
  );

  // Number shown on each tab
  const attentionCounts = Object.fromEntries(
    attentionTabs.map((tab) => [
      tab.key,
      tab.key === "all" ? attentionItems.length : attentionItems.filter((i) => i.issues.includes(tab.key)).length,
    ])
  );

  const visibleAttention =
    attentionFilter === "all" ? attentionItems : attentionItems.filter((i) => i.issues.includes(attentionFilter));

  // ---------- Recent activity (filtered by type) ----------
  const visibleActivities = useMemo(
    () => activities.filter((a) => activityType === "all" || a.type === activityType),
    [activityType]
  );

  // ---------- Button actions ----------

  // Refresh button: show the skeletons again (later: fetch the data again here)
  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setLastUpdated(new Date());
      toast.success("Dashboard updated");
    }, 700);
  };

  // Download the clubs table as a CSV file (opens in Excel)
  const handleExport = () => {
    const header = ["Club", "Members", "Status", "Club admin", "Events held", "Days since last event"];
    const rows = clubs.map((c) => [
      c.name,
      c.members,
      c.status,
      c.admin,
      c.eventsHeld,
      c.lastEventDaysAgo,
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");

    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "clublink-clubs-report.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  // ---------- Text and values used in the layout ----------
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // Cards shown at the top (built from the numbers above).
  // onClick makes a card clickable.
  const statCards = [
    { label: "Total Members", value: stats.totalMembers, sub: `+${stats.joinedMembers} joined · ${stats.leftMembers} left (${range}M)`, icon: Users, iconBg: "bg-[#1e324a]", iconColor: "text-[#6882a0]", spark: { data: monthly.map((m) => m.newMembers), color: "#f0c05a" }, onClick: () => navigate(ROUTES.clubs) },
    { label: "Total Clubs", value: stats.totalClubs, sub: "Registered in the system", icon: Box, iconBg: "bg-[#1e324a]", iconColor: "text-[#f0c05a]", onClick: () => navigate(ROUTES.clubs) },
    { label: "Active Events", value: stats.activeEvents, sub: stats.nextEvent ? `Next: ${stats.nextEvent}` : "No upcoming events", icon: CalendarDays, iconBg: "bg-[#1e324a]", iconColor: "text-[#57C0F8]", spark: { data: monthly.map((m) => m.eventsPlanned), color: "#57C0F8" }, onClick: () => navigate(ROUTES.events) },
    { label: "Completed Events", value: stats.completedEvents, sub: `In last ${range} months`, icon: Bookmark, iconBg: "bg-[#0e3b3e]", iconColor: "text-[#2dd4bf]", spark: { data: monthly.map((m) => m.eventsCompleted), color: "#2dd4bf" }, onClick: () => navigate(ROUTES.events) },
    { label: "Avg. Attendance", value: stats.attendanceRate, suffix: "%", sub: `From ${plural(stats.completedCount, "completed event")}`, icon: TrendingUp, iconBg: "bg-[#0e3b3e]", iconColor: "text-[#2dd4bf]" },
    { label: "Pending Requests", value: pendingRequests, sub: "Club admin requests waiting", icon: UserCheck, iconBg: "bg-[#3b2d0e]", iconColor: "text-[#f0c05a]", onClick: () => navigate(ROUTES.clubAdminRequests) },
  ];

  // Small "interesting fact" cards under the statistic cards
  const highlightCards = [
    {
      icon: Rocket,
      label: "Fastest growing club",
      value: highlights.fastestClub?.name,
      detail: `+${highlights.fastestClub?.joined90d} members in 3 months`,
    },
    {
      icon: Trophy,
      label: "Best attended event",
      value: highlights.bestEvent?.title,
      detail: `${highlights.bestEvent?.rate}% attended · ${highlights.bestEvent?.club}`,
    },
    {
      icon: CalendarCheck,
      label: "Busiest month",
      value: highlights.busiestMonth?.month,
      detail: `${highlights.busiestMonth?.eventsCompleted} events completed`,
    },
  ];

  // Badges shown on each "Needs attention" row (one per problem)
  const renderIssueBadges = (club, issues) => (
    <>
      {issues.includes("disabled") && <Badge tone="slate">Disabled</Badge>}
      {issues.includes("inactive") && <Badge tone="amber">No event for {club.lastEventDaysAgo} days</Badge>}
      {issues.includes("lowAttendance") && <Badge tone="red">{clubAttendance[club.name]}% attendance</Badge>}
      {issues.includes("lowMembers") && <Badge tone="blue">Only {club.members} members</Badge>}
    </>
  );

  return (
    // MotionConfig: users who turned on "reduce motion" in their system get no animations
    <MotionConfig reducedMotion="user">
      {/* On medium+ screens the page is locked to the viewport so only the content area scrolls */}
      <div className="flex min-h-screen flex-col bg-[#EAEEF4] font-sans md:h-screen md:overflow-hidden">
        <TopNavbar />

        {/* Toast messages: top center, just below the navbar.
            Remove this if <Toaster /> is already in your App file. */}
        <Toaster position="top-center" containerStyle={{ top: 90 }} />

        <div className="flex flex-1 flex-col overflow-hidden md:min-h-0 md:flex-row">
          {/* Left menu (shared component). Stays fixed while the content area scrolls */}
          <SideNavbar />

          {/* Main scrollable workspace */}
          <main className="min-w-0 flex-1 overflow-y-auto p-4 md:min-h-0 md:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
              {/* ---------- Welcome banner (greeting only, the numbers are in the cards below) ---------- */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg md:p-8"
                style={{ backgroundImage: "linear-gradient(135deg, #031428 0%, #0a2342 55%, #16385f 100%)" }}
              >
                {/* Soft glowing circles for decoration */}
                <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#f0c05a]/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#1798D9]/20 blur-3xl" />

                <div className="relative">
                  <p className="text-sm font-medium text-[#f0c05a]">{today}</p>
                  <h1 className="mt-1 text-2xl font-bold md:text-3xl">
                    {getGreeting()}, {ADMIN_NAME} 👋
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm text-slate-300">
                    Here is a quick look at how every club in the university is doing.
                  </p>
                </div>
              </motion.div>

              {/* ---------- Period bar (stays at the top while you scroll) ---------- */}
              <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/85 p-2 shadow-sm backdrop-blur">
                <span className="px-2 text-sm font-medium text-slate-500">Period</span>
                <SegmentedControl name="range" value={range} onChange={setRange} options={rangeOptions} />

                <div className="ml-auto flex items-center gap-2">
                  <span className="hidden text-xs text-slate-400 lg:inline">
                    Updated {lastUpdated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </span>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    title="Refresh data"
                    aria-label="Refresh data"
                    className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:text-[#031428]"
                  >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                  </button>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="flex items-center gap-2 rounded-xl bg-[#031428] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e324a]"
                  >
                    <Download size={16} /> <span className="hidden sm:inline">Export report</span>
                  </button>
                </div>
              </div>

              {/* ---------- Statistic cards ---------- */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {statCards.map((card, i) => (
                  <StatCard key={card.label} {...card} index={i} loading={loading} />
                ))}
              </div>

              {/* ---------- Highlights ---------- */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {highlightCards.map((card, i) => (
                  <HighlightCard key={card.label} {...card} index={i} loading={loading} />
                ))}
              </div>

              {/* ---------- Club-wise member count (full width) ---------- */}
              <Card
                title="Club-wise member count"
                subtitle="Total members and share (%) per club"
                loading={loading}
              >
                <div ref={clubBarChartWrapRef}>
                  <Chart
                    type="bar"
                    height={380}
                    options={clubMembersBarChart.options}
                    series={clubMembersBarChart.series}
                  />
                </div>
              </Card>

              {/* ---------- Member movement + events per month ---------- */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card
                  title="Member movement"
                  subtitle={`Joined vs left, last ${range} months`}
                  loading={loading}
                  action={<TrendChip value={growthPct} label={`joined vs previous ${range} mo`} />}
                >
                  <Chart type="area" height={250} options={memberMovementChart.options} series={memberMovementChart.series} />
                </Card>

                <Card title="Events per month" subtitle="Planned vs completed" loading={loading}>
                  <Chart type="bar" height={250} options={eventsChart.options} series={eventsChart.series} />
                </Card>
              </div>

              {/* ---------- Event attendance + club activity gauge ---------- */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <Card
                  className="xl:col-span-2"
                  title="Event attendance"
                  subtitle="Registered vs attended, last 6 completed events"
                  loading={loading}
                >
                  <Chart type="bar" height={280} options={attendanceChart.options} series={attendanceChart.series} />
                </Card>

                <Card title="Club activity" subtitle={`Clubs with an event in the last ${INACTIVE_DAYS} days`} loading={loading}>
                  <Chart type="radialBar" height={250} options={activityGauge.options} series={activityGauge.series} />
                  <p className="text-center text-sm text-slate-500">
                    <b className="text-[#031428]">{recentlyActiveCount}</b> of {clubs.length} clubs are active
                  </p>
                </Card>
              </div>

              {/* ---------- Needs attention + most active clubs ---------- */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Card id="needs-attention" title="Needs attention" subtitle="Clubs that may need your help" loading={loading}>
                  {/* Filter tabs with counts */}
                  <div className="mb-4 flex flex-wrap gap-2">
                    {attentionTabs.map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setAttentionFilter(tab.key)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${attentionFilter === tab.key ? "bg-[#031428] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                      >
                        {tab.label} ({attentionCounts[tab.key]})
                      </button>
                    ))}
                  </div>

                  {visibleAttention.length === 0 ? (
                    <EmptyState icon={PartyPopper} text="Everything looks good here." />
                  ) : (
                    <ul className="space-y-2.5">
                      {visibleAttention.map(({ club, issues }) => (
                        <li
                          key={club.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border-l-4 bg-slate-50 p-3 ${issueBorder[issues[0]]}`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#031428]">{club.name}</p>
                            <div className="mt-1 flex flex-wrap gap-1.5">{renderIssueBadges(club, issues)}</div>
                          </div>
                          {/* Opens the club on the Club Explore page */}
                          <button
                            type="button"
                            onClick={() => navigate(`${ROUTES.clubDetails}/${club.id}`)}
                            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#031428] transition hover:border-[#031428]"
                          >
                            View club
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Most active clubs" subtitle="Ranked by events held" loading={loading}>
                  <ol className="space-y-4">
                    {activeClubs.map((club, i) => (
                      <li key={club.id}>
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#031428] text-xs font-bold text-[#f0c05a]">
                              {i + 1}
                            </span>
                            <span className="truncate font-semibold text-[#031428]">{club.name}</span>
                          </span>
                          <span className="shrink-0 text-xs text-slate-500">
                            <b className="text-[#031428]">{club.eventsHeld}</b> events held
                          </span>
                        </div>
                        {/* Bar width = events held compared with the most active club */}
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <motion.div
                            className="h-full rounded-full bg-[#f0c05a]"
                            initial={{ width: 0 }}
                            animate={{ width: `${(club.eventsHeld / maxEvents) * 100}%` }}
                            transition={{ duration: 0.8, delay: i * 0.08 }}
                          />
                        </div>
                      </li>
                    ))}
                  </ol>
                </Card>
              </div>

              {/* ---------- Recent activity (full width) ---------- */}
              <Card
                title="Recent activity"
                subtitle="Latest changes in the system"
                loading={loading}
                action={<FilterSelect icon={Filter} label="Activity type" value={activityType} onChange={setActivityType} options={activityOptions} />}
              >
                {visibleActivities.length === 0 ? (
                  <EmptyState icon={Inbox} text="No activity for this filter." action={{ label: "Show all activity", onClick: () => setActivityType("all") }} />
                ) : (
                  <ul className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-2">
                    {visibleActivities.map((item) => {
                      const Icon = activityIcons[item.type] || Activity;
                      return (
                        <li key={item.id} className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f0c05a]/25 text-[#031428]">
                            <Icon size={18} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm text-[#031428]">{item.text}</p>
                            <p className="mt-0.5 text-xs text-slate-400">{timeAgo(item.hoursAgo)}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
};

export default UniversityAdminDashboard;