import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from "react-hot-toast";
import { 
  ArrowLeft, 
  Download, 
  Search, 
  AlertCircle, 
  PieChart as PieIcon, 
  Users, 
  Sparkles, 
  Table as TableIcon,
  Ticket,
  Copy,
  Calendar,
  X,
  Filter,
  Eye,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Executive Color Palette for Charts
const CHART_COLORS = [
  '#031428', // Deep Navy
  '#2563EB', // Royal Blue
  '#10B981', // Emerald Green
  '#F59E0B', // Amber Gold
  '#8B5CF6', // Vivid Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F43F5E', // Rose
];

const EventParticipants = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();

  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYearFilter, setSelectedYearFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTicketParticipant, setSelectedTicketParticipant] = useState(null);

  // Selected question for the analytics pie chart
  const [selectedField, setSelectedField] = useState('Academic Year');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const eventRes = await axios.get(`http://localhost:4000/api/events/${id}`, {
          withCredentials: true,
        });
        setEvent(eventRes.data.data);

        const partRes = await axios.get(`http://localhost:4000/api/eventRegisters/event/${id}`, {
          headers: { Authorization: `Bearer ${auth?.accessToken}` },
          withCredentials: true,
        });
        setParticipants(partRes.data.data || []);

        // Default selected field to the first custom question if available
        if (eventRes.data.data?.custom_fields?.length > 0) {
          setSelectedField(eventRes.data.data.custom_fields[0].label);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load participants");
      } finally {
        setLoading(false);
      }
    };

    if (auth?.accessToken) {
      fetchData();
    }
  }, [id, auth]);

  // Extract all available questions for analytics (Standard + Custom Admin Questions + Discovered Addons)
  const availableQuestions = ['Academic Year'];
  if (event?.custom_fields) {
    event.custom_fields.forEach((f) => {
      if (f.label && !availableQuestions.includes(f.label)) {
        availableQuestions.push(f.label);
      }
    });
  }

  // Auto-discover any addon keys already answered by participants
  const standardProfileKeys = ['fullName', 'email', 'address', 'academicYear'];
  participants.forEach((p) => {
    if (p.addons && typeof p.addons === 'object') {
      Object.keys(p.addons).forEach((key) => {
        if (!standardProfileKeys.includes(key) && !availableQuestions.includes(key)) {
          availableQuestions.push(key);
        }
      });
    }
  });

  // Calculate Chart Data for the currently selected question
  const getChartData = () => {
    const counts = {};
    let totalCount = 0;

    participants.forEach((p) => {
      let answer = null;
      if (selectedField === 'Academic Year') {
        answer = p.addons?.academicYear || p.user_id?.academicYear;
      } else {
        // Look up by exact key or case-insensitive match
        if (p.addons) {
          answer = p.addons[selectedField];
          if (!answer) {
            const matchedKey = Object.keys(p.addons).find(
              (k) => k.toLowerCase() === selectedField.toLowerCase()
            );
            if (matchedKey) answer = p.addons[matchedKey];
          }
        }
      }

      if (answer && String(answer).trim() !== '') {
        const key = String(answer).trim();
        counts[key] = (counts[key] || 0) + 1;
        totalCount++;
      }
    });

    return {
      data: Object.entries(counts).map(([name, value]) => ({
        name,
        value,
        percentage: totalCount > 0 ? ((value / totalCount) * 100).toFixed(1) : 0,
      })),
      total: totalCount,
    };
  };

  const { data: chartData, total: analyzedTotal } = getChartData();

  // Filter participants by search query and academic year
  const filteredParticipants = participants.filter((p) => {
    const fullName = `${p.user_id?.firstName || ''} ${p.user_id?.lastName || ''}`.toLowerCase();
    const email = (p.user_id?.email || '').toLowerCase();
    const regId = (p.eventReg_id || '').toLowerCase();
    const q = searchQuery.toLowerCase().trim();

    const matchesSearch = !q || fullName.includes(q) || email.includes(q) || regId.includes(q);

    const attendeeYear = p.addons?.academicYear || p.user_id?.academicYear || '';
    const matchesYear = selectedYearFilter === 'All' || attendeeYear.toLowerCase() === selectedYearFilter.toLowerCase();

    return matchesSearch && matchesYear;
  });

  // Export CSV
  const handleExportCSV = () => {
    if (participants.length === 0) return toast.error("No participants to export!");

    const headers = ["Reg ID", "First Name", "Last Name", "Email", "Academic Year", "Addons", "Registered At"];
    const rows = participants.map((p) => [
      p.eventReg_id,
      p.user_id?.firstName || '',
      p.user_id?.lastName || '',
      p.user_id?.email || '',
      p.user_id?.academicYear || '',
      JSON.stringify(p.addons || {}).replace(/"/g, '""'),
      new Date(p.createdAt).toLocaleString(),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Participants-${event?.title || 'Event'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Attendee list exported to CSV!");
  };

  // Copy text helper with styled toast
  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`, {
      style: {
        background: '#031428',
        color: '#fff',
        fontSize: '12px',
        fontWeight: 'bold',
        borderRadius: '10px'
      }
    });
  };

  // Helper for Initials
  const getInitials = (firstName, lastName) => {
    const f = firstName ? firstName.charAt(0).toUpperCase() : '';
    const l = lastName ? lastName.charAt(0).toUpperCase() : '';
    return f + l || 'U';
  };

  // Dynamic Avatar Gradient based on name
  const getAvatarGradient = (name = '') => {
    const gradients = [
      'from-blue-600 to-indigo-900',
      'from-[#031428] to-blue-800',
      'from-emerald-600 to-teal-900',
      'from-amber-500 to-orange-800',
      'from-purple-600 to-indigo-950',
      'from-cyan-600 to-blue-800',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
  };

  // Helper for Year Badge Styles with pulsing dot
  const getYearBadge = (year) => {
    const y = String(year || '').toLowerCase();
    if (y.includes('1st')) return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' };
    if (y.includes('2nd')) return { bg: 'bg-sky-50 text-sky-700 border-sky-200/80', dot: 'bg-sky-500' };
    if (y.includes('3rd')) return { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', dot: 'bg-indigo-500' };
    if (y.includes('4th')) return { bg: 'bg-amber-50 text-amber-700 border-amber-200/80', dot: 'bg-amber-500' };
    return { bg: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' };
  };

  // Helper to format long Pass IDs gracefully
  const formatPassId = (id) => {
    if (!id) return 'N/A';
    if (id.length > 16) {
      return `${id.slice(0, 8)}...${id.slice(-4)}`;
    }
    return id;
  };

  // Helper for Addon display formatting and icons
  const formatAddonChip = (key, value) => {
    const k = key.toLowerCase();
    let icon = '✨';
    let label = key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim();
    label = label.charAt(0).toUpperCase() + label.slice(1);

    if (k.includes('tshirt') || k.includes('t_shirt') || k.includes('size')) icon = '👕';
    if (k.includes('diet') || k.includes('food') || k.includes('meal')) icon = '🥗';

    return { icon, label, val: String(value) };
  };

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-[#031428] text-white p-3 rounded-xl shadow-xl border border-blue-900 text-xs space-y-1">
          <p className="font-bold flex items-center gap-1.5 text-amber-400">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            {data.name}
          </p>
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Attendees:</span>
            <span className="font-extrabold text-white">{data.value}</span>
          </div>
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Share:</span>
            <span className="font-extrabold text-white">{data.percentage}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex bg-[#f8fafc] min-h-screen">
      <SideNavbar />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar />

        <main className="flex-1 p-6 lg:p-10">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {/* Top Navigation Back Button */}
            <button
              onClick={() => navigate(`/events/${id}`)}
              className="inline-flex items-center gap-2 text-blue-950 font-bold hover:text-blue-700 transition-colors text-xs uppercase tracking-wider bg-white px-4 py-2 rounded-xl border border-gray-200 shadow-2xs hover:shadow-xs"
            >
              <ArrowLeft size={14} /> Back to Event Details
            </button>

            {/* Header Banner */}
            <div className="bg-white rounded-3xl border border-blue-100 p-6 md:p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                    Organizer Portal
                  </span>
                  <span className="text-xs text-gray-400 font-medium">• Private Roster</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-[#031428] mt-2">
                  {event?.title || "Event Attendee Management"}
                </h1>
                <p className="text-xs text-gray-500 mt-1">
                  Registered: <strong className="text-blue-950 font-bold">{participants.length}</strong> / {event?.capacity || '∞'} Total Capacity
                </p>
              </div>

              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-2 bg-[#031428] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-all shadow-sm active:scale-95"
              >
                <Download size={15} /> Export Attendee CSV
              </button>
            </div>

            {loading && (
              <div className="text-center py-20 text-gray-400 font-medium flex flex-col items-center gap-3">
                <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Loading attendee roster and analytics...</span>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl flex items-center gap-3">
                <AlertCircle size={20} />
                <span className="text-sm font-semibold">{error}</span>
              </div>
            )}

            {!loading && !error && (
              <>
                {/* ========================================================
                    VISUAL DIAGRAM (PIE CHART ANALYTICS FOR CUSTOM QUESTIONS)
                ======================================================== */}
                <div className="bg-white rounded-3xl border border-blue-100 p-6 md:p-8 shadow-sm space-y-6">
                  
                  {/* Analytics Section Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center border border-blue-200 shadow-sm">
                        <PieIcon size={18} />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-[#031428]">Registration Preference Breakdown</h2>
                        <p className="text-xs text-gray-500">Live visual distribution of attendee choices</p>
                      </div>
                    </div>

                    {/* Question Switcher Pills */}
                    <div className="flex flex-wrap gap-1.5 bg-gray-50 p-1.5 rounded-xl border border-gray-200">
                      {availableQuestions.map((question) => (
                        <button
                          key={question}
                          onClick={() => setSelectedField(question)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            selectedField === question
                              ? 'bg-[#031428] text-white shadow-sm'
                              : 'text-gray-600 hover:text-blue-900 hover:bg-white'
                          }`}
                        >
                          {question}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chart & Breakout Grid */}
                  {chartData.length === 0 ? (
                    <div className="py-12 text-center text-gray-400 text-xs">
                      No responses recorded yet for <strong>"{selectedField}"</strong>.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                      
                      {/* Left: Recharts Donut Pie Chart */}
                      <div className="lg:col-span-6 flex flex-col items-center justify-center h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={65}
                              outerRadius={105}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {chartData.map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={CHART_COLORS[index % CHART_COLORS.length]} 
                                />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                            <Legend 
                              verticalAlign="bottom" 
                              height={36} 
                              iconType="circle"
                              wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Right: Stat Breakdown Chips */}
                      <div className="lg:col-span-6 space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                            Option / Answer
                          </span>
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                            Attendees (% Share)
                          </span>
                        </div>

                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {chartData.map((item, idx) => {
                            const color = CHART_COLORS[idx % CHART_COLORS.length];
                            return (
                              <div
                                key={item.name}
                                className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/80 border border-gray-100 hover:border-gray-200 transition-colors"
                              >
                                <div className="flex items-center gap-2.5">
                                  <span 
                                    className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                                    style={{ backgroundColor: color }}
                                  />
                                  <span className="text-xs font-bold text-gray-800">
                                    {item.name}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-extrabold text-[#031428]">
                                    {item.value}
                                  </span>
                                  <span className="text-[11px] font-semibold text-gray-500 bg-white border px-2 py-0.5 rounded-full shadow-2xs">
                                    {item.percentage}%
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                    </div>
                  )}

                </div>

                {/* ========================================================
                    ICONIC ATTENDEE MASTER ROSTER TABLE
                ======================================================== */}
                <div className="space-y-4">
                  
                  {/* Table Command & Filter Bar */}
                  <div className="bg-white p-5 rounded-3xl border border-blue-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    
                    {/* Left: Section Title & Live Status */}
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#031428] to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-900/15">
                        <Users size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-bold text-[#031428]">Attendee Master Registry</h2>
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Live Roster
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 font-medium">
                          Showing <strong className="text-blue-950">{filteredParticipants.length}</strong> of {participants.length} registered attendees
                        </p>
                      </div>
                    </div>

                    {/* Right: Year Filters & Search Box */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      
                      {/* Year Filter Quick Pills */}
                      <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200">
                        {['All', '1st Year', '2nd Year', '3rd Year', '4th Year'].map((year) => (
                          <button
                            key={year}
                            onClick={() => setSelectedYearFilter(year)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                              selectedYearFilter === year
                                ? 'bg-white text-blue-950 shadow-sm border border-gray-200/60'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            {year}
                          </button>
                        ))}
                      </div>

                      {/* Search Bar */}
                      <div className="relative w-full sm:w-64">
                        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search name, email, or #ID..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-8 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-all font-medium"
                        />
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>

                    </div>
                  </div>

                  {/* Main Table Card */}
                  <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm overflow-hidden">
                    {filteredParticipants.length === 0 ? (
                      <div className="text-center py-20 px-4">
                        <div className="w-14 h-14 rounded-3xl bg-blue-50 border border-blue-100 text-blue-900 flex items-center justify-center mx-auto mb-3">
                          <Users size={26} />
                        </div>
                        <h3 className="text-base font-bold text-gray-800">No Attendees Found</h3>
                        <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                          {searchQuery || selectedYearFilter !== 'All'
                            ? "No registered students matched your current search criteria or academic year filter."
                            : "No students have registered for this event yet."}
                        </p>
                        {(searchQuery || selectedYearFilter !== 'All') && (
                          <button
                            onClick={() => {
                              setSearchQuery('');
                              setSelectedYearFilter('All');
                            }}
                            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
                          >
                            Reset filters
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          {/* High-End Dark Header */}
                          <thead className="bg-[#031428] text-white text-[11px] uppercase tracking-wider font-semibold select-none">
                            <tr>
                              <th className="py-4 px-4 w-12 text-center text-gray-400">#</th>
                              <th className="py-4 px-5">Attendee Profile</th>
                              <th className="py-4 px-5">Pass ID</th>
                              <th className="py-4 px-5">Academic Year</th>
                              <th className="py-4 px-5">Preferences & Addons</th>
                              <th className="py-4 px-5">Registered Date</th>
                              <th className="py-4 px-5 text-center">Entrance Pass</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-gray-100">
                            {filteredParticipants.map((p, index) => {
                              const attendeeYear = p.user_id?.academicYear || p.addons?.academicYear || 'N/A';
                              const fullName = `${p.user_id?.firstName || ''} ${p.user_id?.lastName || ''}`.trim() || 'Anonymous Student';
                              const email = p.user_id?.email || 'No email provided';
                              const initials = getInitials(p.user_id?.firstName, p.user_id?.lastName);
                              const yearStyle = getYearBadge(attendeeYear);

                              return (
                                <tr 
                                  key={p._id} 
                                  className="hover:bg-blue-50/50 transition-colors group relative"
                                >
                                  {/* # Numbering */}
                                  <td className="py-4 px-4 text-center text-gray-400 font-mono font-medium">
                                    {String(index + 1).padStart(2, '0')}
                                  </td>

                                  {/* Attendee Profile Cell (Avatar + Name + Copyable Email) */}
                                  <td className="py-4 px-5">
                                    <div className="flex items-center gap-3">
                                      {/* Gradient Avatar */}
                                      <div className={`w-10 h-10 rounded-2xl bg-gradient-to-tr ${getAvatarGradient(fullName)} text-white flex items-center justify-center font-extrabold text-xs shadow-sm ring-2 ring-white shrink-0`}>
                                        {initials}
                                      </div>

                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <p className="font-extrabold text-gray-900 text-sm truncate group-hover:text-blue-900 transition-colors">
                                            {fullName}
                                          </p>
                                          <CheckCircle2 size={13} className="text-blue-600 shrink-0" />
                                        </div>

                                        <div className="flex items-center gap-1.5 text-gray-500 text-[11px] mt-0.5">
                                          <span className="truncate">{email}</span>
                                          {p.user_id?.email && (
                                            <button
                                              onClick={() => copyToClipboard(email, "Email")}
                                              title="Copy Email"
                                              className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-900 p-0.5 rounded transition-all"
                                            >
                                              <Copy size={11} />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Pass ID with Ticket Icon & Copy Tooltip */}
                                  <td className="py-4 px-5">
                                    <button
                                      onClick={() => copyToClipboard(p.eventReg_id, "Pass ID")}
                                      title="Click to copy Pass ID"
                                      className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-blue-950 bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/80 px-2.5 py-1 rounded-xl transition-all shadow-2xs group/id cursor-pointer"
                                    >
                                      <Ticket size={12} className="text-amber-500 shrink-0" />
                                      <span>{formatPassId(p.eventReg_id)}</span>
                                      <Copy size={10} className="text-blue-400 opacity-0 group-hover/id:opacity-100 transition-opacity ml-0.5" />
                                    </button>
                                  </td>

                                  {/* Academic Year Badge */}
                                  <td className="py-4 px-5">
                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-2xs ${yearStyle.bg}`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${yearStyle.dot}`} />
                                      {attendeeYear}
                                    </span>
                                  </td>

                                  {/* Custom Addons / Preferences */}
                                  <td className="py-4 px-5">
                                    {p.addons && Object.keys(p.addons).length > 0 ? (
                                      <div className="flex flex-wrap gap-1.5 max-w-xs">
                                        {Object.entries(p.addons).map(([k, v]) => {
                                          if (standardProfileKeys.includes(k)) return null;
                                          const chip = formatAddonChip(k, v);
                                          return (
                                            <span 
                                              key={k} 
                                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-gray-50 border border-gray-200/90 text-gray-800 shadow-2xs"
                                            >
                                              <span>{chip.icon}</span>
                                              <span className="text-gray-400 font-medium text-[11px]">{chip.label}:</span>
                                              <strong className="text-gray-900 font-bold">{chip.val}</strong>
                                            </span>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <span className="text-gray-300 text-xs font-medium italic">—</span>
                                    )}
                                  </td>

                                  {/* Registered Timestamp */}
                                  <td className="py-4 px-5 text-gray-500 text-xs">
                                    <div className="flex items-center gap-1.5 font-medium text-gray-700">
                                      <Calendar size={13} className="text-gray-400 shrink-0" />
                                      <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    <span className="text-gray-400 text-[10px] pl-5">
                                      {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </td>

                                  {/* View Entrance Pass Action */}
                                  <td className="py-4 px-5 text-center">
                                    {p.ticket_path ? (
                                      <button
                                        onClick={() => setSelectedTicketParticipant(p)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#031428] text-white hover:bg-blue-900 transition-all shadow-sm active:scale-95 cursor-pointer"
                                        title="Preview Entrance Pass"
                                      >
                                        <Eye size={12} className="text-amber-400" />
                                        <span>View Pass</span>
                                      </button>
                                    ) : (
                                      <span className="text-gray-400 text-[11px] italic">No Pass</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* ========================================================
                    TICKET PASS PREVIEW MODAL
                ======================================================== */}
                {selectedTicketParticipant && (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                      
                      {/* Modal Header */}
                      <div className="bg-[#031428] p-5 text-white flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center">
                            <Ticket size={18} />
                          </div>
                          <div>
                            <h3 className="font-bold text-sm">Official Entrance Pass</h3>
                            <p className="text-[11px] text-gray-300 font-mono">
                              {selectedTicketParticipant.eventReg_id}
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => setSelectedTicketParticipant(null)}
                          className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      {/* Modal Body: Ticket Image Preview */}
                      <div className="p-6 flex flex-col items-center">
                        {selectedTicketParticipant.ticket_path ? (
                          <img 
                            src={`http://localhost:4000${selectedTicketParticipant.ticket_path}`}
                            alt="Entrance Pass"
                            className="w-full rounded-2xl border border-gray-200 shadow-md"
                          />
                        ) : (
                          <div className="w-full py-12 text-center text-gray-400 text-xs">
                            Pass image not generated yet.
                          </div>
                        )}

                        <div className="mt-4 text-center">
                          <p className="font-bold text-gray-900 text-sm">
                            {selectedTicketParticipant.user_id?.firstName} {selectedTicketParticipant.user_id?.lastName}
                          </p>
                          <p className="text-xs text-gray-500">{selectedTicketParticipant.user_id?.email}</p>
                        </div>

                        {selectedTicketParticipant.ticket_path && (
                          <a
                            href={`http://localhost:4000${selectedTicketParticipant.ticket_path}`}
                            download={`Ticket-${selectedTicketParticipant.eventReg_id}.png`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-[#031428] text-white py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-all shadow-sm"
                          >
                            <Download size={14} /> Download Pass Image
                          </a>
                        )}
                      </div>

                    </div>
                  </div>
                )}
              </>
            )}

          </div>
        </main>
      </div>
    </div>
  );
};

export default EventParticipants;