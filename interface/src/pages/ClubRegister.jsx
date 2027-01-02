import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import {
  UploadCloud,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Check,
  FileEdit,
  Palette,
  Send,
  ShieldCheck,
  Sparkles,
  Info,
} from "lucide-react";
import TopNavbar from "../components/Dashboard/TopNavbar";
import SideNavbar from "../components/Dashboard/SideNavbar";
import ImageUploadModal from "../components/ImageUploadModal";

const API_BASE_URL = "http://localhost:4000";

const getImageUrl = (path) => {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const getImagePosition = (path) => {
  const match = String(path || "").match(
    /#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/
  );
  return match ? `${match[1]}% ${match[2]}%` : "50% 50%";
};

function ClubRegister() {
  const { auth } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Club data passed from Dashboard when resubmitting a rejected club
  const existingClub = location.state?.club || null;
  const isEditMode = Boolean(existingClub?._id);

  const [formData, setFormData] = useState({
    club_name: existingClub?.club_name || "",
    category: existingClub?.category || "",
    description: existingClub?.description || "",
    logo_path: existingClub?.logo_path || "",
    banner_path: existingClub?.banner_path || "",
  });

  const [imageModalMode, setImageModalMode] = useState(null); // 'logo' | 'banner' | null
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!auth?.accessToken) {
      setError("Please login again.");
      return;
    }

    try {
      setLoading(true);

      const config = {
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
        },
        withCredentials: true,
      };

      const response = isEditMode
        ? await axios.patch(
            `${API_BASE_URL}/api/clubs/${existingClub._id}/resubmit`,
            formData,
            config
          )
        : await axios.post(`${API_BASE_URL}/api/clubs/`, formData, config);

      setMessage(response.data.message);

      if (isEditMode) {
        setTimeout(() => {
          navigate("/dashboard");
        }, 1500);
      } else {
        setFormData({
          club_name: "",
          category: "",
          description: "",
          logo_path: "",
          banner_path: "",
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Club registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const roadmapSteps = [
    {
      step: "01",
      title: isEditMode ? "Update Core Details" : "Club Identity",
      description: isEditMode
        ? "Refine your club name and category based on feedback."
        : "Choose a memorable name and select your club category.",
      icon: FileEdit,
      nodeHover:
        "group-hover:bg-sky-400 group-hover:border-sky-200 group-hover:text-[#0b1f3d] group-hover:shadow-sky-400/40",
      cardHover:
        "group-hover:border-sky-400/60 group-hover:bg-sky-400/10",
      titleHover: "group-hover:text-sky-300",
      dotColor: "bg-sky-400/70",
    },
    {
      step: "02",
      title: "Brand & Story",
      description:
        "Upload a crisp logo, cover banner, and describe your mission.",
      icon: Palette,
      nodeHover:
        "group-hover:bg-purple-400 group-hover:border-purple-200 group-hover:text-[#0b1f3d] group-hover:shadow-purple-400/40",
      cardHover:
        "group-hover:border-purple-400/60 group-hover:bg-purple-400/10",
      titleHover: "group-hover:text-purple-300",
      dotColor: "bg-purple-400/70",
    },
    {
      step: "03",
      title: isEditMode ? "Resubmit Request" : "Submit Application",
      description: isEditMode
        ? "Send your updated club profile back for verification."
        : "Submit your form to enter the official approval queue.",
      icon: Send,
      nodeHover:
        "group-hover:bg-[#f5d061] group-hover:border-amber-200 group-hover:text-[#0b1f3d] group-hover:shadow-amber-400/40",
      cardHover:
        "group-hover:border-[#f5d061]/60 group-hover:bg-[#f5d061]/10",
      titleHover: "group-hover:text-[#f5d061]",
      dotColor: "bg-[#f5d061]/70",
    },
    {
      step: "04",
      title: "University Admin Review",
      description:
        "Admins review your club details, branding, and compliance.",
      icon: ShieldCheck,
      nodeHover:
        "group-hover:bg-emerald-400 group-hover:border-emerald-200 group-hover:text-[#0b1f3d] group-hover:shadow-emerald-400/40",
      cardHover:
        "group-hover:border-emerald-400/60 group-hover:bg-emerald-400/10",
      titleHover: "group-hover:text-emerald-300",
      dotColor: "bg-emerald-400/70",
    },
    {
      step: "05",
      title: "Verified & Live",
      description:
        "Earn your verified badge, appear on Explore, and recruit members!",
      icon: Sparkles,
      nodeHover:
        "group-hover:bg-[#1D9BF0] group-hover:border-sky-200 group-hover:text-white group-hover:shadow-[#1D9BF0]/50",
      cardHover:
        "group-hover:border-[#1D9BF0]/60 group-hover:bg-[#1D9BF0]/10",
      titleHover: "group-hover:text-[#5cc0ff]",
      dotColor: "bg-[#1D9BF0]/80",
    },
  ];

  return (
    <div className="min-h-screen bg-blue-50 flex flex-col font-sans">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 flex flex-col overflow-y-auto">
          {/* Hero Header */}
          <div className="relative bg-[#0b1f3d] py-14 md:py-16 flex items-center justify-center overflow-hidden shrink-0">
            <h1 className="absolute text-[7rem] md:text-[11rem] font-black text-white/5 whitespace-nowrap tracking-widest select-none pointer-events-none">
              {isEditMode ? "Update Club" : "New Club"}
            </h1>

            <div className="relative z-10 text-center px-4">
              
              <h2 className="text-4xl md:text-6xl font-bold text-[#f5d061] tracking-wide">
                {isEditMode ? "Update Your Club" : "Build Your Legacy"}
              </h2>
            </div>
          </div>

          <div className="p-4 md:p-8 flex justify-center">
            <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
              {/* Left: Registration Form */}
              <div className="lg:col-span-2 bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-blue-100">
                <div className="border-b border-gray-100 pb-4 mb-6">
                  <h3 className="text-2xl font-bold text-[#0b1f3d]">
                    {isEditMode ? "Edit Club Details" : "Register New Club"}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {isEditMode
                      ? "Update your club profile and images, then resubmit for University Admin review."
                      : "Complete the details below to propose your new official university club."}
                  </p>
                </div>

                {isEditMode && existingClub?.rejectionFeedback && (
                  <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 text-red-900 p-4 rounded-xl mb-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-red-700 mb-1">
                      Changes Requested by University Admin
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {existingClub.rejectionFeedback}
                    </p>
                  </div>
                )}

                {message && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl mb-5 text-sm font-medium flex items-center gap-2">
                    <Check size={18} className="text-emerald-600 shrink-0" />
                    <span>{message}</span>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl mb-5 text-sm font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Club Name & Category */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Club Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="club_name"
                        value={formData.club_name}
                        onChange={handleChange}
                        required
                        className="w-full bg-[#f1f5f9] focus:bg-white border border-transparent focus:border-blue-500 rounded-xl p-3 text-sm text-gray-900 outline-none transition-all"
                        placeholder="Enter club name"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Club Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                        className="w-full bg-[#f1f5f9] focus:bg-white border border-transparent focus:border-blue-500 rounded-xl p-3 text-sm text-gray-900 outline-none transition-all cursor-pointer"
                      >
                        <option value="">Select a category</option>
                        <option value="Academic">Academic</option>
                        <option value="Sports & Biking">Sports & Biking</option>
                        <option value="Arts & Photography">
                          Arts & Photography
                        </option>
                        <option value="Cultural">Cultural</option>
                        <option value="Technical">Technical</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Club Description
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      rows="4"
                      placeholder="Describe your club's mission, activities, and who should join..."
                      className="w-full bg-[#f1f5f9] focus:bg-white border border-transparent focus:border-blue-500 rounded-xl p-3 text-sm text-gray-900 outline-none transition-all resize-none"
                    />
                  </div>

                  {/* Club Banner Upload */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Club Banner
                    </label>

                    {formData.banner_path ? (
                      <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-slate-100 h-44 group">
                        <img
                          src={getImageUrl(formData.banner_path)}
                          alt="Club Banner Preview"
                          style={{
                            objectPosition: getImagePosition(
                              formData.banner_path
                            ),
                          }}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-[#0b1f3d]/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => setImageModalMode("banner")}
                            className="inline-flex items-center gap-1.5 bg-white text-[#0b1f3d] hover:bg-[#f5d061] px-4 py-2 rounded-lg text-xs font-bold shadow cursor-pointer transition-colors"
                          >
                            <Pencil size={14} />
                            Change Banner
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                banner_path: "",
                              }))
                            }
                            className="inline-flex items-center gap-1.5 bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg text-xs font-bold shadow cursor-pointer transition-colors"
                          >
                            <Trash2 size={14} />
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setImageModalMode("banner")}
                        className="w-full h-36 rounded-xl border-2 border-dashed border-blue-200 hover:border-[#0b1f3d] bg-[#f8fafc] hover:bg-blue-50/60 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer group"
                      >
                        <div className="w-11 h-11 rounded-full bg-blue-100 group-hover:bg-[#0b1f3d] text-blue-700 group-hover:text-[#f5d061] flex items-center justify-center transition-colors">
                          <UploadCloud size={22} />
                        </div>
                        <span className="text-sm font-semibold text-[#0b1f3d]">
                          Upload Club Banner or Paste URL
                        </span>
                        <span className="text-xs text-gray-400">
                          Recommended wide image (PNG, JPG, WEBP up to 5MB)
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Club Logo Upload */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Club Logo
                    </label>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-gray-200 bg-[#f8fafc]">
                      <div className="w-20 h-20 rounded-full border-2 border-[#0b1f3d]/15 bg-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                        {formData.logo_path ? (
                          <img
                            src={getImageUrl(formData.logo_path)}
                            alt="Club Logo Preview"
                            style={{
                              objectPosition: getImagePosition(
                                formData.logo_path
                              ),
                            }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon size={28} className="text-slate-400" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#0b1f3d]">
                          {formData.logo_path
                            ? "Club logo selected"
                            : "Add your official club emblem"}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Square image looks best in the circular avatar frame.
                        </p>

                        <div className="flex flex-wrap items-center gap-2.5 mt-3">
                          <button
                            type="button"
                            onClick={() => setImageModalMode("logo")}
                            className="inline-flex items-center gap-1.5 bg-[#0b1f3d] hover:bg-blue-900 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                          >
                            <UploadCloud size={14} />
                            {formData.logo_path ? "Change Logo" : "Upload Logo"}
                          </button>

                          {formData.logo_path && (
                            <button
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  logo_path: "",
                                }))
                              }
                              className="inline-flex items-center gap-1.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                            >
                              <Trash2 size={14} />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-center pt-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center justify-center gap-2 bg-[#0b1f3d] hover:bg-blue-950 text-white px-10 py-3.5 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer active:scale-98"
                    >
                      <Send size={16} />
                      {loading
                        ? "Submitting..."
                        : isEditMode
                          ? "Resubmit for Approval"
                          : "Submit Registration"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right: Creative Registration Roadmap */}
              <aside className="rounded-2xl bg-gradient-to-b from-[#0b1f3d] via-[#10294f] to-[#081529] text-white p-6 shadow-xl border border-blue-900/60 lg:sticky lg:top-6 space-y-6">
                {/* Header */}
                <div className="border-b border-white/10 pb-4">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#f5d061]">
                    {isEditMode ? "Resubmission Roadmap" : "Club Roadmap"}
                  </span>

                  <h4 className="text-xl font-bold leading-snug mt-1">
                    {isEditMode ? "Path to Re-Approval" : "Registration Steps"}
                  </h4>
                  <p className="text-xs text-blue-200/80 mt-1">
                    Hover over each milestone to preview your journey from idea
                    to a verified club.
                  </p>
                </div>

                {/* Vertical Connected Roadmap Timeline */}
                <div className="relative pl-1">
                  {roadmapSteps.map((item, idx) => {
                    const StepIcon = item.icon;
                    const isLast = idx === roadmapSteps.length - 1;

                    return (
                      <div
                        key={item.step}
                        className="relative flex gap-4 pb-5 last:pb-0 group cursor-default"
                      >
                        {/* Vertical Connector Line */}
                        {!isLast && (
                          <div className="absolute left-[19px] top-10 bottom-0 w-0.5 rounded-full bg-gradient-to-b from-[#f5d061]/40 via-white/15 to-white/10 group-hover:from-[#f5d061] group-hover:to-sky-400/60 transition-all duration-300" />
                        )}

                        {/* Node Icon */}
                        <div className="relative shrink-0">
                          <span
                            className={`absolute -inset-1.5 rounded-full opacity-0 group-hover:opacity-100 blur-sm transition-opacity duration-300 ${item.dotColor}`}
                          />
                          <div
                            className={`relative w-10 h-10 rounded-full flex items-center justify-center border-2 bg-white/10 border-white/20 text-[#f5d061] shadow-md transition-all duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6 ${item.nodeHover}`}
                          >
                            <StepIcon size={17} />
                          </div>
                        </div>

                        {/* Milestone Content */}
                        <div
                          className={`flex-1 min-w-0 rounded-xl p-3.5 border border-white/10 bg-white/[0.04] transition-all duration-300 ease-out group-hover:translate-x-1.5 group-hover:shadow-lg ${item.cardHover}`}
                        >
                          <span className="text-[10px] font-bold tracking-widest text-blue-200/60 group-hover:text-white/90 transition-colors">
                            STEP {item.step}
                          </span>
                          <h5
                            className={`text-sm font-bold leading-tight text-white mt-0.5 transition-colors duration-300 ${item.titleHover}`}
                          >
                            {item.title}
                          </h5>
                          <p className="text-xs text-blue-100/75 group-hover:text-white/90 mt-1 leading-relaxed transition-colors duration-300">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Info Footer Card */}
                <div className="rounded-xl bg-white/[0.07] border border-white/15 p-3.5 flex items-start gap-2.5">
                  <Info size={16} className="text-[#f5d061] shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-100/85 leading-relaxed">
                    Once submitted, the University Admin reviews your request.
                    After approval, your club goes live with a{" "}
                    <span className="text-[#1D9BF0] font-bold">
                      Verified Badge
                    </span>{" "}
                    and appears on the Explore page.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>

      {/* Image Upload Modal for Club Banner & Club Logo */}
      <ImageUploadModal
        isOpen={Boolean(imageModalMode)}
        onClose={() => setImageModalMode(null)}
        title={
          imageModalMode === "logo" ? "Upload Club Logo" : "Upload Club Banner"
        }
        previewVariant={imageModalMode === "logo" ? "logo" : "banner"}
        initialImage={
          imageModalMode === "logo" ? formData.logo_path : formData.banner_path
        }
        onSelectImage={(selectedImg) => {
          if (imageModalMode === "logo") {
            setFormData((prev) => ({ ...prev, logo_path: selectedImg }));
          } else {
            setFormData((prev) => ({ ...prev, banner_path: selectedImg }));
          }
        }}
      />
    </div>
  );
}

export default ClubRegister;
