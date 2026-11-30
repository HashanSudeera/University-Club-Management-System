import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAbility } from '@casl/react';
import {
  Image as ImageIcon,
  ChevronDown,
  Plus,
  Trash2,
  Building2,
  Pencil,
} from 'lucide-react';

import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import ImageUploadModal from '../components/ImageUploadModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { toClubSubject } from '../rbac/ability.js';

const API_BASE_URL = 'http://localhost:4000';

const getPosterPreviewUrl = (path) => {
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

const getPosterPosition = (path) => {
  const match = String(path || '').match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  return match ? `${match[1]}% ${match[2]}%` : '50% 50%';
};

const CreateEvent = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { auth } = useAuth();
  const ability = useAbility();

  const token = auth?.accessToken || localStorage.getItem('token');
  const queryClubId = searchParams.get('clubId') || location.state?.club?.club_id || '';
  const isUniAdmin = ability.can('assign', 'ClubAdminAssignment');

  const [eligibleClubs, setEligibleClubs] = useState([]);
  const [loadingClubs, setLoadingClubs] = useState(true);
  const [showBannerModal, setShowBannerModal] = useState(false);

  const [formData, setFormData] = useState({
    eventName: '',
    dateTime: '',
    location: '',
    capacity: 50,
    type: 'register',
    club_id: queryClubId,
    description: '',
    poster_path: '',
  });

  // Dynamic Custom Questions (Addons)
  const [customFields, setCustomFields] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Automatically fetch and resolve the user's organizing club(s) via CASL
  useEffect(() => {
    let ignore = false;

    const loadEligibleClubs = async () => {
      try {
        setLoadingClubs(true);
        const requests = [];

        if (token) {
          requests.push(
            axios
              .get(`${API_BASE_URL}/api/clubs/my-clubs`, {
                headers: { Authorization: `Bearer ${token}` },
                withCredentials: true,
              })
              .catch(() => null)
          );
        } else {
          requests.push(Promise.resolve(null));
        }

        if (isUniAdmin) {
          requests.push(
            axios
              .get(`${API_BASE_URL}/api/clubs`, { params: { status: 'approved', limit: 50 } })
              .catch(() => null)
          );
        }

        const [myClubsRes, allClubsRes] = await Promise.all(requests);
        if (ignore) return;

        const pool = [
          ...(location.state?.club ? [location.state.club] : []),
          ...(myClubsRes?.data?.data || []),
          ...(allClubsRes?.data?.data || []),
        ];

        const uniqueById = new Map();
        pool.forEach((club) => {
          if (club && club.club_id && !uniqueById.has(club.club_id)) {
            uniqueById.set(club.club_id, club);
          }
        });

        const allowed = Array.from(uniqueById.values()).filter((club) =>
          ability.can('createEvent', toClubSubject(club))
        );

        setEligibleClubs(allowed);

        if (allowed.length > 0) {
          const matchedFromRoute = allowed.find(
            (c) => c.club_id === queryClubId || String(c._id) === String(queryClubId)
          );
          const resolvedClubId = matchedFromRoute
            ? matchedFromRoute.club_id
            : allowed[0].club_id;

          setFormData((prev) => ({
            ...prev,
            club_id: resolvedClubId,
          }));
        }
      } finally {
        if (!ignore) {
          setLoadingClubs(false);
        }
      }
    };

    loadEligibleClubs();
    return () => {
      ignore = true;
    };
  }, [ability, isUniAdmin, location.state, queryClubId, token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Add new question
  const addCustomField = () => {
    setCustomFields([
      ...customFields,
      { label: '', fieldType: 'text', options: '', required: false },
    ]);
  };

  // Remove question
  const removeCustomField = (index) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  // Update question
  const updateCustomField = (index, field, value) => {
    const updated = [...customFields];
    updated[index][field] = value;
    setCustomFields(updated);
  };

  // Submit form to backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.club_id?.trim()) {
      toast.error('Organizing Club ID is required.');
      return;
    }

    setSubmitting(true);

    try {
      const formattedFields = customFields.map((f) => ({
        label: f.label,
        fieldType: f.fieldType,
        required: f.required,
        options: f.options ? f.options.split(',').map((s) => s.trim()).filter(Boolean) : [],
      }));

      const payload = {
        title: formData.eventName.trim(),
        date: formData.dateTime,
        location: formData.location.trim(),
        capacity: Number(formData.capacity) || 50,
        club_id: formData.club_id.trim(),
        type: formData.type,
        status: 'Ongoing',
        description: formData.description,
        ...(formData.poster_path && { poster_path: formData.poster_path }),
        custom_fields: formattedFields,
      };

      const res = await axios.post(`${API_BASE_URL}/api/events/create`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        withCredentials: true,
      });

      if (res.data.success) {
        toast.success('Event created successfully!');
        navigate('/events');
      }
    } catch (err) {
      console.error(err);
      toast.error(
        err.response?.data?.message ||
          'Failed to create event. Ensure you have permission for this club.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedClub = eligibleClubs.find((c) => c.club_id === formData.club_id) || null;

  return (
    <div className="min-h-screen bg-[#EFEFEF] font-sans flex flex-col text-slate-800">
      <TopNavbar />

      <div className="flex flex-1">
        <SideNavbar />

        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
            <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between">
              <div>
                <h2 className="text-2xl font-bold text-[#001220] pb-4 mb-6 border-b border-gray-200">
                  Create New Event
                </h2>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Event Name & Automatic Organizing Club ID */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Event Name *
                      </label>
                      <input
                        type="text"
                        name="eventName"
                        required
                        value={formData.eventName}
                        onChange={handleChange}
                        placeholder="e.g. Annual Tech Symposium 2026"
                        className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-4 py-3 rounded-t-md text-sm focus:outline-none focus:bg-gray-200 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Organizing Club *
                      </label>
                      {loadingClubs ? (
                        <div className="w-full bg-[#E5E7EB] border-b-2 border-gray-400 px-3 py-3 rounded-t-md text-xs text-gray-500 font-semibold animate-pulse">
                          Detecting club...
                        </div>
                      ) : eligibleClubs.length > 1 ? (
                        <div className="relative">
                          <select
                            name="club_id"
                            required
                            value={formData.club_id}
                            onChange={handleChange}
                            className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-3 py-3 pr-8 rounded-t-md text-xs font-bold text-gray-800 appearance-none focus:outline-none focus:bg-gray-200 transition-colors cursor-pointer"
                          >
                            {eligibleClubs.map((club) => (
                              <option key={club._id || club.club_id} value={club.club_id}>
                                {club.club_name} ({club.club_id})
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none"
                            size={16}
                          />
                        </div>
                      ) : selectedClub ? (
                        <div
                          className="w-full bg-blue-50 border-b-2 border-[#001220] px-3 py-2.5 rounded-t-md flex items-center gap-2"
                          title={`${selectedClub.club_name} (${selectedClub.club_id})`}
                        >
                          <Building2 size={15} className="text-[#001220] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#001220] truncate leading-tight">
                              {selectedClub.club_name}
                            </p>
                            <p className="text-[10px] font-mono font-bold text-blue-700 leading-tight">
                              {selectedClub.club_id}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <input
                          type="text"
                          name="club_id"
                          required
                          value={formData.club_id}
                          onChange={handleChange}
                          placeholder="CLB-0001"
                          className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-4 py-3 rounded-t-md text-sm text-gray-800 font-mono font-bold focus:outline-none focus:bg-gray-200 transition-colors"
                        />
                      )}
                    </div>
                  </div>

                  {/* Date & Location */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Date & Time *
                      </label>
                      <input
                        type="datetime-local"
                        name="dateTime"
                        required
                        value={formData.dateTime}
                        onChange={handleChange}
                        className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-3 py-3 rounded-t-md text-sm text-gray-700 focus:outline-none focus:bg-gray-200 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Location *
                      </label>
                      <input
                        type="text"
                        name="location"
                        required
                        value={formData.location}
                        onChange={handleChange}
                        placeholder="e.g. Main Auditorium"
                        className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-4 py-3 rounded-t-md text-sm focus:outline-none focus:bg-gray-200 transition-colors"
                      />
                    </div>
                  </div>

                  {/* Capacity & Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Seat Capacity
                      </label>
                      <input
                        type="number"
                        name="capacity"
                        min="1"
                        value={formData.capacity}
                        onChange={handleChange}
                        className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-4 py-3 rounded-t-md text-sm focus:outline-none focus:bg-gray-200 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Registration Mode
                      </label>
                      <div className="relative">
                        <select
                          name="type"
                          value={formData.type}
                          onChange={handleChange}
                          className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-4 py-3 rounded-t-md text-sm text-gray-700 appearance-none focus:outline-none focus:bg-gray-200 transition-colors cursor-pointer"
                        >
                          <option value="register">Registration Required (Issue Pass)</option>
                          <option value="open">Open for All (Walk-in)</option>
                        </select>
                        <ChevronDown
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none"
                          size={18}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Description
                    </label>
                    <textarea
                      name="description"
                      rows={2}
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="Elaborate on the vision and itinerary for this event..."
                      className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 p-4 rounded-t-md text-sm placeholder-gray-500 focus:outline-none focus:bg-gray-200 transition-colors resize-none"
                    />
                  </div>

                  {/* Registration Questions (Addons) */}
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 md:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#001220]">
                          Registration Questions (Addons)
                        </h3>
                        <p className="text-[11px] text-gray-500">
                          Standard: Name, Email, Address, Year are collected automatically.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addCustomField}
                        className="inline-flex items-center gap-1.5 bg-[#001220] text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
                      >
                        <Plus size={14} /> Add Question
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-medium text-gray-500">
                      <span className="bg-white border px-2.5 py-1 rounded text-center">
                        ✓ Full Name
                      </span>
                      <span className="bg-white border px-2.5 py-1 rounded text-center">
                        ✓ Email
                      </span>
                      <span className="bg-white border px-2.5 py-1 rounded text-center">
                        ✓ Address
                      </span>
                      <span className="bg-white border px-2.5 py-1 rounded text-center">
                        ✓ Academic Year
                      </span>
                    </div>

                    {customFields.map((field, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-gray-200 p-3.5 rounded-lg space-y-2 shadow-sm"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Question Title (e.g. T-Shirt Size, Dietary Preference)"
                            value={field.label}
                            onChange={(e) => updateCustomField(idx, 'label', e.target.value)}
                            className="flex-1 bg-gray-100 border px-3 py-2 rounded text-xs focus:outline-none focus:bg-white"
                            required
                          />
                          <select
                            value={field.fieldType}
                            onChange={(e) => updateCustomField(idx, 'fieldType', e.target.value)}
                            className="bg-gray-100 border px-2.5 py-2 rounded text-xs"
                          >
                            <option value="text">Short Text</option>
                            <option value="select">Dropdown Choice</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeCustomField(idx)}
                            className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {field.fieldType === 'select' && (
                          <input
                            type="text"
                            placeholder="Options separated by commas (e.g. S, M, L, XL, XXL)"
                            value={field.options}
                            onChange={(e) => updateCustomField(idx, 'options', e.target.value)}
                            className="w-full bg-gray-50 border px-3 py-1.5 rounded text-xs focus:bg-white"
                            required
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Event Poster Picker (Full Resolution Preview via ImageUploadModal) */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Event Poster
                    </label>

                    {formData.poster_path ? (
                      <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-[#0b1b32]/5 flex items-center justify-center p-3 group">
                        <img
                          src={getPosterPreviewUrl(formData.poster_path)}
                          alt="Event Poster Preview"
                          style={{ objectPosition: getPosterPosition(formData.poster_path) }}
                          className="max-h-[420px] w-auto max-w-full object-contain rounded-lg shadow-xs"
                        />
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setShowBannerModal(true)}
                            className="inline-flex items-center gap-1.5 bg-white text-[#001220] px-3.5 py-2 rounded-lg text-xs font-bold shadow cursor-pointer hover:bg-gray-100"
                          >
                            <Pencil size={13} />
                            Change Poster
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, poster_path: '' }))}
                            className="inline-flex items-center gap-1.5 bg-red-600 text-white px-3.5 py-2 rounded-lg text-xs font-bold shadow cursor-pointer hover:bg-red-700"
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowBannerModal(true)}
                        className="w-full border-2 border-dashed border-gray-400 hover:border-[#001220] rounded-xl p-6 text-center bg-gray-50/70 hover:bg-blue-50/40 flex flex-col items-center justify-center space-y-2 transition-colors cursor-pointer"
                      >
                        <div className="w-11 h-11 bg-gray-200 rounded-full flex items-center justify-center text-[#001220]">
                          <ImageIcon size={20} />
                        </div>
                        <div className="text-xs font-bold text-[#001220]">
                          Upload or Link Event Poster
                        </div>
                        <p className="text-[11px] text-gray-500">
                          Full poster dimensions preserved — drag &amp; drop an image or paste a URL
                        </p>
                      </button>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#001220] text-white py-3 rounded-lg font-semibold text-sm hover:bg-slate-800 transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                    >
                      {submitting ? 'Publishing Event...' : 'Publish Event'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Side Branding */}
            <div className="lg:col-span-5 bg-[#001220] relative flex items-end p-12 overflow-hidden min-h-[250px] lg:min-h-full">
              <div className="absolute inset-0 opacity-10 pointer-events-none flex items-center justify-center">
                <div className="w-96 h-96 border-[16px] border-white rounded-full flex items-center justify-center">
                  <div className="w-64 h-64 border-[12px] border-white rounded-full" />
                </div>
              </div>

              <div className="relative z-10 text-left">
                <h2 className="text-4xl md:text-5xl font-black text-amber-200 leading-tight tracking-wide">
                  Start <br />
                  Something <br />
                  New
                </h2>
              </div>
            </div>
          </div>
        </main>
      </div>

      <ImageUploadModal
        isOpen={showBannerModal}
        onClose={() => setShowBannerModal(false)}
        title="Upload Event Poster"
        previewVariant="poster"
        initialImage={formData.poster_path}
        onSelectImage={(imageValue) =>
          setFormData((prev) => ({ ...prev, poster_path: imageValue }))
        }
      />
    </div>
  );
};

export default CreateEvent;
