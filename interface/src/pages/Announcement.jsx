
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

const READ_API =
  "http://localhost:4000/api/announcements";

const Announcements = () => {
  const { auth, loading: authLoading } = useAuth();

  const token = auth?.accessToken;
  const role = auth?.role || auth?.user?.role;

  const isUniversityAdmin = role === "Uni Admin";
  const isClubAdmin = role === "Club Admin";
  const isAdmin = isUniversityAdmin || isClubAdmin;

  const [announcementList, setAnnouncementList] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editingStatus, setEditingStatus] = useState(null);

  const [updatingReadId, setUpdatingReadId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    category: "General",
    description: "",
  });

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
  });

  // Count unread announcements.
  // Club Admins count only global announcements.
  // University Admins do not use Read/Unread.
  const unreadCount = isUniversityAdmin
    ? 0
    : announcementList.filter((announcement) => {
        const canTrackReadStatus =
          !isClubAdmin ||
          announcement.announcement_type === "global";

        return (
          canTrackReadStatus &&
          announcement.status === "published" &&
          !announcement.isRead
        );
      }).length;

  // LOAD ANNOUNCEMENTS
  const fetchAnnouncements = async () => {
    if (!token || !role) return;

    try {
      setIsLoading(true);
      setError("");

      // UNIVERSITY ADMIN
      if (isUniversityAdmin) {
        const response = await axios.get(UNIVERSITY_API, {
          headers: getHeaders(),
        });

        const announcements =
          (response.data.announcements || []).map(
            (announcement) => ({
              ...announcement,
              canEdit: true,
              canDelete: true,
            })
          );

        setAnnouncementList(announcements);
      }

      // CLUB ADMIN
      else if (isClubAdmin) {
        const [clubResponse, viewerResponse] =
          await Promise.all([
            axios.get(CLUB_API, {
              headers: getHeaders(),
            }),
            axios.get(VIEWER_API, {
              headers: getHeaders(),
            }),
          ]);

        const ownClubAnnouncements =
          clubResponse.data.announcements || [];

        const viewerAnnouncements =
          viewerResponse.data.announcements || [];

        const announcementMap = new Map();

        // Viewer announcements contain read status.
        viewerAnnouncements.forEach((announcement) => {
          announcementMap.set(
            announcement.announcement_id,
            {
              ...announcement,
              canEdit: false,
              canDelete: false,
            }
          );
        });

        // Own club announcements can be edited and deleted.
        ownClubAnnouncements.forEach((announcement) => {
          const existing = announcementMap.get(
            announcement.announcement_id
          );

          announcementMap.set(
            announcement.announcement_id,
            {
              ...announcement,
              isRead: existing?.isRead ?? false,
              readAt: existing?.readAt ?? null,
              canEdit: true,
              canDelete: true,
            }
          );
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

      // CLUB MEMBERS / STUDENTS
      else {
        const response = await axios.get(VIEWER_API, {
          headers: getHeaders(),
        });

        const announcements =
          (response.data.announcements || []).map(
            (announcement) => ({
              ...announcement,
              canEdit: false,
              canDelete: false,
            })
          );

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

  // MARK ANNOUNCEMENT AS READ OR UNREAD
  const handleReadStatus = async (announcement) => {
    if (
      isUniversityAdmin ||
      (isClubAdmin &&
        announcement.announcement_type !== "global") ||
      updatingReadId
    ) {
      return;
    }

    if (announcement.status !== "published") return;

    const currentlyRead = Boolean(announcement.isRead);

    try {
      setUpdatingReadId(announcement.announcement_id);
      setError("");

      if (currentlyRead) {
        await axios.delete(
          `${READ_API}/${announcement.announcement_id}/read`,
          {
            headers: getHeaders(),
          }
        );
      } else {
        await axios.put(
          `${READ_API}/${announcement.announcement_id}/read`,
          {},
          {
            headers: getHeaders(),
          }
        );
      }

      setAnnouncementList((previous) =>
        previous.map((item) =>
          item.announcement_id ===
          announcement.announcement_id
            ? {
                ...item,
                isRead: !currentlyRead,
                readAt: currentlyRead ? null : new Date(),
              }
            : item
        )
      );
    } catch (err) {
      console.error("Update read status error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to update announcement read status."
      );
    } finally {
      setUpdatingReadId(null);
    }
  };

  // OPEN CREATE FORM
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

  // OPEN EDIT FORM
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

  // HANDLE FORM INPUT
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // CREATE, UPDATE OR PUBLISH
  const handleSubmit = async (status) => {
    if (
      !formData.title.trim() ||
      !formData.description.trim()
    ) {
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

      // UNIVERSITY ADMIN
      if (isUniversityAdmin) {
        const universityPayload = {
          ...payload,
          status,
        };

        if (editingId) {
          await axios.put(
            `${UNIVERSITY_API}/${editingId}`,
            universityPayload,
            {
              headers: getHeaders(),
            }
          );
        } else {
          await axios.post(
            UNIVERSITY_API,
            universityPayload,
            {
              headers: getHeaders(),
            }
          );
        }
      }

      // CLUB ADMIN
      else if (isClubAdmin) {
        if (editingId) {
          await axios.put(
            `${CLUB_API}/${editingId}`,
            payload,
            {
              headers: getHeaders(),
            }
          );

          // Publish if the announcement was a draft.
          if (
            status === "published" &&
            editingStatus !== "published"
          ) {
            await axios.patch(
              `${CLUB_API}/${editingId}/publish`,
              {},
              {
                headers: getHeaders(),
              }
            );
          }
        } else {
          const response = await axios.post(
            CLUB_API,
            payload,
            {
              headers: getHeaders(),
            }
          );

          if (status === "published") {
            const newAnnouncementId =
              response.data.data.announcement_id;

            await axios.patch(
              `${CLUB_API}/${newAnnouncementId}/publish`,
              {},
              {
                headers: getHeaders(),
              }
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

  // DELETE ANNOUNCEMENT
  const handleDelete = async (announcement) => {
    if (!announcement.canDelete) return;

    if (announcement.status !== "published") return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${announcement.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(announcement.announcement_id);
      setError("");

      // Select the correct API according to the role.
      const deleteAPI = isUniversityAdmin
        ? UNIVERSITY_API
        : CLUB_API;

      await axios.delete(
        `${deleteAPI}/${announcement.announcement_id}`,
        {
          headers: getHeaders(),
        }
      );

      alert("Announcement deleted successfully!");

      await fetchAnnouncements();
    } catch (err) {
      console.error("Delete announcement error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to delete announcement."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString();
  };

  const pageTitle = "Announcements";

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 lg:p-8 shadow-sm space-y-6">

              {/* HEADER */}
              <div className="flex justify-between items-center border-b-2 border-blue-900 pb-3">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-blue-950">
                    {pageTitle}
                  </h1>

                  {!isUniversityAdmin && (
                    <p className="text-sm text-gray-600 mt-2">
                      Unread announcements:{" "}
                      <span className="font-bold text-red-600">
                        {unreadCount}
                      </span>
                    </p>
                  )}
                </div>

                {isAdmin && (
                  <button
                    onClick={openCreateModal}
                    className="bg-[#031428] hover:bg-slate-800 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors cursor-pointer shadow-sm"
                  >
                    + Add Announcement
                  </button>
                )}
              </div>

              {/* ERROR MESSAGE */}
              {error && !isOpen && (
                <div className="bg-red-100 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
                  {error}
                </div>
              )}

              {/* ANNOUNCEMENTS LIST */}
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
                  announcementList.map((announcement) => {
                    const showReadStatus =
                      !isUniversityAdmin &&
                      announcement.status === "published" &&
                      (!isClubAdmin ||
                        announcement.announcement_type === "global");

                    const showDelete =
                      announcement.canDelete &&
                      announcement.status === "published" &&
                      (
                        (isUniversityAdmin &&
                          announcement.announcement_type === "global") ||
                        (isClubAdmin &&
                          announcement.announcement_type === "club")
                      );

                    return (
                      <div
                        key={announcement.announcement_id}
                        className="bg-white border border-blue-100 rounded-xl p-5 flex items-start gap-4 hover:shadow-md transition-shadow relative group"
                      >
                        {/* ICON */}
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-xl shadow-sm bg-amber-500/20 text-amber-600">
                          📢
                        </div>

                        {/* ANNOUNCEMENT DETAILS */}
                        <div className="flex-1 pr-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm md:text-base font-bold text-[#031428] leading-tight">
                              {announcement.title}
                            </h2>

                            {/* READ / UNREAD BADGE */}
                            {showReadStatus && (
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  announcement.isRead
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {announcement.isRead
                                  ? "Read"
                                  : "Unread"}
                              </span>
                            )}
                          </div>

                          <p className="text-gray-600 text-xs sm:text-sm mt-1.5 leading-relaxed max-w-3xl">
                            {announcement.description}
                          </p>

                          {/* CATEGORY AND SOURCE */}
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

                          {/* READ / UNREAD BUTTON */}
                          {showReadStatus && (
                            <button
                              type="button"
                              disabled={
                                updatingReadId ===
                                announcement.announcement_id
                              }
                              onClick={() =>
                                handleReadStatus(announcement)
                              }
                              className={`mt-4 px-4 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                announcement.isRead
                                  ? "bg-gray-100 hover:bg-gray-200 text-gray-700"
                                  : "bg-blue-100 hover:bg-blue-200 text-blue-800"
                              }`}
                            >
                              {updatingReadId ===
                              announcement.announcement_id
                                ? "Updating..."
                                : announcement.isRead
                                  ? "Mark as Unread"
                                  : "Mark as Read"}
                            </button>
                          )}
                        </div>

                        {/* EDIT AND DELETE BUTTONS */}
                        <div className="flex items-center gap-2 shrink-0">
                          {announcement.canEdit && (
                            <button
                              onClick={() => handleEdit(announcement)}
                              className="bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
                            >
                              Edit
                            </button>
                          )}

                          {showDelete && (
                            <button
                              onClick={() => handleDelete(announcement)}
                              disabled={
                                deletingId ===
                                announcement.announcement_id
                              }
                              className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                            >
                              {deletingId ===
                              announcement.announcement_id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* CREATE / EDIT MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-[#031428]/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 md:p-8 relative">

            {/* CLOSE BUTTON */}
            <button
              onClick={() => {
                setIsOpen(false);
                setError("");
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full w-8 h-8 flex items-center justify-center"
            >
              ✕
            </button>

            {/* MODAL TITLE */}
            <h2 className="text-xl md:text-2xl font-bold text-[#031428] mb-6">
              {editingId
                ? "Edit Announcement"
                : isClubAdmin
                  ? "New Club Announcement"
                  : "New Global Announcement"}
            </h2>

            <div className="flex flex-col gap-5">

              {/* TITLE */}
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

              {/* CATEGORY */}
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

              {/* DESCRIPTION */}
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

              {/* MODAL ERROR */}
              {error && (
                <div className="bg-red-100 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
                  {error}
                </div>
              )}

              {/* ACTION BUTTONS */}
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
