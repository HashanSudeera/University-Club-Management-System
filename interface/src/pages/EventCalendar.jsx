import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { CalendarDays, Clock, Plus, Sparkles } from 'lucide-react';

// Layout Components
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { Can } from '@casl/react';

export default function EventCalendar() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Fetch events from backend
  useEffect(() => {
    const fetchCalendarEvents = async () => {
      try {
        const res = await axios.get("http://localhost:4000/api/events/", {
          withCredentials: true,
        });

        const formattedEvents = (res.data.data || []).map((evt) => ({
          id: evt._id,
          title: evt.title,
          start: evt.date,
          extendedProps: {
            location: evt.location || "TBA",
            type: evt.type || "register",
            status: evt.status || "Ongoing",
          },
        }));

        setEvents(formattedEvents);
      } catch (err) {
        console.error("Failed to fetch calendar events:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCalendarEvents();
  }, []);

  // Navigate to event details on click
  const handleEventClick = (clickInfo) => {
    navigate(`/events/${clickInfo.event.id}`);
  };

   // Status color mapping matching Events Hub (Ongoing, Postponed, Completed)
  const getStatusStyle = (status = 'Ongoing') => {
    const s = String(status).toLowerCase();
    if (s === 'completed') {
      return {
        pill: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300/90',
        dot: 'bg-slate-400',
        time: 'text-slate-500',
        title: 'text-slate-700 line-through decoration-slate-400/70',
      };
    }
    if (s === 'postponed') {
      return {
        pill: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300/90',
        dot: 'bg-amber-500',
        time: 'text-amber-700',
        title: 'text-amber-950',
      };
    }
    // Default: Ongoing
    return {
      pill: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300/90',
      dot: 'bg-emerald-500 animate-pulse',
      time: 'text-emerald-700',
      title: 'text-emerald-950',
    };
  };

  // Custom Event Card inside the Calendar Cells
  const renderEventContent = (eventInfo) => {
    const status = eventInfo.event.extendedProps?.status || 'Ongoing';
    const styles = getStatusStyle(status);

    return (
      <div
        title={`${eventInfo.event.title} (${status})`}
        className={`flex items-center gap-1.5 px-2 py-1 rounded-md shadow-xs border w-full overflow-hidden group transition-all cursor-pointer ${styles.pill}`}
      >
        {/* Status Indicator Dot */}
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 group-hover:scale-125 transition-transform ${styles.dot}`} />

        {/* Time */}
        {eventInfo.timeText && (
          <span className={`text-[10px] font-bold shrink-0 ${styles.time}`}>
            {eventInfo.timeText}
          </span>
        )}

        {/* Title */}
        <span className={`text-xs font-bold truncate ${styles.title}`}>
          {eventInfo.event.title}
        </span>
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* Main Outer Box */}
            <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6 md:p-8 space-y-6">

              {/* ========================================================
                  EXECUTIVE HEADER WITH STATS & LEGEND
              ======================================================== */}
              <div className="border-b-2 border-blue-900 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#031428] text-amber-300 flex items-center justify-center shadow-sm">
                      <CalendarDays size={20} />
                    </div>
                    <div>
                      <h1 className="text-2xl md:text-3xl font-extrabold text-[#031428] tracking-tight">
                        Events Calendar
                      </h1>
                      <p className="text-xs text-gray-500 font-medium">
                        Schedule of all university activities, hackathons & club sessions
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Badges & Add Event Control */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-full text-xs font-bold text-blue-900 shadow-sm">
                    <Sparkles size={14} className="text-amber-500" />
                    <span>
                      {loading ? 'Loading...' : `${events.length} Scheduled ${events.length === 1 ? 'Event' : 'Events'}`}
                    </span>
                  </div>
                  <Can I="create" a="Event">
                    <Link
                      to="/AddEvent"
                      className="inline-flex items-center gap-1.5 bg-[#031428] hover:bg-blue-900 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors shadow-sm"
                    >
                      <Plus size={14} />
                      Add Event
                    </Link>
                  </Can>
                </div>
              </div>
              {/* ========================================================
                  STATUS COLOR LEGEND (MATCHES EVENTS HUB)
              ======================================================== */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 border border-slate-200/80 rounded-xl px-4 py-2.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Event Status Colors
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Ongoing */}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Ongoing</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 font-mono font-extrabold">
                      {events.filter((e) => e.extendedProps?.status?.toLowerCase() === 'ongoing').length}
                    </span>
                  </span>

                  {/* Postponed */}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/80">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>Postponed</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-mono font-extrabold">
                      {events.filter((e) => e.extendedProps?.status?.toLowerCase() === 'postponed').length}
                    </span>
                  </span>

                  {/* Completed */}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200/80">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    <span>Completed</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-800 font-mono font-extrabold">
                      {events.filter((e) => e.extendedProps?.status?.toLowerCase() === 'completed').length}
                    </span>
                  </span>
                </div>
              </div>              

              {/* ========================================================
                  CALENDAR CONTAINER
              ======================================================== */}
              <div className="calendar-styled-wrapper">
                <FullCalendar
                  plugins={[dayGridPlugin, interactionPlugin]}
                  initialView="dayGridMonth"
                  headerToolbar={{
                    left: 'prev,next today',
                    center: 'title',
                    right: ''
                  }}
                  events={events}
                  eventTimeFormat={{
                    hour: 'numeric',
                    minute: '2-digit',
                    meridiem: 'short',
                  }}
                  displayEventTime={true}
                  eventContent={renderEventContent}
                  eventClick={handleEventClick}
                  height="auto"
                  fixedWeekCount={false}
                />
              </div>

              {/* Bottom Quick Tip */}
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                <span className="flex items-center gap-1.5">
                  <Clock size={13} className="text-blue-500" /> All times displayed in local campus time
                </span>
                <span className="hidden sm:inline">
                  Click any event card to view full details and register
                </span>
              </div>

            </div>

          </div>
        </main>
      </div>

      {/* ========================================================
          POLISHED FULLCALENDAR CUSTOM STYLES
      ======================================================== */}
      <style>{`
        /* Header Title */
        .fc .fc-toolbar-title {
          font-size: 1.25rem !important;
          font-weight: 800 !important;
          color: #031428 !important;
          letter-spacing: -0.02em;
        }

        /* Modern Dark Buttons */
        .fc .fc-button-primary {
          background-color: #031428 !important;
          border-color: #031428 !important;
          color: #ffffff !important;
          border-radius: 0.5rem !important;
          font-weight: 600 !important;
          font-size: 0.8rem !important;
          padding: 0.4rem 0.85rem !important;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
          transition: all 0.2s ease !important;
        }
        .fc .fc-button-primary:hover {
          background-color: #1e3a8a !important;
          border-color: #1e3a8a !important;
        }
        .fc .fc-button-primary:disabled {
          background-color: #94a3b8 !important;
          border-color: #94a3b8 !important;
          opacity: 0.6 !important;
        }

        /* Weekday Header Columns (Mon, Tue...) */
        .fc .fc-col-header-cell {
          background-color: #f8fafc !important;
          padding: 8px 0 !important;
          border-color: #e2e8f0 !important;
        }
        .fc .fc-col-header-cell-cushion {
          color: #031428 !important;
          font-weight: 700 !important;
          font-size: 0.75rem !important;
          text-transform: uppercase !important;
          letter-spacing: 0.05em;
        }

        /* Day Cells */
        .fc-theme-standard td, .fc-theme-standard th {
          border-color: #f1f5f9 !important;
        }
        .fc .fc-daygrid-day-number {
          font-size: 0.8rem !important;
          font-weight: 600 !important;
          color: #64748b !important;
          padding: 6px 8px !important;
        }

        /* Today's Highlight */
        .fc .fc-day-today {
          background-color: #eff6ff !important;
        }
        .fc .fc-day-today .fc-daygrid-day-number {
          color: #1d4ed8 !important;
          font-weight: 800 !important;
        }

        /* Clean Event Container */
        .fc-daygrid-event-harness {
          margin-bottom: 2px !important;
        }
        .fc-h-event {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
    </div>
  );
}