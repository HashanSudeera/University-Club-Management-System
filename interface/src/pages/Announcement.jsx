
import React, { useEffect, useState } from "react";
import axios from "axios";

import TopNavbar from "../components/Dashboard/TopNavbar";
import SideNavbar from "../components/Dashboard/SideNavbar";
import { useAuth } from "../context/AuthContext";

const UNIVERSITY_API =
  "http://localhost:4000/api/universityadmin/announcements";

const CLUB_API =
  "http://localhost:4000/api/clubadmin/announcements";

const VIEWER_API =
  "http://localhost:4000/api/announcements/my-clubs";

const Announcements = () => {
  const { auth, loading: authLoading } = useAuth();

  const token = auth?.accessToken;
  const role = auth?.role || auth?.user?.role;

  const isUniversityAdmin = role === "Uni Admin";
  const isClubAdmin = role === "Club Admin";
  const isAdmin = isUniversityAdmin || isClubAdmin;

  const API_URL = isClubAdmin ? CLUB_API : UNIVERSITY_API;

  const [announcementList, setAnnouncementList] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editingStatus, setEditingStatus] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    category: "General",
    description: "",
  });

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
  });

  // Load announcements according to the logged-in user's role
  const fetchAnnouncements = async () => {
    if (!token || !role) return;

    try {
      setIsLoading(true);
      setError("");

      // University Admin: load global announcements, including drafts
      if (isUniversityAdmin) {
        const response = await axios.get(UNIVERSITY_API, {
          headers: getHeaders(),
        });

        const announcements = (
          response.data.announcements || []
        ).map((announcement) => ({
          ...announcement,
          canEdit: true,
        }));

        setAnnouncementList(announcements);
      }

      // Club Admin: load own club announcements and published announcements
      // from the viewer endpoint.
      else if (isClubAdmin) {
        const [clubResponse, viewerResponse] = await Promise.all([
          axios.get(CLUB_API, { headers: getHeaders() }),
          axios.get(VIEWER_API, { headers: getHeaders() }),
        ]);

        const ownClubAnnouncements =
          clubResponse.data.announcements || [];

        const viewerAnnouncements =
          viewerResponse.data.announcements || [];

        // Viewer announcements are read-only for Club Admins.
        const announcementMap = new Map();

        viewerAnnouncements.forEach((announcement) => {
          announcementMap.set(announcement.announcement_id, {
            ...announcement,
            canEdit: false,
          });
        });

        // Own club announcements can be edited by this Club Admin.
        ownClubAnnouncements.forEach((announcement) => {
          announcementMap.set(announcement.announcement_id, {
            ...announcement,
            canEdit: true,
          });
        });

        const combinedAnnouncements = Array.from(
          announcementMap.values()
        ).sort((a, b) => {
          const dateA = new Date(
            a.publishedAt || a.createdAt || 0
          ).getTime();

          const dateB = new Date(
            b.publishedAt || b.createdAt || 0
          ).getTime();

          return dateB - dateA;
        });

        setAnnouncementList(combinedAnnouncements);
      }

      // Students and ordinary club members: published announcements only.
      else {
        const response = await axios.get(VIEWER_API, {
          headers: getHeaders(),
        });

        const announcements = (
          response.data.announcements || []
        ).map((announcement) => ({
          ...announcement,
          canEdit: false,
        }));

        setAnnouncementList(announcements);
      }
    } catch (err) {
      console.error("Fetch announcements error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load announcements."
      );

      setAnnouncementList([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;

    if (!token) {
      setIsLoading(false);
      setError("Please log in to access announcements.");
      return;
    }

    if (!role) {
      setIsLoading(false);
      setError("Unable to identify your user role.");
      return;
    }

    fetchAnnouncements();
  }, [token, authLoading, role]);

  // Open empty form for creating an announcement
  const openCreateModal = () => {
    setEditingId(null);
    setEditingStatus(null);

    setFormData({
      title: "",
      category: "General",
      description: "",
    });

    setError("");
    setIsOpen(true);
  };

  // Open form with existing announcement data
  const handleEdit = (announcement) => {
    if (!announcement.canEdit) return;

    setEditingId(announcement.announcement_id);
    setEditingStatus(announcement.status);

    setFormData({
      title: announcement.title || "",
      category: announcement.category || "General",
      description: announcement.description || "",
    });

    setError("");
    setIsOpen(true);
  };

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create, update, or publish announcements
  const handleSubmit = async (status) => {
    if (!formData.title.trim() || !formData.description.trim()) {
      setError("Please enter both title and description.");
      return;
    }

    try {
      setIsSaving(true);
      setError("");

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
      };

      if (isUniversityAdmin) {
        // UNIVERSITY ADMIN: Global announcements

        const universityPayload = {
          ...payload,
          status,
        };

        if (editingId) {
          await axios.put(
            `${UNIVERSITY_API}/${editingId}`,
            universityPayload,
            { headers: getHeaders() }
          );
        } else {
          await axios.post(
            UNIVERSITY_API,
            universityPayload,
            { headers: getHeaders() }
          );
        }
      } else if (isClubAdmin) {
        // CLUB ADMIN: Own club announcements

        if (editingId) {
          await axios.put(
            `${CLUB_API}/${editingId}`,
            payload,
            { headers: getHeaders() }
          );

          // Publish only if the announcement is still a draft.
          if (
            status === "published" &&
            editingStatus !== "published"
          ) {
            await axios.patch(
              `${CLUB_API}/${editingId}/publish`,
              {},
              { headers: getHeaders() }
            );
          }
        } else {
          const response = await axios.post(
            CLUB_API,
            payload,
            { headers: getHeaders() }
          );

          // If Publish was selected, publish the newly created announcement.
          if (status === "published") {
            const newAnnouncementId =
              response.data.data.announcement_id;

            await axios.patch(
              `${CLUB_API}/${newAnnouncementId}/publish`,
              {},
              { headers: getHeaders() }
            );
          }
        }
      }

      setIsOpen(false);
      setEditingId(null);
      setEditingStatus(null);

      setFormData({
        title: "",
        category: "General",
        description: "",
      });

      await fetchAnnouncements();
    } catch (err) {
      console.error("Save announcement error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to save announcement."
      );
    } finally {
      setIsSaving(false);
    }
  };

  
  // Delete a published global announcement
  const handleDelete = async (announcement) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${announcement.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await axios.delete(
        `${UNIVERSITY_API}/${announcement.announcement_id}`,
        { headers: getHeaders() }
      );

      alert("Announcement deleted successfully!");

      await fetchAnnouncements();

    } catch (err) {
      console.error("Delete announcement error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to delete announcement."
      );
    }
  };


  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString();
  };

  const pageTitle = isUniversityAdmin
    ? "Announcements"
    : isClubAdmin
      ? "Announcements"
      : "Announcements";

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 lg:p-8 shadow-sm space-y-6">

              {/* Header */}
              <div className="flex justify-between items-center border-b-2 border-blue-900 pb-3">
                <h1 className="text-2xl md:text-3xl font-bold text-blue-950">
                  {pageTitle}
                </h1>

                {isAdmin && (
                  <button
                    onClick={openCreateModal}
                    className="bg-[#031428] hover:bg-slate-800 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors cursor-pointer shadow-sm"
                  >
                    + Add Announcement
                  </button>
                )}
              </div>

              {/* Error message */}
              {error && !isOpen && (
                <div className="bg-red-100 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
                  {error}
                </div>
              )}

              {/* Announcements List */}
              <div className="flex flex-col gap-4 pt-2">
                {isLoading ? (
                  <p className="text-center text-gray-500 py-8">
                    Loading announcements...
                  </p>
                ) : announcementList.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-blue-100">
                    <p className="text-gray-500">
                      No announcements found.
                    </p>

                    {isAdmin && (
                      <p className="text-gray-400 text-sm mt-2">
                        Click Add Announcement to create your first announcement.
                      </p>
                    )}
                  </div>
                ) : (
                  announcementList.map((announcement) => (
                    <div
                      key={announcement.announcement_id}
                      className="bg-white border border-blue-100 rounded-xl p-5 flex items-start gap-4 hover:shadow-md transition-shadow relative group"
                    >
                      {/* Icon */}
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-xl shadow-sm bg-amber-500/20 text-amber-600">
                        📢
                      </div>

                      {/* Announcement details */}
                      <div className="flex-1 pr-4">
                        <h2 className="text-sm md:text-base font-bold text-[#031428] leading-tight">
                          {announcement.title}
                        </h2>

                        <p className="text-gray-600 text-xs sm:text-sm mt-1.5 leading-relaxed max-w-3xl">
                          {announcement.description}
                        </p>

                        {/* Announcement category and source */}
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <span className="bg-[#f1f5f9] border border-gray-200 text-gray-700 px-3 py-1 rounded text-xs font-bold">
                            {announcement.category || "General"}
                          </span>

                          <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded text-xs font-bold">
                            {announcement.announcement_type === "global"
                              ? "University"
                              : announcement.club_name || "Club"}
                          </span>

                          <span
                            className={`px-3 py-1 rounded text-xs font-bold ${
                              announcement.status === "published"
                                ? "bg-green-100 text-green-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {announcement.status}
                          </span>
                        </div>

                        <p className="text-xs text-gray-400 mt-3">
                          Created: {formatDate(announcement.createdAt)}
                        </p>

                        {announcement.status === "published" && (
                          <p className="text-xs text-gray-400 mt-1">
                            Published: {formatDate(announcement.publishedAt)}
                          </p>
                        )}
                      </div>

                      
{/* Edit and Delete buttons */}
<div className="flex items-center gap-2 shrink-0">

  {announcement.canEdit && (
    <button
      onClick={() => handleEdit(announcement)}
      className="bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
    >
      Edit
    </button>
  )}

  {isUniversityAdmin &&
    announcement.announcement_type === "global" &&
    announcement.status === "published" && (
      <button
        onClick={() => handleDelete(announcement)}
        className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
      >
        Delete
      </button>
    )}

</div>

                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Create / Edit Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-[#031428]/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 md:p-8 relative">

            {/* Close button */}
            <button
              onClick={() => {
                setIsOpen(false);
                setError("");
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full w-8 h-8 flex items-center justify-center"
            >
              ✕
            </button>

            {/* Modal title */}
            <h2 className="text-xl md:text-2xl font-bold text-[#031428] mb-6">
              {editingId
                ? "Edit Announcement"
                : isClubAdmin
                  ? "New Club Announcement"
                  : "New Global Announcement"}
            </h2>

            <div className="flex flex-col gap-5">

              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Title
                </label>

                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter announcement title..."
                  className="w-full bg-[#f1f5f9] border border-transparent rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 focus:bg-white text-gray-800"
                />
              </div>

              {/* Category */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Category
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full bg-[#f1f5f9] border border-transparent rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 focus:bg-white text-gray-800"
                >
                  <option value="General">General</option>
                  <option value="Academic">Academic</option>
                  <option value="Events">Events</option>
                  <option value="Examinations">Examinations</option>
                  <option value="Sports">Sports</option>
                  <option value="Important">Important</option>
                </select>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Content
                </label>

                <textarea
                  name="description"
                  rows="5"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Provide full details of your announcement here..."
                  className="w-full bg-[#f1f5f9] border border-transparent rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 focus:bg-white text-gray-800 resize-none"
                />
              </div>

              {/* Modal error */}
              {error && (
                <div className="bg-red-100 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
                  {error}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-3 mt-2">
                {isClubAdmin && editingStatus === "published" ? (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSubmit("published")}
                    className="flex-1 bg-[#031428] hover:bg-slate-800 disabled:opacity-50 text-white font-medium text-sm py-3.5 rounded-xl transition-colors"
                  >
                    {isSaving ? "Saving..." : "Save Changes"}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSubmit("draft")}
                      className="flex-1 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-white font-medium text-sm py-3.5 rounded-xl transition-colors"
                    >
                      {isSaving
                        ? "Saving..."
                        : isClubAdmin && editingId
                          ? "Save Changes"
                          : "Save as Draft"}
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSubmit("published")}
                      className="flex-1 bg-[#031428] hover:bg-slate-800 disabled:opacity-50 text-white font-medium text-sm py-3.5 rounded-xl transition-colors"
                    >
                      {isSaving ? "Saving..." : "Publish"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  
};



export default Announcements;
