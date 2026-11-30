//   1) dummy data   2) small UI pieces   3) the page
import React, { useEffect, useMemo, useState } from "react";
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
  UserCheck,
  TrendingUp,
  TrendingDown,
  Megaphone,
  Download,
  Clock,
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

// ============================================================
// 1) DUMMY DATA
// ============================================================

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
const clubs = [
  { id: 1, name: "IT Club", members: 125, status: "active", admin: "Kasun Perera", eventsHeld: 12, lastEventDaysAgo: 8 },
  { id: 2, name: "Robotics Society", members: 78, status: "active", admin: "Nimali Silva", eventsHeld: 9, lastEventDaysAgo: 20 },
  { id: 3, name: "Photography Club", members: 69, status: "active", admin: "Oshadi Lakmali", eventsHeld: 6, lastEventDaysAgo: 25 },
  { id: 4, name: "Cricket Club", members: 210, status: "active", admin: "Dilan Fernando", eventsHeld: 15, lastEventDaysAgo: 5 },
  { id: 5, name: "Science Society", members: 64, status: "active", admin: "Isuri Madushani", eventsHeld: 5, lastEventDaysAgo: 72 },
  { id: 6, name: "Chess Club", members: 41, status: "disabled", admin: "Pasan Kumara", eventsHeld: 2, lastEventDaysAgo: 120 },
  { id: 7, name: "Environmental Club", members: 57, status: "active", admin: "Lakshi Dias", eventsHeld: 4, lastEventDaysAgo: 66 },
  { id: 8, name: "Football Club", members: 180, status: "active", admin: "Amal Jayawardena", eventsHeld: 11, lastEventDaysAgo: 15 },
  { id: 9, name: "Business Club", members: 110, status: "active", admin: "Hasini Perera", eventsHeld: 8, lastEventDaysAgo: 14 },
  { id: 10, name: "Volunteer Corps", members: 150, status: "active", admin: "Chamod Rathnayake", eventsHeld: 13, lastEventDaysAgo: 6 },
  { id: 11, name: "Art Club", members: 100, status: "active", admin: "Sanduni Jayasinghe", eventsHeld: 7, lastEventDaysAgo: 30 },
  { id: 12, name: "Drama Club", members: 95, status: "active", admin: "Ruwan Bandara", eventsHeld: 6, lastEventDaysAgo: 45 },
  { id: 13, name: "Music Circle", members: 72, status: "active", admin: "Kavindi Perera", eventsHeld: 4, lastEventDaysAgo: 90 },
  { id: 14, name: "Debate Society", members: 88, status: "active", admin: "Tharindu Wijesinghe", eventsHeld: 10, lastEventDaysAgo: 9 },
  { id: 15, name: "Law Students Union", members: 83, status: "active", admin: "Yasiru Herath", eventsHeld: 7, lastEventDaysAgo: 33 },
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
  { id: 10, title: "Football Friendly", club: "Football Club", date: daysFromNow(-18), time: "4:00 PM - 6:00 PM", status: "completed", registered: 160, attended: 121 },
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
    newMembers: 60 + ((i * 7) % 23) * 2 + i * 3,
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

// ---------- Recent activity ----------
// type: club | member | event | announcement | admin
const activities = [
  { id: 1, type: "admin", text: "Kasun Perera was approved as Club Admin of IT Club", hoursAgo: 2 },
  { id: 2, type: "member", text: "12 new students joined Cricket Club", hoursAgo: 5 },
  { id: 3, type: "event", text: "Hackathon Kickoff was scheduled by IT Club", hoursAgo: 8 },
  { id: 4, type: "announcement", text: "Global announcement sent: Inter-faculty Sports Week", hoursAgo: 20 },
  { id: 5, type: "club", text: "Photography Club updated its profile", hoursAgo: 30 },
  { id: 6, type: "member", text: "A member was removed from Music Circle", hoursAgo: 48 },
  { id: 7, type: "event", text: "Art Exhibition was scheduled by Art Club", hoursAgo: 52 },
  { id: 8, type: "admin", text: "New admin request from Wade Warren (Music Circle)", hoursAgo: 70 },
  { id: 9, type: "club", text: "Chess Club was disabled", hoursAgo: 96 },
  { id: 10, type: "announcement", text: "Debate Society posted a new announcement", hoursAgo: 120 },
];

// ============================================================
// 2) SMALL UI PIECES
// ============================================================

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
      className={`flex w-full flex-col justify-between gap-3 rounded-2xl bg-[#031428] p-5 text-left text-white shadow-sm transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f0c05a] ${
        onClick ? "cursor-pointer" : ""
      }`}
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

// Big button used in the "Quick actions" row
const QuickAction = ({ icon: Icon, label, description, onClick }) => (
  <motion.button
    type="button"
    onClick={onClick}
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.98 }}
    className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-colors hover:border-[#f0c05a] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#031428]/30"
  >
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0c05a] text-[#031428] transition group-hover:scale-105">
      <Icon size={20} />
    </span>
    <span className="min-w-0">
      <span className="block text-sm font-bold text-[#031428]">{label}</span>
      <span className="block truncate text-xs text-slate-500">{description}</span>
    </span>
  </motion.button>
);

// Small coloured label (for example "Disabled")
const badgeTones = {
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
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

// ============================================================
// 3) THE PAGE
// ============================================================

// Name shown in the greeting. Later: take it from your logged-in user (useAuth).
const ADMIN_NAME = "Alice";

// Page links used by the buttons. CHANGE these when you have the real routes.
const ROUTES = {
  clubAdminRequests: "/ClubadminRequest",
  newAnnouncement: "/announcements/new",
  events: "/events",
  clubs: "/clubs",
  clubDetails: "/clubs", // club id is added at the end, e.g. /clubs/3
};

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
  { value: "announcement", label: "Announcements" },
  { value: "admin", label: "Club admins" },
];

// Icon for each activity type in the activity feed
const activityIcons = {
  club: Box,
  member: Users,
  event: CalendarDays,
  announcement: Megaphone,
  admin: UserCheck,
};

// Left border colour for each problem type in "Needs attention"
const issueBorder = { inactive: "border-l-amber-400", disabled: "border-l-slate-300" };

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

// Smooth scroll to a card on the page
const scrollToSection = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

const UniversityAdminDashboard = () => {
  const navigate = useNavigate();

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
  const months = monthly.map((m) => m.month);

  // Number of club admin requests waiting (they are managed on the "Club Admin Request" page)
  const pendingRequests = adminRequestsData.length;

  // Growth compared with the period before (for example last 6 months vs the 6 months before).
  // Only possible when we have enough months of data.
  const growthPct = useMemo(() => {
    if (range * 2 > monthlyData.length) return null;
    const previous = sumBy(monthlyData.slice(-range * 2, -range), "newMembers");
    const current = sumBy(monthly, "newMembers");
    return previous ? Math.round(((current - previous) / previous) * 100) : null;
  }, [range, monthly]);

  // ---------- Statistic cards ----------
  const stats = useMemo(() => {
    const activeClubs = clubs.filter((c) => c.status === "active").length;
    const upcoming = events
      .filter((e) => e.status === "upcoming")
      .sort((a, b) => a.date.localeCompare(b.date));
    const completed = events.filter((e) => e.status === "completed");
    const registered = sumBy(completed, "registered");
    const attended = sumBy(completed, "attended");

    return {
      totalMembers: sumBy(clubs, "members"),
      newMembers: sumBy(monthly, "newMembers"),
      totalClubs: clubs.length,
      activeClubs,
      disabledClubs: clubs.length - activeClubs,
      activeEvents: upcoming.length,
      nextEvent: upcoming[0]?.title,
      completedEvents: sumBy(monthly, "eventsCompleted"),
      attendanceRate: registered ? Math.round((attended / registered) * 100) : 0,
      completedCount: completed.length,
    };
  }, [monthly]);

  // ---------- Top 5 clubs by members ----------
  const topClubs = useMemo(() => [...clubs].sort((a, b) => b.members - a.members).slice(0, 5), []);
  const maxMembers = topClubs[0]?.members || 1;

  // ---------- Chart settings (ApexCharts) ----------

  // Growth chart: smooth navy line with a soft gold fade underneath
  const growthChart = useMemo(
    () => ({
      options: {
        ...baseChart,
        chart: { ...baseChart.chart, type: "area" },
        colors: ["#031428"],
        stroke: { curve: "smooth", width: 3 },
        fill: { type: "gradient", colors: ["#f0c05a"], gradient: { shadeIntensity: 1, opacityFrom: 0.5, opacityTo: 0.02, stops: [0, 100] } },
        markers: { size: 4, colors: ["#fff"], strokeColors: "#031428", strokeWidth: 2, hover: { size: 6 } },
        xaxis: { ...baseChart.xaxis, categories: months },
      },
      series: [{ name: "New members", data: monthly.map((m) => m.newMembers) }],
    }),
    [monthly]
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
    [monthly]
  );

  // ---------- "Needs attention" list ----------
  // Each club can have more than one problem
  const attentionItems = useMemo(
    () =>
      clubs
        .map((club) => {
          const issues = [];
          if (club.status === "disabled") issues.push("disabled");
          if (club.status === "active" && club.lastEventDaysAgo >= 60) issues.push("inactive");
          return { club, issues };
        })
        .filter((item) => item.issues.length > 0),
    []
  );

  const attentionCounts = {
    all: attentionItems.length,
    inactive: attentionItems.filter((i) => i.issues.includes("inactive")).length,
    disabled: attentionItems.filter((i) => i.issues.includes("disabled")).length,
  };

  const visibleAttention =
    attentionFilter === "all" ? attentionItems : attentionItems.filter((i) => i.issues.includes(attentionFilter));

  // ---------- Recent activity (filtered by type) ----------
  const visibleActivities = useMemo(
    () => activities.filter((a) => activityType === "all" || a.type === activityType).slice(0, 6),
    [activityType]
  );

  // ---------- Right sidebar data ----------
  const upcomingEvents = events
    .filter((e) => e.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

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

  // One-sentence summary in the welcome banner
  const summary =
    pendingRequests || attentionItems.length
      ? `You have ${plural(pendingRequests, "club admin request")} to review and ${plural(attentionItems.length, "club")} that need attention.`
      : "Everything is under control today. Nothing needs your attention.";

  // Cards shown at the top (built from the numbers above).
  // onClick makes a card clickable.
  const statCards = [
    { label: "Total Members", value: stats.totalMembers, sub: `+${stats.newMembers} in last ${range} months`, icon: Users, iconBg: "bg-[#1e324a]", iconColor: "text-[#6882a0]", spark: { data: monthly.map((m) => m.newMembers), color: "#f0c05a" }, onClick: () => navigate(ROUTES.clubs) },
    { label: "Total Clubs", value: stats.totalClubs, sub: `${stats.activeClubs} active · ${stats.disabledClubs} disabled`, icon: Box, iconBg: "bg-[#1e324a]", iconColor: "text-[#f0c05a]", onClick: () => navigate(ROUTES.clubs) },
    { label: "Active Events", value: stats.activeEvents, sub: stats.nextEvent ? `Next: ${stats.nextEvent}` : "No upcoming events", icon: CalendarDays, iconBg: "bg-[#1e324a]", iconColor: "text-[#57C0F8]", spark: { data: monthly.map((m) => m.eventsPlanned), color: "#57C0F8" }, onClick: () => navigate(ROUTES.events) },
    { label: "Completed Events", value: stats.completedEvents, sub: `In last ${range} months`, icon: Bookmark, iconBg: "bg-[#0e3b3e]", iconColor: "text-[#2dd4bf]", spark: { data: monthly.map((m) => m.eventsCompleted), color: "#2dd4bf" }, onClick: () => navigate(ROUTES.events) },
    { label: "Pending Requests", value: pendingRequests, sub: "Click to review them", icon: UserCheck, iconBg: "bg-[#3b2d0e]", iconColor: "text-[#f0c05a]", onClick: () => navigate(ROUTES.clubAdminRequests) },
    { label: "Avg. Attendance", value: stats.attendanceRate, suffix: "%", sub: `From ${plural(stats.completedCount, "completed event")}`, icon: TrendingUp, iconBg: "bg-[#0e3b3e]", iconColor: "text-[#2dd4bf]" },
  ];

  // Tabs for the "Needs attention" card
  const attentionTabs = [
    { key: "all", label: "All" },
    { key: "inactive", label: "Inactive" },
    { key: "disabled", label: "Disabled" },
  ];

  return (
    // MotionConfig: users who turned on "reduce motion" in their system get no animations
    <MotionConfig reducedMotion="user">
      {/* On medium+ screens the page is exactly as tall as the window (h-screen), so only the content area scrolls */}
      <div className="flex min-h-screen flex-col bg-[#EAEEF4] font-sans md:h-screen md:overflow-hidden">
        <TopNavbar />

        {/* Toast messages: top center, just below the navbar.
            Remove this if <Toaster /> is already in your App file. */}
        <Toaster position="top-center" containerStyle={{ top: 90 }} />

        <div className="flex flex-1 flex-col overflow-hidden md:min-h-0 md:flex-row">
          {/* Left menu (shared component, not edited). It stays fixed because only the content area scrolls. */}
          <SideNavbar />

          {/* This is the only part that scrolls */}
          <div className="flex flex-1 flex-col overflow-y-auto md:min-h-0 lg:flex-row">
            {/* ================= MAIN CONTENT ================= */}
            <main className="order-1 min-w-0 flex-1 p-4 md:p-6 lg:p-8">
              <div className="mx-auto max-w-6xl space-y-6">
                {/* ---------- Welcome banner ---------- */}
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
                    <p className="mt-2 max-w-xl text-sm text-slate-300">{summary}</p>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(ROUTES.clubAdminRequests)}
                        className="rounded-xl bg-[#f0c05a] px-4 py-2.5 text-sm font-semibold text-[#031428] transition hover:bg-[#f5cf7d] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        Review requests ({pendingRequests})
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToSection("needs-attention")}
                        className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        Clubs needing attention ({attentionItems.length})
                      </button>
                    </div>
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

                {/* ---------- Quick actions ---------- */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <QuickAction icon={Megaphone} label="Announcement" description="Message all users" onClick={() => navigate(ROUTES.newAnnouncement)} />
                  <QuickAction icon={CalendarDays} label="All events" description="Browse every event" onClick={() => navigate(ROUTES.events)} />
                </div>

                {/* ---------- Charts: membership growth + events per month ---------- */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <Card
                    title="Membership growth"
                    subtitle={`New members, last ${range} months`}
                    loading={loading}
                    action={<TrendChip value={growthPct} label={`vs previous ${range} mo`} />}
                  >
                    <Chart type="area" height={250} options={growthChart.options} series={growthChart.series} />
                  </Card>

                  <Card title="Events per month" subtitle="Planned vs completed" loading={loading}>
                    <Chart type="bar" height={250} options={eventsChart.options} series={eventsChart.series} />
                  </Card>
                </div>

                {/* ---------- Needs attention + top clubs + recent activity ---------- */}
                <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2">
                  <Card id="needs-attention" title="Needs attention" subtitle="Clubs that may need your help" loading={loading}>
                    {/* Filter tabs with counts */}
                    <div className="mb-4 flex flex-wrap gap-2">
                      {attentionTabs.map((tab) => (
                        <button
                          key={tab.key}
                          onClick={() => setAttentionFilter(tab.key)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            attentionFilter === tab.key ? "bg-[#031428] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {tab.label} ({attentionCounts[tab.key]})
                        </button>
                      ))}
                    </div>

                    {visibleAttention.length === 0 ? (
                      <EmptyState icon={PartyPopper} text="Everything looks good here." />
                    ) : (
                      <ul className="space-y-2">
                        {visibleAttention.map(({ club, issues }) => (
                          <li key={club.id} className={`flex items-center justify-between gap-3 rounded-xl border-l-4 bg-slate-50 p-3 ${issueBorder[issues[0]]}`}>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#031428]">{club.name}</p>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {issues.includes("inactive") && <Badge tone="amber">No event for {club.lastEventDaysAgo} days</Badge>}
                                {issues.includes("disabled") && <Badge tone="slate">Disabled</Badge>}
                              </div>
                            </div>
                            {/* Open the club page */}
                            <button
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

                  <Card title="Top clubs" subtitle="Ranked by number of members" loading={loading}>
                    <ol className="space-y-4">
                      {topClubs.map((club, i) => (
                        <li key={club.id}>
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#031428] text-xs font-bold text-[#f0c05a]">
                                {i + 1}
                              </span>
                              <span className="truncate font-semibold text-[#031428]">{club.name}</span>
                            </span>
                            <span className="shrink-0 text-xs text-slate-500">
                              <b className="text-[#031428]">{club.members}</b> members · {club.eventsHeld} events
                            </span>
                          </div>
                          {/* Bar width = members compared to the biggest club (grows when it appears) */}
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <motion.div
                              className="h-full rounded-full bg-[#f0c05a]"
                              initial={{ width: 0 }}
                              animate={{ width: `${(club.members / maxMembers) * 100}%` }}
                              transition={{ duration: 0.8, delay: i * 0.08 }}
                            />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </Card>

                  {/* Recent activity takes the full width of the row */}
                  <Card
                    className="2xl:col-span-2"
                    title="Recent activity"
                    subtitle="Latest changes in the system"
                    loading={loading}
                    action={<FilterSelect icon={Filter} label="Activity type" value={activityType} onChange={setActivityType} options={activityOptions} />}
                  >
                    {visibleActivities.length === 0 ? (
                      <EmptyState icon={Inbox} text="No activity for this filter." action={{ label: "Show all activity", onClick: () => setActivityType("all") }} />
                    ) : (
                      <ul className="grid grid-cols-1 gap-x-8 gap-y-4 2xl:grid-cols-2">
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
              </div>
            </main>

            {/* ================= RIGHT SIDEBAR ================= */}
            <aside className="order-2 w-full shrink-0 space-y-6 border-t border-slate-200 p-4 md:p-6 lg:w-[25rem] lg:border-l lg:border-t-0">
              {/* Upcoming events (next 4) */}
              <Card
                title="Upcoming events"
                className="mx-auto max-w-md lg:max-w-none"
                action={<CalendarDays size={20} className="text-slate-400" />}
                loading={loading}
              >
                {upcomingEvents.length === 0 ? (
                  <EmptyState icon={CalendarDays} text="No upcoming events." />
                ) : (
                  <ul className="space-y-4">
                    {upcomingEvents.map((event) => (
                      <li key={event.id} className="flex items-center gap-4">
                        {/* Date badge */}
                        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#031428] text-white">
                          <span className="text-[10px] font-bold uppercase text-[#f0c05a]">
                            {new Date(`${event.date}T00:00:00`).toLocaleString("en-US", { month: "short" })}
                          </span>
                          <span className="text-lg font-bold leading-none">{event.date.slice(8)}</span>
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-[#031428]">{event.title}</h4>
                          <p className="truncate text-xs text-slate-500">{event.club}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                            <Clock size={12} /> {event.time}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  onClick={() => navigate(ROUTES.events)}
                  className="mt-6 w-full rounded-xl bg-[#031428] py-3 text-sm font-semibold text-white transition hover:bg-[#1e324a]"
                >
                  View calendar
                </button>
              </Card>
            </aside>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default UniversityAdminDashboard;
