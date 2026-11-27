import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import axios from 'axios';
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
  GraduationCap
} from 'lucide-react';

import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();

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

  // Check if current logged-in user is the creator Club Admin
  const isCreatorAdmin = auth?.role === 'Club Admin' && 
    (!event?.createdBy || event?.createdBy === auth?.user?._id || event?.createdBy?._id === auth?.user?._id);

  // Fetch event details
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await axios.get(`http://localhost:4000/api/events/${id}`, {
          withCredentials: true,
        });
        setEvent(res.data.data);
        setEditingCustomFields(res.data.data.custom_fields || []);
      } catch (err) {
        setError("Failed to load event details");
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [id]);

  // Pre-fill user profile info when modal opens
  useEffect(() => {
    if (auth?.user) {
      setFormAddons((prev) => ({
        ...prev,
        fullName: `${auth.user.firstName || ''} ${auth.user.lastName || ''}`.trim(),
        email: auth.user.email || '',
        address: auth.user.address || '',
        academicYear: auth.user.academicYear || '1st Year',
      }));
    }
  }, [auth]);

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
          withCredentials: true,
        }
      );

      setRegistered(true);
      setTicket(res.data.data.ticket_path);
      setShowFormModal(false);
      toast.success("🎉 Registration confirmed! Your pass is ready.");
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed";
      toast.error(msg);
    } finally {
      setRegistering(false);
    }
  };

  // Admin: Save Form Custom Questions to Event
  const handleSaveCustomQuestions = async () => {
    setSavingFields(true);
    try {
      const res = await axios.put(
        `http://localhost:4000/api/events/${id}`,
        { custom_fields: editingCustomFields },
        {
          headers: { Authorization: `Bearer ${auth?.accessToken}` },
          withCredentials: true,
        }
      );

      setEvent(res.data.data);
      setShowAdminBuilderModal(false);
      toast.success("Registration form questions saved!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save questions");
    } finally {
      setSavingFields(false);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-3xl mx-auto space-y-4">

            {/* Back Button */}
            <button
              onClick={() => navigate('/events')}
              className="flex items-center gap-2 text-blue-900 font-semibold text-sm hover:underline"
            >
              <ArrowLeft size={16} /> Back to Events
            </button>

            {loading && <p className="text-center text-gray-500 py-12 font-medium">Loading event details...</p>}
            {error && <p className="text-center text-red-500 py-12 font-medium">{error}</p>}

            {event && (
              <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">

                {/* Banner */}
                <div className="h-56 bg-[#031428] flex items-center justify-center overflow-hidden relative">
                  {event.poster_path ? (
                    <img
                      src={`http://localhost:4000${event.poster_path}`}
                      alt={event.title}
                      onError={(e) => { e.target.style.display = 'none'; }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-amber-200 text-6xl font-black opacity-20">EVT</span>
                  )}

                  <div className="absolute top-4 right-4 flex gap-2">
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
                      <span className="text-xs font-medium">{new Date(event.date).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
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
                      CREATOR CLUB ADMIN ACTIONS (EXCLUSIVE TO THIS ADMIN)
                  ======================================================== */}
                  {isCreatorAdmin && (
                    <div className="pt-3 pb-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-blue-50/40 p-4 rounded-xl border">
                      <div className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                        <Sparkles size={14} className="text-amber-500" />
                        <span>Event Manager Controls</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Customize Questions Button */}
                        <button
                          onClick={() => setShowAdminBuilderModal(true)}
                          className="inline-flex items-center gap-1.5 bg-white text-gray-700 border border-gray-200 px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-gray-50 transition-all shadow-sm"
                        >
                          <Settings size={14} className="text-blue-600" />
                          Customize Form Questions ({event.custom_fields?.length || 0})
                        </button>

                        {/* View Participants Button */}
                        <button
                          onClick={() => navigate(`/events/${id}/participants`)}
                          className="inline-flex items-center gap-1.5 bg-[#031428] text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-blue-900 transition-all shadow-sm"
                        >
                          <Users size={14} className="text-amber-300" />
                          View Attendee Roster ({event.participants?.length || 0})
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Register Button: Opens Registration Form */}
                  {(auth?.role === 'Club Member' || auth?.role === 'Club Admin') && event.type === 'register' && !registered && (
                    <div className="pt-2">
                      <button
                        onClick={() => setShowFormModal(true)}
                        className="w-full bg-[#031428] text-white py-3.5 rounded-xl font-bold text-sm hover:bg-blue-900 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                      >
                        <ClipboardCheck size={18} />
                        Register for this Event
                      </button>
                    </div>
                  )}

                  {/* Success State with Pass & Download Button */}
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
                            <a
                              href={`http://localhost:4000${ticket}`}
                              download={`Pass-${event.title}.png`}
                              className="inline-flex items-center gap-2 bg-[#031428] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-colors shadow-sm"
                            >
                              <Download size={15} /> Download Ticket Pass
                            </a>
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
          1. GOOGLE FORM-STYLE REGISTRATION MODAL (STUDENT VIEW)
      ======================================================== */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 my-8">
            
            {/* Header Banner */}
            <div className="bg-[#031428] text-white p-6 relative">
              <button 
                onClick={() => setShowFormModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white p-1"
              >
                <X size={20} />
              </button>
              <div className="flex items-center gap-2.5 text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">
                <ClipboardCheck size={16} /> Official Event Registration
              </div>
              <h2 className="text-xl font-bold">{event?.title}</h2>
              <p className="text-xs text-gray-300 mt-1">Complete your registration details below to receive your digital pass.</p>
            </div>

            {/* Form Body */}
            <form onSubmit={handleRegisterSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              
              {/* SECTION: Personal Details */}
              <div className="space-y-3.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 border-b pb-1.5 flex items-center gap-1.5">
                  <User size={14} className="text-blue-600" /> Student Profile
                </h3>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAddons.fullName}
                    onChange={(e) => setFormAddons({ ...formAddons, fullName: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Student Email
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      disabled
                      value={formAddons.email}
                      className="w-full bg-gray-100 border border-gray-200 rounded-lg pl-9 pr-3.5 py-2.5 text-sm text-gray-500 cursor-not-allowed font-medium"
                    />
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      City / Address *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Colombo"
                      value={formAddons.address}
                      onChange={(e) => setFormAddons({ ...formAddons, address: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Academic Year *
                    </label>
                    <select
                      required
                      value={formAddons.academicYear}
                      onChange={(e) => setFormAddons({ ...formAddons, academicYear: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-blue-600 cursor-pointer font-medium"
                    >
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION: Custom Event Preferences (Addons) */}
              {event?.custom_fields && event.custom_fields.length > 0 && (
                <div className="space-y-3.5 pt-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 border-b pb-1.5 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-amber-500" /> Event Preferences
                  </h3>

                  {event.custom_fields.map((field, idx) => (
                    <div key={idx}>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                        {field.label} {field.required && <span className="text-red-500">*</span>}
                      </label>

                      {field.fieldType === 'select' ? (
                        <select
                          required={field.required}
                          value={formAddons[field.label] || ''}
                          onChange={(e) => setFormAddons({ ...formAddons, [field.label]: e.target.value })}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-blue-600 cursor-pointer font-medium"
                        >
                          <option value="">Select an option</option>
                          {field.options && field.options.map((opt, oIdx) => (
                            <option key={oIdx} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          required={field.required}
                          placeholder={`Enter ${field.label}`}
                          value={formAddons[field.label] || ''}
                          onChange={(e) => setFormAddons({ ...formAddons, [field.label]: e.target.value })}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registering}
                  className="flex-1 bg-[#031428] text-white py-3 rounded-xl text-xs font-bold hover:bg-blue-900 transition-all shadow-sm disabled:opacity-50"
                >
                  {registering ? "Confirming Pass..." : "Confirm & Get Pass"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          2. CREATOR ADMIN QUESTION BUILDER MODAL (EXCLUSIVE)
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
                className="text-gray-400 hover:text-gray-600 p-1"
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
                        className="text-red-500 hover:text-red-700 p-1"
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
                className="w-full py-2.5 border-2 border-dashed border-blue-200 hover:border-blue-400 bg-blue-50/50 hover:bg-blue-50 text-blue-900 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <Plus size={14} /> Add New Question
              </button>
            </div>

            {/* Footer Buttons */}
            <div className="pt-3 border-t flex gap-3">
              <button
                type="button"
                onClick={() => setShowAdminBuilderModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCustomQuestions}
                disabled={savingFields}
                className="flex-1 bg-[#031428] text-white py-2.5 rounded-xl text-xs font-bold hover:bg-blue-900 transition-colors disabled:opacity-50"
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