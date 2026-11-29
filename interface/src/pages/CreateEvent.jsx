import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Camera, 
  ChevronDown,
  Plus,
  Trash2
} from 'lucide-react';

import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const CreateEvent = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();

  const [formData, setFormData] = useState({
    eventName: '',
    dateTime: '',
    location: '',
    capacity: 50,
    category: 'tech',
    type: 'register',
    club_id: 'CLB-0001',
    description: '',
    poster: null,
  });

  // Dynamic Custom Questions (Addons)
  const [customFields, setCustomFields] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFormData((prev) => ({ ...prev, poster: e.target.files[0] }));
    }
  };

  // Add new question
  const addCustomField = () => {
    setCustomFields([
      ...customFields,
      { label: '', fieldType: 'text', options: '', required: false }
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
    setSubmitting(true);

    try {
      const data = new FormData();
      data.append('title', formData.eventName);
      data.append('date', formData.dateTime);
      data.append('location', formData.location);
      data.append('capacity', formData.capacity);
      data.append('club_id', formData.club_id);
      data.append('type', formData.type);
      data.append('status', 'Ongoing');

      if (formData.poster) {
        data.append('poster', formData.poster);
      }

      // Format custom fields options (comma-separated string to array)
      const formattedFields = customFields.map((f) => ({
        label: f.label,
        fieldType: f.fieldType,
        required: f.required,
        options: f.options ? f.options.split(',').map((s) => s.trim()) : []
      }));

      data.append('custom_fields', JSON.stringify(formattedFields));

      const token = auth?.accessToken || localStorage.getItem('token');
      const res = await axios.post("http://localhost:4000/api/events/create", data, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        },
        withCredentials: true,
      });

      if (res.data.success) {
        toast.success("🎉 Event created successfully!");
        navigate("/events");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to create event. Ensure you have permission for this club.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EFEFEF] font-sans flex flex-col text-slate-800">
      {/* Top Bar */}
      <TopNavbar />

      {/* Main Content Area */}
      <div className="flex flex-1">
        {/* Sidebar */}
        <SideNavbar />

        {/* Event Form Card */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
            
            <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between">
              <div>
                <h2 className="text-2xl font-bold text-[#001220] pb-4 mb-6 border-b border-gray-200">
                  Create New Event
                </h2>

                <form onSubmit={handleSubmit} className="space-y-5">
                                   {/* Event Name & Organizing Club ID */}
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
                        Organizing Club ID *
                      </label>
                      <input
                        type="text"
                        name="club_id"
                        required
                        value={formData.club_id}
                        onChange={handleChange}
                        placeholder="CLB-0001"
                        className="w-full bg-[#E5E7EB] border-b-2 border-gray-600 px-4 py-3 rounded-t-md text-sm text-gray-800 font-mono font-bold focus:outline-none focus:bg-gray-200 transition-colors"
                      />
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
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none" size={18} />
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

                  {/* ========================================================
                      GOOGLE FORM-STYLE REGISTRATION BUILDER (ADDONS)
                  ======================================================== */}
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 md:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#001220]">Registration Questions (Addons)</h3>
                        <p className="text-[11px] text-gray-500">Standard: Name, Email, Address, Year are collected automatically.</p>
                      </div>
                      <button
                        type="button"
                        onClick={addCustomField}
                        className="inline-flex items-center gap-1.5 bg-[#001220] text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm"
                      >
                        <Plus size={14} /> Add Question
                      </button>
                    </div>

                    {/* Standard Questions Preview */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-medium text-gray-500">
                      <span className="bg-white border px-2.5 py-1 rounded text-center">✓ Full Name</span>
                      <span className="bg-white border px-2.5 py-1 rounded text-center">✓ Email</span>
                      <span className="bg-white border px-2.5 py-1 rounded text-center">✓ Address</span>
                      <span className="bg-white border px-2.5 py-1 rounded text-center">✓ Academic Year</span>
                    </div>

                    {/* Custom Admin Questions */}
                    {customFields.map((field, idx) => (
                      <div key={idx} className="bg-white border border-gray-200 p-3.5 rounded-lg space-y-2 shadow-sm">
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
                            className="text-red-500 hover:text-red-700 p-1"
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

                  {/* Poster Upload Box */}
                  <div>
                    <div className="border-2 border-dashed border-gray-400 rounded-xl p-5 text-center bg-gray-50/50 flex flex-col items-center justify-center space-y-2">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-600">
                        <Camera size={20} />
                      </div>
                      <div className="text-xs font-bold text-gray-700">Upload Event Poster</div>
                      <p className="text-[10px] text-gray-400">
                        JPG, PNG or WEBP formats.
                      </p>
                      <label className="mt-1 inline-block bg-white border border-gray-300 rounded-md px-3 py-1 text-[11px] font-semibold text-gray-700 shadow-sm cursor-pointer hover:bg-gray-50">
                        Browse File
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                      {formData.poster && (
                        <p className="text-xs text-emerald-600 font-medium mt-1">
                          Selected: {formData.poster.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#001220] text-white py-3 rounded-lg font-semibold text-sm hover:bg-slate-800 transition-colors shadow-md disabled:opacity-50"
                    >
                      {submitting ? "Publishing Event..." : "Publish Event"}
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
    </div>
  );
};

export default CreateEvent;