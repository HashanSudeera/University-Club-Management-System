import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import axios from 'axios';
import { useAbility } from '@casl/react';
import { toEventSubject } from '../rbac/ability.js';
import { 
  Calendar, 
  MapPin, 
  Users, 
  ArrowLeft, 
  Download, 
  X, 
  ClipboardCheck,
  Settings,
  Plus,
  Trash2,
  Sparkles,
  User,
  Mail,
  GraduationCap,
  Ticket,
  ShieldCheck,
  ChevronDown,
  Edit3,
  SlidersHorizontal,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  Clock
} from 'lucide-react';

import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = 'http://localhost:4000';

const getPosterUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:')
  ) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const ability = useAbility();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState(null);

  // Student Registration Modal State
  const [showFormModal, setShowFormModal] = useState(false);
  const [formAddons, setFormAddons] = useState({
    fullName: '',
    email: '',
    address: '',
    academicYear: '1st Year',
  });

  // Admin Custom Question Builder Modal State
  const [showAdminBuilderModal, setShowAdminBuilderModal] = useState(false);
  const [editingCustomFields, setEditingCustomFields] = useState([]);
  const [savingFields, setSavingFields] = useState(false);

  // Creator Club Admin Edit Event Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editFormData, setEditFormData] = useState({
    title: '',
    date: '',
    location: '',
    capacity: 100,
    status: 'Ongoing',
    type: 'register',
    poster: null,
  });
  const [posterPreview, setPosterPreview] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Evaluate CASL permissions for this Event subject
  const eventSubject = useMemo(() => toEventSubject(event), [event]);
  const canUpdateEvent = event ? ability.can('update', eventSubject) : false;
  const canManageParticipants = event
    ? ability.can('manageParticipants', eventSubject)
    : false;
  const canDeleteEvent = event ? ability.can('delete', eventSubject) : false;
  const hasManagerControls = canUpdateEvent || canManageParticipants || canDeleteEvent;
  const canRegisterForEvent = ability.can('register', 'Event');

  // Fetch event details
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await axios.get(`http://localhost:4000/api/events/${id}`, {
          withCredentials: true,
        });
        setEvent(res.data.data);
        setEditingCustomFields(res.data.data.custom_fields || []);
      } catch {
        setError("Failed to load event details");
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [id]);

  // Open registration modal pre-populated with current user details
  const handleOpenRegisterModal = () => {
    if (auth?.user) {
      setFormAddons((prev) => ({
        ...prev,
        fullName: `${auth.user.firstName || ''} ${auth.user.lastName || ''}`.trim(),
        email: auth.user.email || '',
        address: auth.user.address || '',
        academicYear: auth.user.academicYear || '1st Year',
      }));
    }
    setShowFormModal(true);
  };

    // Direct File Download to Disk
  const handleDownloadTicket = (imageUrl, filename) => {
    toast.loading("Preparing ticket download...", { id: "dl-ticket" });
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      // Convert to Base64 image data URL (forces direct download on all browsers)
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = filename || `Ticket-${event?.title || 'Pass'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Ticket saved to your Downloads folder!", { id: "dl-ticket" });
    };
    img.onerror = () => {
      toast.error("Could not download ticket image.", { id: "dl-ticket" });
    };
    img.src = imageUrl;
  };

  // Admin: Delete Event
  const handleDeleteEvent = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to permanently delete this event? This action cannot be undone and will delete all attendee passes."
    );
    if (!confirmDelete) return;

    setDeleting(true);
    try {
      const res = await axios.delete(`http://localhost:4000/api/events/${id}`, {
        headers: { Authorization: `Bearer ${auth?.accessToken}` },
        withCredentials: true,
      });

      if (res.data.success) {
        toast.success("Event deleted successfully!");
        navigate('/events');
      } else {
        toast.error(res.data.message || "Failed to delete event.");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error deleting event.");
    } finally {
      setDeleting(false);
    }
  };

  // Open Edit Modal with Pre-populated Values
  const handleOpenEditModal = () => {
    if (!event) return;
    let formattedDate = '';
    if (event.date) {
      const d = new Date(event.date);
      const pad = (n) => String(n).padStart(2, '0');
      formattedDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    setEditFormData({
      title: event.title || '',
      date: formattedDate,
      location: event.location || '',
      capacity: event.capacity || 100,
      status: event.status || 'Ongoing',
      type: event.type || 'register',
      poster: null,
    });
    setPosterPreview(event.poster_path ? getPosterUrl(event.poster_path) : null);
    setShowEditModal(true);
  };

  // Student: Submit Registration with Preferences
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegistering(true);

    try {
      const res = await axios.post(
        "http://localhost:4000/api/eventRegisters/register",
        { 
          event_id: event.event_id, 
          addons: formAddons 
        },
        { 
          headers: { Authorization: `Bearer ${auth?.accessToken}` },
          withCredentials: true 
        }
      );

      if (res.data.success) {
        toast.success("Successfully registered for the event!");
        setRegistered(true);
        setTicket(res.data.ticket);
        setShowFormModal(false);
      } else {
        toast.error(res.data.message || "Failed to register");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  // Admin: Save Custom Form Fields
  const handleSaveCustomQuestions = async () => {
    setSavingFields(true);
    try {
      const res = await axios.put(
        `http://localhost:4000/api/events/${id}`,
        { custom_fields: editingCustomFields },
        { 
          headers: { Authorization: `Bearer ${auth?.accessToken}` },
          withCredentials: true 
        }
      );

      if (res.data.success) {
        toast.success("Registration form questions saved!");
        setEvent(res.data.data);
        setShowAdminBuilderModal(false);
      } else {
        toast.error(res.data.message || "Failed to save questions");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error saving questions");
    } finally {
      setSavingFields(false);
    }
  };

  // Admin: Save Edited Event Details
  const handleUpdateEventSubmit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);

    try {
      const formData = new FormData();
      formData.append('title', editFormData.title);
      formData.append('date', editFormData.date);
      formData.append('location', editFormData.location);
      formData.append('capacity', editFormData.capacity);
      formData.append('status', editFormData.status);
      formData.append('type', editFormData.type);

      if (editFormData.poster) {
        formData.append('poster', editFormData.poster);
      }

      const res = await axios.put(
        `http://localhost:4000/api/events/${id}`,
        formData,
        {
          headers: { 
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${auth?.accessToken}`
          },
          withCredentials: true,
        }
      );

      if (res.data.success) {
        toast.success("Event details updated successfully!");
        setEvent(res.data.data);
        setShowEditModal(false);
      } else {
        toast.error(res.data.message || "Failed to update event");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error updating event");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      <SideNavbar />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-3xl mx-auto space-y-4">

            {/* Back Button */}
            <button
              onClick={() => navigate('/events')}
              className="flex items-center gap-2 text-blue-900 font-semibold text-sm hover:underline cursor-pointer"
            >
              <ArrowLeft size={16} /> Back to Events
            </button>

            {loading && <p className="text-center text-gray-500 py-12 font-medium">Loading event details...</p>}
            {error && <p className="text-center text-red-500 py-12 font-medium">{error}</p>}

            {event && (
              <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">

                {/* Event Poster Showcase (Full Uncropped Image) */}
                <div className="bg-[#031428] flex items-center justify-center overflow-hidden relative min-h-56">
                  {event.poster_path ? (
                    <>
                      <img
                        src={getPosterUrl(event.poster_path)}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110 pointer-events-none"
                      />
                      <img
                        src={getPosterUrl(event.poster_path)}
                        alt={event.title}
                        onError={(e) => { e.target.style.display = 'none'; }}
                        className="relative z-10 w-full h-auto max-h-[600px] object-contain mx-auto"
                      />
                    </>
                  ) : (
                    <span className="text-amber-200 text-6xl font-black opacity-20">EVT</span>
                  )}

                  <div className="absolute top-4 right-4 z-20 flex gap-2">
                    <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-[#031428]/85 text-emerald-300 backdrop-blur-md border border-emerald-400/30">
                      {event.type === 'register' ? 'Registration Open' : 'Open for All'}
                    </span>
                  </div>
                </div>

                {/* Details Content */}
                <div className="p-6 md:p-8 space-y-6">

                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h1 className="text-2xl md:text-3xl font-extrabold text-[#031428] tracking-tight">
                        {event.title}
                      </h1>
                      <p className="text-xs text-gray-500 mt-1 font-medium">
                        Organized by Club: <strong className="text-blue-900">{event.club_id}</strong>
                      </p>
                    </div>

                    <span className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                      event.status === 'Ongoing' ? 'bg-green-100 text-green-700' :
                      event.status === 'completed' ? 'bg-gray-100 text-gray-600' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {event.status}
                    </span>
                  </div>

                  {/* Date, Location, and Capacity Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-gray-600 bg-gray-50/80 border border-gray-100 p-4 rounded-xl">
                    <div className="flex items-center gap-2.5">
                      <Calendar size={16} className="text-blue-600 shrink-0" />
                      <span className="text-xs font-medium">
                        {new Date(event.date).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <MapPin size={16} className="text-blue-600 shrink-0" />
                      <span className="text-xs font-medium truncate">{event.location || "Campus Venue"}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Users size={16} className="text-blue-600 shrink-0" />
                      <span className="text-xs font-medium">{event.participants?.length || 0} / {event.capacity} registered</span>
                    </div>
                  </div>

                  {/* ========================================================
                      ORGANIZER / ADMIN CONTROLS (CASL RBAC)
                  ======================================================== */}
                  {hasManagerControls && (
                    <div className="pt-3 pb-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-blue-50/40 p-4 rounded-xl border">
                      <div className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                        <Sparkles size={14} className="text-amber-500" />
                        <span>Event Manager Controls</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {canUpdateEvent && (
                          <>
                            <button
                              onClick={handleOpenEditModal}
                              className="inline-flex items-center gap-1.5 bg-white text-blue-950 border border-blue-200 px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-blue-50 transition-all shadow-xs cursor-pointer"
                            >
                              <Edit3 size={14} className="text-blue-600" />
                              Edit Event Details
                            </button>

                            <button
                              onClick={() => setShowAdminBuilderModal(true)}
                              className="inline-flex items-center gap-1.5 bg-white text-gray-700 border border-gray-200 px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-gray-50 transition-all shadow-xs cursor-pointer"
                            >
                              <Settings size={14} className="text-blue-600" />
                              Customize Form Questions ({event.custom_fields?.length || 0})
                            </button>
                          </>
                        )}

                        {canManageParticipants && (
                          <button
                            onClick={() => navigate(`/events/${id}/participants`)}
                            className="inline-flex items-center gap-1.5 bg-[#031428] text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-blue-900 transition-all shadow-xs cursor-pointer"
                          >
                            <Users size={14} className="text-amber-300" />
                            View Attendee Roster ({event.participants?.length || 0})
                          </button>
                        )}

                        {canDeleteEvent && (
                          <button
                            type="button"
                            onClick={handleDeleteEvent}
                            disabled={deleting}
                            className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-rose-700 border border-rose-200/90 hover:bg-rose-600 hover:text-white hover:border-rose-600 hover:shadow-sm active:scale-95 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                            title="Permanently remove this event"
                          >
                            {deleting ? (
                              <>
                                <span className="w-3.5 h-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin group-hover:border-white group-hover:border-t-transparent" />
                                <span>Deleting...</span>
                              </>
                            ) : (
                              <>
                                <Trash2 
                                  size={14} 
                                  className="text-rose-500 group-hover:text-white group-hover:rotate-12 transition-transform duration-200 shrink-0" 
                                />
                                <span>Delete Event</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Register Button: Opens Registration Form */}
                  {canRegisterForEvent && event.type === 'register' && !registered && (
                    <div className="pt-2">
                      <button
                        onClick={handleOpenRegisterModal}
                        className="w-full bg-[#031428] text-white py-3.5 rounded-xl font-bold text-sm hover:bg-blue-900 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ClipboardCheck size={18} />
                        Register for this Event
                      </button>
                    </div>
                  )}

                  {/* Success State with Pass & Direct Blob Download Button */}
                  {registered && (
                    <div className="mt-4 p-6 bg-green-50 border border-green-200 rounded-2xl text-center space-y-4">
                      <div>
                        <p className="text-green-800 font-extrabold text-xl">🎉 Successfully Registered!</p>
                        <p className="text-xs text-gray-600 mt-1">Your digital pass is issued. Show this at the door.</p>
                      </div>

                      {ticket && (
                        <div className="space-y-3">
                          <img
                            src={`http://localhost:4000${ticket}`}
                            alt="Event Ticket"
                            className="mx-auto rounded-xl shadow-md border border-gray-200 max-w-sm w-full"
                          />
                          <div>
                            <button
                              type="button"
                              onClick={() => handleDownloadTicket(`http://localhost:4000${ticket}`, `Pass-${event.title || 'Event'}.png`)}
                              className="inline-flex items-center gap-2 bg-[#031428] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-all shadow-sm active:scale-95 cursor-pointer"
                            >
                              <Download size={15} /> Download Ticket Pass
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* ========================================================
          1. SPACIOUS & ICONIC EVENT REGISTRATION MODAL
      ======================================================== */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-100 my-8 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header Hero Banner */}
            <div className="bg-gradient-to-b from-[#061830] to-[#020d1c] text-white p-7 md:p-9 relative border-b border-white/10">
              <button 
                onClick={() => setShowFormModal(false)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-sm"
              >
                <X size={18} />
              </button>
              
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 backdrop-blur-md mb-3">
                <Ticket size={13} className="text-amber-400" />
                <span>Official Entrance Pass Application</span>
              </div>
              
              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white leading-tight">
                {event?.title}
              </h2>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300/90 mt-3 pt-3 border-t border-white/10">
                {event?.date && (
                  <span className="flex items-center gap-1.5 font-medium">
                    <Calendar size={13} className="text-amber-400" />
                    {new Date(event.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}
                {event?.location && (
                  <span className="flex items-center gap-1.5 font-medium">
                    <MapPin size={13} className="text-sky-400" />
                    {event.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-0.5 rounded-full ml-auto">
                  ● Verified University Entry
                </span>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleRegisterSubmit} className="p-7 md:p-9 space-y-6 max-h-[72vh] overflow-y-auto">
              
              {/* Section 1: Verified Student Profile */}
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider">
                    <User size={14} className="text-blue-600" />
                    <span>Verified Student Profile</span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                    Autofilled
                  </span>
                </div>

                <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 md:p-6 space-y-4">
                  <div>
                    <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder="e.g. John Doe"
                        value={formAddons.fullName}
                        onChange={(e) => setFormAddons({ ...formAddons, fullName: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                      Student University Email
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        disabled
                        value={formAddons.email}
                        className="w-full bg-slate-100/90 border border-slate-200/80 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-500 font-semibold cursor-not-allowed select-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        City / Address <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Colombo, Kandy"
                          value={formAddons.address}
                          onChange={(e) => setFormAddons({ ...formAddons, address: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        Academic Year <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <GraduationCap size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <select
                          value={formAddons.academicYear}
                          onChange={(e) => setFormAddons({ ...formAddons, academicYear: e.target.value })}
                          className="w-full appearance-none bg-white border border-slate-200 rounded-xl pl-11 pr-10 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 cursor-pointer transition-all shadow-2xs"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Custom Club Preferences */}
              {event?.custom_fields && event.custom_fields.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                    <Sparkles size={14} className="text-amber-500" />
                    <span>Organizer Specific Preferences</span>
                  </div>

                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 md:p-6 space-y-4">
                    {event.custom_fields.map((field, idx) => (
                      <div key={idx}>
                        <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>

                        {field.fieldType === 'select' ? (
                          <div className="relative">
                            <select
                              required={field.required}
                              value={formAddons[field.label] || ''}
                              onChange={(e) => setFormAddons({ ...formAddons, [field.label]: e.target.value })}
                              className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-4 py-3 pr-10 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 cursor-pointer transition-all shadow-2xs"
                            >
                              <option value="">Select your option</option>
                              {field.options && field.options.map((opt, oIdx) => (
                                <option key={oIdx} value={opt}>{opt}</option>
                              ))}
                            </select>
                            <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          </div>
                        ) : (
                          <input
                            type="text"
                            required={field.required}
                            placeholder={`Enter your ${field.label.toLowerCase()}`}
                            value={formAddons[field.label] || ''}
                            onChange={(e) => setFormAddons({ ...formAddons, [field.label]: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons & Security Guarantee */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    className="sm:w-36 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3.5 px-5 rounded-2xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={registering}
                    className="flex-1 inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] hover:bg-blue-900 text-white py-3.5 px-6 rounded-2xl text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-lg shadow-blue-950/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Ticket size={17} className="text-amber-400" />
                    <span>{registering ? "Issuing Digital Pass..." : "Confirm & Issue Pass"}</span>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-medium pt-1">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  <span>Guaranteed Entry • Unique encrypted QR pass generated instantly</span>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          2. ICONIC, COLORFUL & PRETTY EDIT EVENT DETAILS MODAL
      ======================================================== */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-[0_25px_70px_rgba(3,20,40,0.45)] border border-slate-100 my-8 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Executive Hero Banner */}
            <div className="bg-gradient-to-br from-[#051329] via-[#09254d] to-[#1e1b4b] text-white p-7 md:p-9 relative border-b border-white/10 overflow-hidden">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-1/4 -mb-12 w-52 h-52 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

              <button 
                onClick={() => setShowEditModal(false)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-sm border border-white/10"
              >
                <X size={18} />
              </button>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400/20 via-orange-400/15 to-amber-500/20 text-amber-300 border border-amber-400/40 backdrop-blur-md mb-3 shadow-sm">
                <SlidersHorizontal size={13} className="text-amber-400" />
                <span>Authorized Organizer Studio</span>
              </div>

              <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
                <span className="text-white">Edit Event </span>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-sky-300">
                  Parameters
                </span>
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300/90 mt-2 font-medium">
                <span>Refining schedule, venue & artwork for</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-amber-300 font-extrabold text-xs backdrop-blur-md shadow-xs">
                  ✨ {event?.title}
                </span>
              </div>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleUpdateEventSubmit} className="p-7 md:p-9 space-y-6 max-h-[72vh] overflow-y-auto">

              {/* Section 1: Core Event Identity */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-black tracking-wider uppercase shadow-2xs">
                  <Sparkles size={14} className="text-blue-600 animate-pulse" />
                  <span>Core Identity & Title</span>
                </div>

                <div className="bg-gradient-to-br from-blue-50/60 via-indigo-50/20 to-white border-2 border-blue-100 rounded-2xl p-5 md:p-6 shadow-xs">
                  <label className="flex items-center gap-2 text-[11px] font-black text-blue-950 uppercase tracking-wider mb-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    <span>Event Title</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Robotics Hackathon 2026"
                    value={editFormData.title}
                    onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                    className="w-full bg-white border-2 border-blue-100/90 hover:border-blue-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 rounded-xl px-4 py-3.5 text-sm md:text-base text-slate-900 font-bold placeholder-slate-400 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Section 2: Logistics, Venue & Attendance */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-xs font-black tracking-wider uppercase shadow-2xs">
                  <Calendar size={14} className="text-emerald-600" />
                  <span>Logistics, Venue & Attendance</span>
                </div>

                <div className="bg-gradient-to-br from-emerald-50/40 via-teal-50/20 to-white border-2 border-emerald-100 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
                  
                  {/* Date & Location Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-[11px] font-black text-emerald-950 uppercase tracking-wider mb-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span>Date & Start Time</span>
                        <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center pointer-events-none">
                          <Clock size={15} />
                        </div>
                        <input
                          type="datetime-local"
                          required
                          value={editFormData.date}
                          onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                          className="w-full bg-white border-2 border-emerald-100/90 hover:border-emerald-300 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 rounded-xl pl-12 pr-4 py-3 text-sm text-slate-900 font-bold transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-[11px] font-black text-sky-950 uppercase tracking-wider mb-2">
                        <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                        <span>Location / Venue</span>
                        <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center pointer-events-none">
                          <MapPin size={15} />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Auditorium / Main Hall"
                          value={editFormData.location}
                          onChange={(e) => setEditFormData({ ...editFormData, location: e.target.value })}
                          className="w-full bg-white border-2 border-sky-100/90 hover:border-sky-300 focus:border-sky-600 focus:ring-4 focus:ring-sky-500/15 rounded-xl pl-12 pr-4 py-3 text-sm text-slate-900 font-bold transition-all shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Capacity, Access Mode, and Status Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-[11px] font-black text-amber-950 uppercase tracking-wider mb-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        <span>Attendee Capacity</span>
                      </label>
                      <div className="relative">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center pointer-events-none">
                          <Users size={15} />
                        </div>
                        <input
                          type="number"
                          min="1"
                          value={editFormData.capacity}
                          onChange={(e) => setEditFormData({ ...editFormData, capacity: e.target.value })}
                          className="w-full bg-white border-2 border-amber-100/90 hover:border-amber-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-500/15 rounded-xl pl-12 pr-4 py-3 text-sm text-slate-900 font-bold transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-[11px] font-black text-blue-950 uppercase tracking-wider mb-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                        <span>Access Mode</span>
                      </label>
                      <div className="relative">
                        <select
                          value={editFormData.type}
                          onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                          className="w-full appearance-none bg-white border-2 border-blue-100/90 hover:border-blue-300 focus:border-blue-600 rounded-xl px-4 py-3 pr-10 text-sm text-slate-900 font-bold cursor-pointer shadow-2xs transition-all"
                        >
                          <option value="register">🎟️ Registration Required</option>
                          <option value="open">🌐 Open for All</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-[11px] font-black text-slate-950 uppercase tracking-wider mb-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span>Event Status</span>
                      </label>
                      <div className="relative">
                        <select
                          value={editFormData.status}
                          onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                          className="w-full appearance-none bg-white border-2 border-slate-200 hover:border-slate-400 focus:border-blue-600 rounded-xl px-4 py-3 pr-10 text-sm text-slate-900 font-bold cursor-pointer shadow-2xs transition-all"
                        >
                          <option value="Ongoing">🟢 Ongoing</option>
                          <option value="postponed">🟡 Postponed</option>
                          <option value="completed">⚪ Completed</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Section 3: Promotional Poster Artwork */}
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200/80 text-xs font-black tracking-wider uppercase shadow-2xs">
                  <ImageIcon size={14} className="text-purple-600" />
                  <span>Promotional Poster Artwork</span>
                </div>

                <div className="bg-gradient-to-br from-purple-50/50 via-fuchsia-50/20 to-white border-2 border-purple-100 rounded-2xl p-5 md:p-6 shadow-xs">
                  
                  {posterPreview ? (
                    <div className="flex flex-col sm:flex-row items-center gap-5 bg-white p-4 rounded-2xl border-2 border-purple-100 shadow-xs">
                      <div className="relative w-full sm:w-48 h-32 rounded-xl overflow-hidden shadow-md border border-purple-100 shrink-0">
                        <img 
                          src={posterPreview} 
                          alt="Banner Preview" 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider">
                          Active Preview
                        </div>
                      </div>

                      <div className="flex-1 space-y-2.5 text-center sm:text-left">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-purple-100 text-purple-700">
                          ✨ {editFormData.poster ? "New File Ready" : "Current Event Banner"}
                        </div>
                        <p className="text-xs font-bold text-slate-800 truncate max-w-xs">
                          {editFormData.poster ? editFormData.poster.name : "High Resolution Promotional Graphic"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {editFormData.poster ? "File ready to be saved with event details." : "Upload a replacement image to update the banner."}
                        </p>

                        <div className="relative inline-block">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                const file = e.target.files[0];
                                setEditFormData({ ...editFormData, poster: file });
                                setPosterPreview(URL.createObjectURL(file));
                              }
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/25 hover:opacity-95 transition-all pointer-events-none"
                          >
                            <Camera size={14} /> Change Poster Image
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative border-2 border-dashed border-purple-300 hover:border-purple-600 bg-white hover:bg-purple-50/40 rounded-2xl p-7 text-center cursor-pointer transition-all group shadow-2xs">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            setEditFormData({ ...editFormData, poster: file });
                            setPosterPreview(URL.createObjectURL(file));
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center mx-auto mb-3 shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
                        <Camera size={26} />
                      </div>
                      <span className="block text-sm font-extrabold text-slate-800">
                        Click or drag new banner image here
                      </span>
                      <span className="inline-block mt-2 px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        PNG, JPG or WEBP • High-resolution 16:9 recommended
                      </span>
                    </div>
                  )}

                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="sm:w-36 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3.5 px-5 rounded-2xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="flex-1 inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#031428] via-[#09356c] to-[#031428] hover:bg-blue-900 text-white py-4 px-6 rounded-2xl text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-xl shadow-blue-950/25 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer border border-blue-400/20"
                  >
                    <CheckCircle2 size={17} className="text-amber-400" />
                    <span>{savingEdit ? "Updating Parameters..." : "Save Event Changes"}</span>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-500 font-medium pt-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <ShieldCheck size={14} className="text-emerald-600" />
                  <span>Authorized Club Admin changes sync live to student calendars & feeds</span>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          3. CREATOR ADMIN QUESTION BUILDER MODAL (EXCLUSIVE)
      ======================================================== */}
      {showAdminBuilderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-gray-100 my-8">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#031428]">Customize Registration Questions</h2>
                <p className="text-xs text-gray-500 mt-0.5">Manage custom fields for <strong>{event?.title}</strong></p>
              </div>
              <button 
                onClick={() => setShowAdminBuilderModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Questions List */}
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {editingCustomFields.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-6">
                  No custom questions yet. Click below to add preferences like T-Shirt size or meal choice!
                </p>
              ) : (
                editingCustomFields.map((field, idx) => (
                  <div key={idx} className="bg-gray-50 border border-gray-200 p-3.5 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Question (e.g. T-Shirt Size, Dietary Preference)"
                        value={field.label}
                        onChange={(e) => {
                          const updated = [...editingCustomFields];
                          updated[idx].label = e.target.value;
                          setEditingCustomFields(updated);
                        }}
                        className="flex-1 bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-medium focus:outline-none focus:border-blue-500"
                        required
                      />
                      <select
                        value={field.fieldType}
                        onChange={(e) => {
                          const updated = [...editingCustomFields];
                          updated[idx].fieldType = e.target.value;
                          setEditingCustomFields(updated);
                        }}
                        className="bg-white border border-gray-200 px-2 py-1.5 rounded-lg text-xs font-medium"
                      >
                        <option value="text">Text Input</option>
                        <option value="select">Dropdown Choice</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomFields(editingCustomFields.filter((_, i) => i !== idx));
                        }}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {field.fieldType === 'select' && (
                      <input
                        type="text"
                        placeholder="Options separated by commas (e.g. S, M, L, XL, XXL)"
                        value={Array.isArray(field.options) ? field.options.join(', ') : (field.options || '')}
                        onChange={(e) => {
                          const updated = [...editingCustomFields];
                          updated[idx].options = e.target.value.split(',').map((s) => s.trim());
                          setEditingCustomFields(updated);
                        }}
                        className="w-full bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                      />
                    )}
                  </div>
                ))
              )}

              <button
                type="button"
                onClick={() => {
                  setEditingCustomFields([
                    ...editingCustomFields,
                    { label: '', fieldType: 'select', options: ['S', 'M', 'L', 'XL'], required: true }
                  ]);
                }}
                className="w-full py-2.5 border-2 border-dashed border-blue-200 hover:border-blue-400 bg-blue-50/50 hover:bg-blue-50 text-blue-900 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} /> Add New Question
              </button>
            </div>

            {/* Footer Buttons */}
            <div className="pt-3 border-t flex gap-3">
              <button
                type="button"
                onClick={() => setShowAdminBuilderModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCustomQuestions}
                disabled={savingFields}
                className="flex-1 bg-[#031428] text-white py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {savingFields ? "Saving Questions..." : "Save Questions"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default EventDetail;