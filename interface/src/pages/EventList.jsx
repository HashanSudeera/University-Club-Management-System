import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  MapPin, 
  Users, 
  ChevronRight, 
  Ticket, 
  Plus, 
  Download, 
  Trash2, 
  Compass 
} from 'lucide-react';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EventList = () => {
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' or 'registrations'
  const [events, setEvents] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const navigate = useNavigate();
  const { auth } = useAuth();

  // Fetch all events & user registrations
    useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      // 1. Fetch public events (never blocked by registrations)
      try {
        const eventRes = await axios.get("http://localhost:4000/api/events/", {
          withCredentials: true,
        });
        setEvents(eventRes.data.data || []);
      } catch (err) {
        setError("Failed to load events data");
      }

      // 2. Fetch user's personal registrations separately
      if (auth?.accessToken) {
        try {
          const regRes = await axios.get("http://localhost:4000/api/eventRegisters/my", {
            headers: { Authorization: `Bearer ${auth.accessToken}` },
            withCredentials: true,
          });
          setMyRegistrations(regRes.data.data || []);
        } catch (err) {
          console.error("Could not fetch personal registrations:", err);
        }
      }

      setLoading(false);
    };

    fetchData();
  }, [auth]);

  // Cancel registration
  const handleCancelRegistration = async (regId) => {
    if (!window.confirm("Are you sure you want to cancel this registration?")) return;

    setCancellingId(regId);
    try {
      await axios.delete(`http://localhost:4000/api/eventRegisters/${regId}`, {
        headers: { Authorization: `Bearer ${auth?.accessToken}` },
        withCredentials: true,
      });

      setMyRegistrations((prev) => prev.filter((item) => item._id !== regId));
      toast.success("Registration cancelled successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel registration.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />
      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* Main Outer Container */}
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-6 md:p-8 shadow-sm space-y-8">

              {/* ========================================================
                  PAGE HEADER WITH GENEROUS DISTANCE & PROFESSIONAL LOOK
              ======================================================== */}
              <div className="border-b-2 border-blue-900 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
                
                {/* Left Side: Title and Subtitle */}
                <div>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-[#031428] tracking-tight">
                    Events Hub
                  </h1>
                  <p className="text-sm text-gray-500 mt-1 font-medium">
                    Discover campus activities, workshops & manage your entrance passes
                  </p>
                </div>

                {/* Right Side: Add Event Button (for Club Admins) */}
                {auth?.role === 'Club Admin' && (
                  <button
                    onClick={() => navigate('/AddEvent')}
                    className="inline-flex items-center gap-2 bg-[#031428] hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow hover:shadow-md shrink-0 self-start md:self-auto"
                  >
                    <Plus size={16} />
                    Add Event
                  </button>
                )}
              </div>

              {/* ========================================================
                  PRETTY & MODERN TAB CONTROLS (WELL-SPACED)
              ======================================================== */}
              <div className="flex items-center gap-3 bg-white p-1.5 rounded-xl border border-blue-100 shadow-sm w-fit">
                
                {/* Tab 1: Explore Events */}
                <button
                  onClick={() => setActiveTab('explore')}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs md:text-sm font-bold transition-all ${
                    activeTab === 'explore'
                      ? 'bg-[#031428] text-white shadow-sm'
                      : 'text-gray-600 hover:text-blue-950 hover:bg-blue-50'
                  }`}
                >
                  <Compass size={16} />
                  Explore Events
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ml-1 ${
                    activeTab === 'explore' ? 'bg-blue-800 text-blue-100' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {events.length}
                  </span>
                </button>

                {/* Tab 2: My Registrations (Passes) */}
                <button
                  onClick={() => setActiveTab('registrations')}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs md:text-sm font-bold transition-all ${
                    activeTab === 'registrations'
                      ? 'bg-[#031428] text-white shadow-sm'
                      : 'text-gray-600 hover:text-blue-950 hover:bg-blue-50'
                  }`}
                >
                  <Ticket size={16} />
                  My Registrations
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ml-1 ${
                    activeTab === 'registrations' ? 'bg-blue-800 text-blue-100' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {myRegistrations.length}
                  </span>
                </button>

              </div>

              {/* Loading & Error States */}
              {loading && <p className="text-center text-gray-500 py-12">Loading events...</p>}
              {error && <p className="text-center text-red-500 py-12">{error}</p>}

              {/* ========================================================
                  TAB 1 CONTENT: EXPLORE EVENTS GRID
              ======================================================== */}
              {!loading && !error && activeTab === 'explore' && (
                <div>
                  {events.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-blue-100 p-12 text-center text-gray-500">
                      No events currently scheduled. Check back soon!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {events.map((event) => (
                        <div
                          key={event._id}
                          onClick={() => navigate(`/events/${event._id}`)}
                          className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col bg-white border border-blue-100 group cursor-pointer hover:-translate-y-0.5"
                        >
                                                    {/* Banner Image */}
                          <div className="h-36 bg-[#031428] flex items-center justify-center overflow-hidden relative">
                            {event.poster_path ? (
                              <img
                                src={`http://localhost:4000${event.poster_path}`}
                                alt={event.title}
                                onError={(e) => { e.target.style.display = 'none'; }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <span className="text-amber-200 text-5xl font-black opacity-20">EVT</span>
                            )}

                            {/* Top Right: Iconic Glassmorphic Badge */}
                            <div className="absolute top-3 right-3 z-10">
                              {event.type === 'register' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-md border border-emerald-400/40 bg-[#031428]/85 text-emerald-300 backdrop-blur-md">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                  <Ticket size={13} className="text-emerald-400 shrink-0" />
                                  Register
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-md border border-blue-400/40 bg-[#031428]/85 text-blue-300 backdrop-blur-md">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                                  Open
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Event Details */}
                          <div className="p-5 flex flex-col gap-2.5 flex-1">
                            <h3 className="text-base font-bold text-[#031428] group-hover:text-blue-700 transition-colors line-clamp-1">
                              {event.title}
                            </h3>

                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Calendar size={14} className="text-blue-600 shrink-0" />
                              <span>{new Date(event.date).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                            </div>

                            {event.location && (
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <MapPin size={14} className="text-blue-600 shrink-0" />
                                <span className="line-clamp-1">{event.location}</span>
                              </div>
                            )}

                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Users size={14} className="text-blue-600 shrink-0" />
                              <span>{event.participants?.length || 0} / {event.capacity} registered</span>
                            </div>

                            <div className="mt-2 pt-2 border-t border-gray-100 flex justify-between items-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                event.status === 'Ongoing' ? 'bg-green-100 text-green-700' :
                                event.status === 'completed' ? 'bg-gray-100 text-gray-600' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>
                                {event.status}
                              </span>
                              <span className="text-xs font-semibold text-blue-900 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                                View <ChevronRight size={14} />
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ========================================================
                  TAB 2 CONTENT: MY REGISTRATIONS (PASSES)
              ======================================================== */}
              {!loading && !error && activeTab === 'registrations' && (
                <div>
                  {myRegistrations.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-blue-100 p-12 text-center shadow-sm">
                      <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600 mb-4">
                        <Ticket size={32} />
                      </div>
                      <h2 className="text-lg font-bold text-gray-800 mb-1">No Active Passes</h2>
                      <p className="text-gray-500 text-xs mb-5">
                        You have not registered for any events yet.
                      </p>
                      <button
                        onClick={() => setActiveTab('explore')}
                        className="bg-[#031428] text-white px-5 py-2 rounded-lg text-xs font-bold hover:bg-blue-900 transition-colors"
                      >
                        Explore Events
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5">
                      {myRegistrations.map((reg) => {
                        const event = reg.event_id;
                        const ticketUrl = reg.ticket_path ? `http://localhost:4000${reg.ticket_path}` : null;

                        return (
                          <div
                            key={reg._id}
                            className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6 flex flex-col md:flex-row gap-6 items-center"
                          >
                            {/* Ticket Image Preview */}
                            <div className="w-full md:w-56 shrink-0 bg-gray-50 border border-gray-200 rounded-xl overflow-hidden flex flex-col items-center justify-center p-3 text-center">
                              {ticketUrl ? (
                                <img
                                  src={ticketUrl}
                                  alt="Ticket Pass"
                                  className="w-full h-auto rounded-lg shadow-sm"
                                />
                              ) : (
                                <div className="py-8 text-gray-400 flex flex-col items-center gap-2">
                                  <Ticket size={36} />
                                  <span className="text-xs font-medium">Digital Pass</span>
                                </div>
                              )}
                              <span className="text-[11px] font-bold text-blue-900 mt-2 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                                ID: {reg.eventReg_id}
                              </span>
                            </div>

                            {/* Details */}
                            <div className="flex-1 space-y-2.5 w-full">
                              <h2 className="text-xl font-bold text-[#031428]">
                                {event?.title || "Event Title"}
                              </h2>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                                {event?.date && (
                                  <div className="flex items-center gap-2">
                                    <Calendar size={15} className="text-blue-600 shrink-0" />
                                    <span>{new Date(event.date).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                  </div>
                                )}
                                {event?.location && (
                                  <div className="flex items-center gap-2">
                                    <MapPin size={15} className="text-blue-600 shrink-0" />
                                    <span>{event.location}</span>
                                  </div>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex flex-wrap gap-3 pt-3">
                                {ticketUrl && (
                                  <a
                                    href={ticketUrl}
                                    download={`Ticket-${reg.eventReg_id}.png`}
                                    className="inline-flex items-center gap-2 bg-[#031428] text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-blue-900 transition-colors shadow-sm"
                                  >
                                    <Download size={14} /> Download Ticket
                                  </a>
                                )}

                                <button
                                  onClick={() => handleCancelRegistration(reg._id)}
                                  disabled={cancellingId === reg._id}
                                  className="inline-flex items-center gap-2 bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors disabled:opacity-50"
                                >
                                  <Trash2 size={14} />
                                  {cancellingId === reg._id ? "Cancelling..." : "Cancel Registration"}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default EventList;