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
  Clock,
  AlertCircle,
  Lock
} from 'lucide-react';

import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import UserAvatar from '../components/UserAvatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = 'http://localhost:4000';

const getPosterUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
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
  const [myRegistration, setMyRegistration] = useState(null);
  const [justRegistered, setJustRegistered] = useState(false);
  const [error, setError] = useState(null);

  // Student Registration Modal State
  const [showFormModal, setShowFormModal] = useState(false);
  const [formAddons, setFormAddons] = useState({
    fullName: '',
    email: '',
    address: '',
    academicYear: '1st Year',
  });

  // Organizing Crew Application & Approved Committee State
  const [participationRole, setParticipationRole] = useState('Normal Member');
  const [crewTitle, setCrewTitle] = useState('');
  const [committee, setCommittee] = useState([]);
  const [loadingCommittee, setLoadingCommittee] = useState(true);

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

  const token = auth?.accessToken || localStorage.getItem('token');
  const isGuest = !auth?.user && !token;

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
          headers: token ? { Authorization: `Bearer ${token}` } : {},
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
  }, [id, token]);

  // Fetch approved Organizing Committee for this event (visible to all Club Members)
  useEffect(() => {
    const fetchCommittee = async () => {
      if (!auth?.accessToken) {
        setLoadingCommittee(false);
        return;
      }
      try {
        const res = await axios.get(
          `http://localhost:4000/api/eventRegisters/event/${id}/committee`,
          {
            headers: { Authorization: `Bearer ${auth.accessToken}` },
            withCredentials: true,
          }
        );
        setCommittee(res.data.data || []);
      } catch (err) {
        console.error("Failed to load organizing committee:", err);
      } finally {
        setLoadingCommittee(false);
      }
    };
    fetchCommittee();
  }, [id, auth?.accessToken]);

  // Check if logged-in student already has a registration for this event
  useEffect(() => {
    const checkExistingRegistration = async () => {
      if (!auth?.accessToken || !canRegisterForEvent || !event?._id) return;
      try {
        const res = await axios.get("http://localhost:4000/api/eventRegisters/my", {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
          withCredentials: true,
        });
        const found = (res.data.data || []).find(
          (r) => String(r.event_id?._id || r.event_id) === String(event._id)
        );
        if (found) {
          setMyRegistration(found);
          setRegistered(true);
          if (found.ticket_path) setTicket(found.ticket_path);
        }
      } catch (err) {
        console.error("Failed to check existing registration:", err);
      }
    };
    checkExistingRegistration();
  }, [auth?.accessToken, canRegisterForEvent, event?._id]);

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
    setParticipationRole('Normal Member');
    setCrewTitle('');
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

  // Student: Submit Registration with Role & Preferences
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegistering(true);

    try {
      const res = await axios.post(
        "http://localhost:4000/api/eventRegisters/register",
        { 
          event_id: event.event_id, 
          addons: formAddons,
          participationRole,
          crewTitle: participationRole === 'Organizing Crew' ? crewTitle : '',
        },
        { 
          headers: { Authorization: `Bearer ${auth?.accessToken}` },
          withCredentials: true 
        }
      );

      if (res.data.success) {
        toast.success(
          participationRole === 'Organizing Crew'
            ? "Registered! Your Organizing Crew application is pending Club Admin approval."
            : "Successfully registered for the event!"
        );
        setRegistered(true);
        setJustRegistered(true);
        setMyRegistration(res.data.data || null);
        setTicket(res.data.ticket || res.data.data?.ticket_path);
        setEvent((prev) =>
          prev
            ? {
                ...prev,
                participants: [...(prev.participants || []), auth?.user?._id || auth?.user?.id || 'self'],
              }
            : prev
        );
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
    <div
      className={
        isGuest
          ? "min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900"
          : "flex flex-col h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden"
      }
    >
      {isGuest ? <Navbar /> : <TopNavbar />}

      <div
        className={
          isGuest
            ? "flex flex-1 flex-col"
            : "flex flex-1 min-h-0 flex-col md:flex-row overflow-hidden"
        }
      >
        {!isGuest && <SideNavbar />}

        <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-3xl mx-auto space-y-4">

            {/* Back Button */}
            <button
              onClick={() => navigate(isGuest ? '/' : '/events')}
              className="flex items-center gap-2 text-blue-900 font-semibold text-sm hover:underline cursor-pointer"
            >
              <ArrowLeft size={16} /> {isGuest ? 'Back to Home' : 'Back to Events'}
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
                      <span className="text-xs font-medium">
                        {event.participantCount ?? event.participants?.length ?? 0} / {event.capacity} registered
                      </span>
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

                  {/* ========================================================
                      REGISTER BUTTON & GUARDRAILS (ALREADY REGISTERED / FULL / CLOSED)
                  ======================================================== */}
                  {(() => {
                    const currentUserId = String(auth?.user?._id || auth?.user?.id || '');
                    const inParticipants = Boolean(
                      currentUserId &&
                        event.participants?.some(
                          (p) => String(typeof p === 'object' ? p._id : p) === currentUserId
                        )
                    );
                    const isAlreadyRegistered = registered || Boolean(myRegistration) || inParticipants;
                    const statusLower = String(event.status || 'Ongoing').toLowerCase();
                    const isCompleted = statusLower === 'completed';
                    const isPostponed = statusLower === 'postponed';
                    const participantTotal = event.participantCount ?? event.participants?.length ?? 0;
                    const isFull =
                      typeof event.capacity === 'number' &&
                      event.capacity > 0 &&
                      participantTotal >= event.capacity;

                    const activeRole = myRegistration?.participationRole || participationRole;
                    const activeCrewStatus = myRegistration?.crewStatus;

                    if (isAlreadyRegistered && event.type === 'register') {
                      return (
                        <div className="mt-4 p-6 bg-emerald-50/80 border border-emerald-200 rounded-2xl text-center space-y-4">
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-2 text-emerald-800 font-extrabold text-lg md:text-xl">
                              <CheckCircle2 size={22} className="text-emerald-600" />
                              <span>
                                {justRegistered ? "Successfully Registered!" : "You Are Already Registered"}
                              </span>
                            </div>

                            {myRegistration?.eventReg_id && (
                              <p className="text-xs font-mono font-bold text-[#031428]">
                                Pass ID: #{myRegistration.eventReg_id}
                              </p>
                            )}

                            <p className="text-xs text-slate-600">
                              {activeRole === 'Organizing Crew'
                                ? activeCrewStatus === 'approved'
                                  ? "You are approved on the Event Organizing Committee!"
                                  : activeCrewStatus === 'rejected'
                                  ? "Your entrance pass is active (Organizing Crew request was declined)."
                                  : "Your entrance pass is ready, and your Organizing Crew application is pending Club Admin approval."
                                : "Your digital pass is active. Show this QR pass at the entrance."}
                            </p>
                          </div>

                          {ticket ? (
                            <div className="space-y-3">
                              <img
                                src={getPosterUrl(ticket)}
                                alt="Event Ticket"
                                className="mx-auto rounded-xl shadow-md border border-gray-200 max-w-sm w-full"
                              />
                              <div className="flex flex-wrap items-center justify-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadTicket(getPosterUrl(ticket), `Pass-${event.title || 'Event'}.png`)}
                                  className="inline-flex items-center gap-2 bg-[#031428] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-all shadow-sm active:scale-95 cursor-pointer"
                                >
                                  <Download size={15} className="text-amber-400" /> Download Ticket Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate('/my-registrations')}
                                  className="inline-flex items-center gap-1.5 bg-white text-[#031428] border border-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                                >
                                  <Ticket size={14} className="text-blue-600" /> My Registrations
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => navigate('/my-registrations')}
                              className="inline-flex items-center gap-2 bg-[#031428] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-all shadow-sm cursor-pointer"
                            >
                              <Ticket size={15} className="text-amber-400" /> View Pass in My Registrations
                            </button>
                          )}
                        </div>
                      );
                    }

                    if ((canRegisterForEvent || isGuest) && event.type === 'register') {
                      if (isCompleted) {
                        return (
                          <div className="pt-2">
                            <div className="w-full bg-slate-100 border border-slate-200 text-slate-600 py-3.5 px-4 rounded-xl font-bold text-xs md:text-sm flex items-center justify-center gap-2">
                              <Lock size={16} className="text-slate-500" />
                              <span>Registration Closed — This event has been completed</span>
                            </div>
                          </div>
                        );
                      }

                      if (isPostponed) {
                        return (
                          <div className="pt-2">
                            <div className="w-full bg-amber-50 border border-amber-200 text-amber-800 py-3.5 px-4 rounded-xl font-bold text-xs md:text-sm flex items-center justify-center gap-2">
                              <AlertCircle size={16} className="text-amber-600" />
                              <span>Registration Paused — This event is currently postponed</span>
                            </div>
                          </div>
                        );
                      }

                      if (isFull) {
                        return (
                          <div className="pt-2">
                            <div className="w-full bg-rose-50 border border-rose-200 text-rose-700 py-3.5 px-4 rounded-xl font-bold text-xs md:text-sm flex items-center justify-center gap-2">
                              <Users size={16} className="text-rose-600" />
                              <span>Event Full — All {event.capacity} seats have been booked</span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="pt-2">
                          <button
                            onClick={() =>
                              isGuest ? navigate('/register') : handleOpenRegisterModal()
                            }
                            className="w-full bg-[#031428] text-white py-3.5 rounded-xl font-bold text-sm hover:bg-blue-900 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <ClipboardCheck size={18} />
                            {isGuest ? 'Register to Join this Event' : 'Register for this Event'}
                          </button>
                        </div>
                      );
                    }

                    return null;
                  })()}

                  {/* ========================================================
                      🌟 APPROVED ORGANIZING COMMITTEE (LOGGED-IN MEMBERS ONLY)
                  ======================================================== */}
                  {!isGuest && (
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#031428] text-amber-400 flex items-center justify-center shadow-xs">
                          <ShieldCheck size={16} />
                        </div>
                        <div>
                          <h2 className="text-sm md:text-base font-extrabold text-[#031428]">
                            Event Organizing Committee
                          </h2>
                          <p className="text-[11px] text-slate-500 font-medium">
                            Official Club Admin-approved crew managing this event
                          </p>
                        </div>
                      </div>

                      <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-900 border border-blue-200/80">
                        {committee.length} {committee.length === 1 ? 'Member' : 'Members'}
                      </span>
                    </div>

                    {loadingCommittee ? (
                      <p className="text-xs text-slate-400 py-3">Loading organizing committee...</p>
                    ) : committee.length === 0 ? (
                      <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-5 text-center">
                        <p className="text-xs font-semibold text-slate-500">
                          No organizing committee members have been approved yet.
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Apply as <strong className="text-[#031428]">Organizing Crew</strong> when registering to join the team!
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {committee.map((member) => {
                          const fullName = `${member.user_id?.firstName || ''} ${member.user_id?.lastName || ''}`.trim() || 'Committee Member';
                          return (
                            <div
                              key={member._id}
                              className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 hover:border-blue-200 transition-colors"
                            >
                              <UserAvatar
                                src={member.user_id?.profilePhoto}
                                name={fullName}
                                sizeClass="w-10 h-10"
                                shapeClass="rounded-xl"
                                fallbackClassName="bg-[#031428] text-amber-300 font-extrabold text-xs"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-extrabold text-[#031428] truncate">
                                    {fullName}
                                  </p>
                                  <CheckCircle2 size={13} className="text-blue-600 shrink-0" />
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#031428] text-amber-300">
                                    {member.crewTitle || 'Organizing Crew'}
                                  </span>
                                  {member.user_id?.academicYear && (
                                    <span className="text-[10px] font-semibold text-slate-500">
                                      • {member.user_id.academicYear}
                                    </span>
                                  )}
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
            )}

          </div>
        </main>
      </div>

      {isGuest && <Footer />}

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
              
              {/* Section 0: Participation Role Selection */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                  <ShieldCheck size={14} className="text-blue-600" />
                  <span>Select Your Event Role *</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Normal Member Card */}
                  <button
                    type="button"
                    onClick={() => setParticipationRole('Normal Member')}
                    className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      participationRole === 'Normal Member'
                        ? 'border-[#031428] bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-[#031428]">Normal Member</span>
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        participationRole === 'Normal Member' ? 'border-[#031428]' : 'border-slate-300'
                      }`}>
                        {participationRole === 'Normal Member' && <span className="w-2 h-2 rounded-full bg-[#031428]" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Register as a regular attendee with an official entrance pass.
                    </p>
                  </button>

                  {/* Organizing Crew Card */}
                  <button
                    type="button"
                    onClick={() => setParticipationRole('Organizing Crew')}
                    className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      participationRole === 'Organizing Crew'
                        ? 'border-[#031428] bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-[#031428]">Organizing Crew</span>
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        participationRole === 'Organizing Crew' ? 'border-[#031428]' : 'border-slate-300'
                      }`}>
                        {participationRole === 'Organizing Crew' && <span className="w-2 h-2 rounded-full bg-[#031428]" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Apply to join the Organizing Committee (requires Club Admin approval).
                    </p>
                  </button>
                </div>

                {/* Optional Crew Title Input when Organizing Crew is selected */}
                {participationRole === 'Organizing Crew' && (
                  <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 space-y-2">
                    <label className="block text-[11px] font-black text-[#031428] uppercase tracking-wider">
                      Preferred Crew Role / Title (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Logistics Team, Registration Desk, Media & Photography"
                      value={crewTitle}
                      onChange={(e) => setCrewTitle(e.target.value)}
                      className="w-full bg-white border border-blue-200 rounded-xl px-4 py-2.5 text-xs md:text-sm text-slate-900 font-semibold focus:outline-none focus:border-[#031428] focus:ring-2 focus:ring-blue-900/10"
                    />
                    <p className="text-[11px] text-blue-900/80 font-medium">
                      Note: Your application will stay <strong className="text-[#031428]">Pending</strong> until approved by the Club Admin.
                    </p>
                  </div>
                )}
              </div>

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
                    <span>
                      {registering
                        ? "Issuing Digital Pass..."
                        : participationRole === 'Organizing Crew'
                        ? "Apply as Crew & Issue Pass"
                        : "Confirm & Issue Pass"}
                    </span>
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
          2. ICONIC & EXECUTIVE EDIT EVENT DETAILS MODAL (THEME MATCHED)
      ======================================================== */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-100 my-8 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Executive Navy Hero Header */}
            <div className="bg-gradient-to-b from-[#061830] to-[#020d1c] text-white p-7 md:p-8 relative border-b border-white/10 overflow-hidden">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-56 h-56 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

              <button 
                type="button"
                onClick={() => setShowEditModal(false)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-sm"
              >
                <X size={18} />
              </button>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 backdrop-blur-md mb-3">
                <SlidersHorizontal size={13} className="text-amber-400" />
                <span>Organizer Management Console</span>
              </div>

              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white leading-tight">
                Edit Event Details
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300/90 mt-2.5 pt-2.5 border-t border-white/10">
                <span>Updating configuration for</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-amber-300 font-bold text-xs">
                  {event?.title}
                </span>
              </div>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleUpdateEventSubmit} className="p-6 md:p-8 space-y-6 max-h-[72vh] overflow-y-auto">

              {/* Section 1: Event Identity */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider pb-1.5 border-b border-slate-100">
                  <Sparkles size={14} className="text-blue-600" />
                  <span>General Information</span>
                </div>

                <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5">
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                    Event Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Robotics Hackathon 2026"
                    value={editFormData.title}
                    onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                    className="w-full bg-white border border-slate-200 hover:border-blue-300 rounded-xl px-4 py-3 text-sm text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Section 2: Schedule, Venue & Attendance */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider pb-1.5 border-b border-slate-100">
                  <Calendar size={14} className="text-blue-600" />
                  <span>Schedule, Venue & Capacity</span>
                </div>

                <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 space-y-4">
                  
                  {/* Date & Location Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        Date & Start Time <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
                        <input
                          type="datetime-local"
                          required
                          value={editFormData.date}
                          onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                          className="w-full bg-white border border-slate-200 hover:border-blue-300 rounded-xl pl-10 pr-3.5 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        Location / Venue <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Main Auditorium"
                          value={editFormData.location}
                          onChange={(e) => setEditFormData({ ...editFormData, location: e.target.value })}
                          className="w-full bg-white border border-slate-200 hover:border-blue-300 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Capacity, Access Mode, and Status Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        Seat Capacity
                      </label>
                      <div className="relative">
                        <Users size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
                        <input
                          type="number"
                          min="1"
                          value={editFormData.capacity}
                          onChange={(e) => setEditFormData({ ...editFormData, capacity: e.target.value })}
                          className="w-full bg-white border border-slate-200 hover:border-blue-300 rounded-xl pl-10 pr-3.5 py-3 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        Access Mode
                      </label>
                      <div className="relative">
                        <select
                          value={editFormData.type}
                          onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                          className="w-full appearance-none bg-white border border-slate-200 hover:border-blue-300 rounded-xl px-4 py-3 pr-9 text-sm text-slate-900 font-semibold cursor-pointer focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                        >
                          <option value="register">Registration Required</option>
                          <option value="open">Open for All</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2">
                        Event Status
                      </label>
                      <div className="relative">
                        <select
                          value={editFormData.status}
                          onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                          className="w-full appearance-none bg-white border border-slate-200 hover:border-blue-300 rounded-xl px-4 py-3 pr-9 text-sm text-slate-900 font-semibold cursor-pointer focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all shadow-2xs"
                        >
                          <option value="Ongoing">Ongoing</option>
                          <option value="postponed">Postponed</option>
                          <option value="completed">Completed</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Section 3: Event Poster */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider pb-1.5 border-b border-slate-100">
                  <ImageIcon size={14} className="text-blue-600" />
                  <span>Event Poster Artwork</span>
                </div>

                <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5">
                  {posterPreview ? (
                    <div className="flex flex-col sm:flex-row items-center gap-5 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="relative w-full sm:w-44 h-28 rounded-xl overflow-hidden bg-[#031428] border border-slate-200 shrink-0">
                        <img 
                          src={posterPreview} 
                          alt="Banner Preview" 
                          className="w-full h-full object-cover" 
                        />
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[#031428]/80 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider">
                          Preview
                        </span>
                      </div>

                      <div className="flex-1 space-y-2 text-center sm:text-left">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200/80">
                          {editFormData.poster ? "New Image Ready" : "Current Event Poster"}
                        </span>
                        <p className="text-xs font-bold text-slate-800 truncate max-w-xs">
                          {editFormData.poster ? editFormData.poster.name : "Promotional Event Banner"}
                        </p>

                        <div className="relative inline-block pt-1">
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
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#031428] hover:bg-blue-900 text-white shadow-sm transition-all pointer-events-none"
                          >
                            <Camera size={14} className="text-amber-400" /> Change Poster Image
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative border-2 border-dashed border-blue-200 hover:border-blue-500 bg-white hover:bg-blue-50/30 rounded-2xl p-6 text-center cursor-pointer transition-all group">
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
                      <div className="w-12 h-12 rounded-2xl bg-[#031428] text-amber-400 flex items-center justify-center mx-auto mb-3 shadow-md group-hover:scale-105 transition-transform">
                        <Camera size={22} />
                      </div>
                      <span className="block text-sm font-bold text-slate-800">
                        Click or drag poster image here
                      </span>
                      <span className="inline-block mt-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                        PNG, JPG or WEBP • 16:9 recommended
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons & Footer */}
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
                    className="flex-1 inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#031428] via-[#092b52] to-[#031428] hover:bg-blue-900 text-white py-3.5 px-6 rounded-2xl text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-lg shadow-blue-950/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 size={17} className="text-amber-400" />
                    <span>{savingEdit ? "Saving Changes..." : "Save Event Changes"}</span>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-medium pt-1">
                  <ShieldCheck size={14} className="text-blue-600" />
                  <span>Changes update immediately across campus calendars and feeds</span>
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