
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Can, useAbility } from "@casl/react";
import {
  Pencil,
  Trash2,
  Loader2,
  Globe,
  Building2,
  AlertTriangle,
  X,
} from "lucide-react";

import TopNavbar from "../components/Dashboard/TopNavbar";
import SideNavbar from "../components/Dashboard/SideNavbar";
import { useAuth } from "../context/AuthContext";
import { toAnnouncementSubject } from "../rbac/ability";
import { getAnnouncementTheme } from "../utils/announcementTheme";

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
  const ability = useAbility();

  const token = auth?.accessToken;
  const canManageGlobalAnnouncements = ability.can("manageGlobal", "Announcement");
  const canManageClubAnnouncements = ability.can("manageClub", "Announcement");
  const canCreateAnnouncement =
    canManageGlobalAnnouncements || canManageClubAnnouncements;
  const canReadAnnouncements = ability.can("read", "Announcement");

  const [announcementList, setAnnouncementList] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editingStatus, setEditingStatus] = useState(null);

  const [updatingReadId, setUpdatingReadId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [activeSection, setActiveSection] = useState("global"); // "global" | "club"

  const [formData, setFormData] = useState({
    title: "",
    category: "General",
    description: "",
  });

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
  });

  const canTrackAnnouncementRead = (announcement) =>
    announcement?.status === "published" &&
    ability.can("trackRead", toAnnouncementSubject(announcement));

  // Count unread announcements governed by CASL trackRead rules.
  const unreadCount = announcementList.filter(
    (announcement) =>
      canTrackAnnouncementRead(announcement) && !announcement.isRead
  ).length;

  // LOAD ANNOUNCEMENTS
  const fetchAnnouncements = async () => {
    if (!token || !canReadAnnouncements) return;

    try {
      setIsLoading(true);
      setError("");

      // GLOBAL ANNOUNCEMENT MANAGER (Uni Admin)
      if (canManageGlobalAnnouncements) {
        const [universityResponse, viewerResponse] = await Promise.all([
          axios.get(UNIVERSITY_API, {
            headers: getHeaders(),
          }),
          axios.get(VIEWER_API, {
            headers: getHeaders(),
          }),
        ]);

        const globalAnnouncements = (
          universityResponse.data.announcements || []
        ).map((announcement) => ({
          ...announcement,
          club_name: announcement.club_name || "University",
        }));

        const allClubAnnouncements = (
          viewerResponse.data.announcements || []
        ).filter((announcement) => announcement.announcement_type === "club");

        setAnnouncementList([
          ...globalAnnouncements,
          ...allClubAnnouncements,
        ]);
      }

      // CLUB ANNOUNCEMENT MANAGER (Club Admin)
      else if (canManageClubAnnouncements) {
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
            }
          );
        });

        const ownClubName = clubResponse.data?.club_name || "Club";

        // Merge own club announcements (draft + published) with read status.
        ownClubAnnouncements.forEach((announcement) => {
          const existing = announcementMap.get(
            announcement.announcement_id
          );

          announcementMap.set(
            announcement.announcement_id,
            {
              ...announcement,
              club_name:
                announcement.club_name ||
                existing?.club_name ||
                ownClubName,
              isRead: existing?.isRead ?? false,
              readAt: existing?.readAt ?? null,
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

        setAnnouncementList(response.data.announcements || []);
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

    if (!canReadAnnouncements) {
      setIsLoading(false);
      setError("You do not have permission to view announcements.");
      return;
    }

    fetchAnnouncements();
  }, [
    token,
    authLoading,
    canManageGlobalAnnouncements,
    canManageClubAnnouncements,
    canReadAnnouncements,
  ]);

  // MARK ANNOUNCEMENT AS READ OR UNREAD
  const handleReadStatus = async (announcement) => {
    if (!canTrackAnnouncementRead(announcement) || updatingReadId) {
      return;
    }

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
    if (!ability.can("update", toAnnouncementSubject(announcement))) return;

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

      // GLOBAL ANNOUNCEMENT MANAGER (Uni Admin)
      if (canManageGlobalAnnouncements) {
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

      // CLUB ANNOUNCEMENT MANAGER (Club Admin)
      else if (canManageClubAnnouncements) {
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

      if (!editingId) {
        setActiveSection(canManageClubAnnouncements ? "club" : "global");
      }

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

  // OPEN DELETE CONFIRMATION MODAL
  const handleOpenDeleteModal = (announcement) => {
    if (!ability.can("delete", toAnnouncementSubject(announcement))) return;
    setError("");
    setDeleteTarget(announcement);
  };

  // CONFIRM DELETE ANNOUNCEMENT
  const handleConfirmDelete = async () => {
    if (!deleteTarget || !ability.can("delete", toAnnouncementSubject(deleteTarget))) {
      return;
    }

    const targetId = deleteTarget.announcement_id;

    try {
      setDeletingId(targetId);
      setError("");

      // Select the correct API according to CASL management permission.
      const deleteAPI = canManageGlobalAnnouncements
        ? UNIVERSITY_API
        : CLUB_API;

      await axios.delete(
        `${deleteAPI}/${targetId}`,
        {
          headers: getHeaders(),
        }
      );

      setDeleteTarget(null);
      toast.success("Announcement deleted successfully!");

      await fetchAnnouncements();
    } catch (err) {
      console.error("Delete announcement error:", err);

      const message =
        err.response?.data?.message ||
        "Failed to delete announcement.";
      setError(message);
      toast.error(message);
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

  const {
    globalAnnouncements,
    clubAnnouncements,
    groupedClubAnnouncements,
    globalUnreadCount,
    clubUnreadCount,
  } = useMemo(() => {
    const globals = [];
    const clubs = [];

    announcementList.forEach((announcement) => {
      if (announcement.announcement_type === "global") {
        globals.push(announcement);
      } else {
        clubs.push(announcement);
      }
    });

    const getTimestamp = (item) =>
      new Date(item.publishedAt || item.createdAt || 0).getTime();

    globals.sort((a, b) => getTimestamp(b) - getTimestamp(a));

    const clubMap = new Map();

    clubs.forEach((announcement) => {
      const clubName = announcement.club_name || "Unknown club";
      const clubKey = announcement.club_id || clubName;

      if (!clubMap.has(clubKey)) {
        clubMap.set(clubKey, {
          clubKey,
          clubId: announcement.club_id,
          clubName,
          announcements: [],
          unreadCount: 0,
        });
      }

      const group = clubMap.get(clubKey);
      group.announcements.push(announcement);

      if (canTrackAnnouncementRead(announcement) && !announcement.isRead) {
        group.unreadCount += 1;
      }
    });

    const grouped = Array.from(clubMap.values())
      .map((group) => {
        group.announcements.sort(
          (a, b) => getTimestamp(b) - getTimestamp(a)
        );
        return group;
      })
      .sort(
        (a, b) =>
          getTimestamp(b.announcements[0] || {}) -
          getTimestamp(a.announcements[0] || {})
      );

    const gUnread = globals.filter(
      (a) => canTrackAnnouncementRead(a) && !a.isRead
    ).length;

    const cUnread = clubs.filter(
      (a) => canTrackAnnouncementRead(a) && !a.isRead
    ).length;

    return {
      globalAnnouncements: globals,
      clubAnnouncements: clubs,
      groupedClubAnnouncements: grouped,
      globalUnreadCount: gUnread,
      clubUnreadCount: cUnread,
    };
  }, [announcementList, ability]);

  const renderAnnouncementCard = (announcement) => {
    const announcementSubject = toAnnouncementSubject(announcement);
    const isPublished = announcement.status === "published";

    const theme = getAnnouncementTheme(
      announcement.category,
      announcement.priority
    );
    const CategoryIcon = theme.Icon;

    return (
      <div
        key={announcement.announcement_id}
        className={`border rounded-xl p-5 flex items-start gap-4 hover:shadow-md transition-all relative group ${theme.cardClass}`}
      >
        {/* ICON */}
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${theme.iconBoxClass}`}
        >
          <CategoryIcon className="w-5 h-5" />
        </div>

        {/* ANNOUNCEMENT DETAILS */}
        <div className="flex-1 pr-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm md:text-base font-bold text-[#031428] leading-tight">
              {announcement.title}
            </h2>

            {/* READ / UNREAD BADGE */}
            {isPublished && (
              <Can I="trackRead" this={announcementSubject}>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    announcement.isRead
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {announcement.isRead ? "Read" : "Unread"}
                </span>
              </Can>
            )}
          </div>

          <p className="text-gray-600 text-xs sm:text-sm mt-1.5 leading-relaxed max-w-3xl">
            {announcement.description}
          </p>

          {/* CATEGORY AND SOURCE */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold ${theme.badgeClass}`}
            >
              <CategoryIcon className="w-3.5 h-3.5" />
              {announcement.category || theme.label}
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

          {announcement.status === "published" && (
            <p className="text-xs text-gray-400 mt-3">
              Published: {formatDate(announcement.publishedAt)}
            </p>
          )}

          {/* READ / UNREAD BUTTON */}
          {isPublished && (
            <Can I="trackRead" this={announcementSubject}>
              <button
                type="button"
                disabled={updatingReadId === announcement.announcement_id}
                onClick={() => handleReadStatus(announcement)}
                className={`mt-4 px-4 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  announcement.isRead
                    ? "bg-gray-100 hover:bg-gray-200 text-gray-700"
                    : "bg-blue-100 hover:bg-blue-200 text-blue-800"
                }`}
              >
                {updatingReadId === announcement.announcement_id
                  ? "Updating..."
                  : announcement.isRead
                    ? "Mark as Unread"
                    : "Mark as Read"}
              </button>
            </Can>
          )}
        </div>

        {/* EDIT AND DELETE BUTTONS */}
        <div className="flex items-center gap-2 shrink-0">
          <Can I="update" this={announcementSubject}>
            <button
              type="button"
              onClick={() => handleEdit(announcement)}
              title="Edit announcement"
              aria-label="Edit announcement"
              className="bg-blue-100 hover:bg-blue-200 text-blue-800 p-2 rounded-lg transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </Can>

          <Can I="delete" this={announcementSubject}>
            <button
              type="button"
              onClick={() => handleOpenDeleteModal(announcement)}
              disabled={deletingId === announcement.announcement_id}
              title="Delete announcement"
              aria-label="Delete announcement"
              className="bg-red-100 hover:bg-red-200 text-red-700 p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {deletingId === announcement.announcement_id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </Can>
        </div>
      </div>
    );
  };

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
                </div>

                {canCreateAnnouncement && (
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

              {/* TOGGLE SECTION: GLOBAL VS CLUB ANNOUNCEMENTS */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Announcement category switcher"
                  className="inline-flex items-center gap-1.5 bg-white border border-gray-200 p-1 rounded-2xl shadow-xs"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSection === "global"}
                    onClick={() => setActiveSection("global")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      activeSection === "global"
                        ? "bg-[#031428] text-white shadow-sm"
                        : "text-gray-600 hover:text-[#031428] hover:bg-slate-50"
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>Global Announcements</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        activeSection === "global"
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {globalAnnouncements.length}
                    </span>
                    {globalUnreadCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500 text-white">
                        {globalUnreadCount} new
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSection === "club"}
                    onClick={() => setActiveSection("club")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      activeSection === "club"
                        ? "bg-[#031428] text-white shadow-sm"
                        : "text-gray-600 hover:text-[#031428] hover:bg-slate-50"
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Club Announcements</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        activeSection === "club"
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {clubAnnouncements.length}
                    </span>
                    {clubUnreadCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500 text-white">
                        {clubUnreadCount} new
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* ANNOUNCEMENTS LIST */}
              <div className="flex flex-col gap-5 pt-1">
                {isLoading ? (
                  <p className="text-center text-gray-500 py-8">
                    Loading announcements...
                  </p>
                ) : activeSection === "global" ? (
                  /* GLOBAL ANNOUNCEMENT SECTION */
                  <section className="bg-white/80 border border-blue-100 rounded-2xl p-4 md:p-5 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-blue-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#031428] text-white flex items-center justify-center shrink-0">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="text-base md:text-lg font-bold text-[#031428]">
                            Global Announcements
                          </h2>
                          <p className="text-xs text-gray-500">
                            Published by University Administration
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                        {globalAnnouncements.length}{" "}
                        {globalAnnouncements.length === 1
                          ? "Announcement"
                          : "Announcements"}
                      </span>
                    </div>

                    {globalAnnouncements.length === 0 ? (
                      <div className="text-center py-10 bg-slate-50/70 rounded-xl border border-dashed border-blue-200">
                        <p className="text-gray-500 text-sm">
                          No global announcements found.
                        </p>
                        <Can I="createGlobal" a="Announcement">
                          <p className="text-gray-400 text-xs mt-1.5">
                            Click + Add Announcement to publish a university-wide announcement.
                          </p>
                        </Can>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3.5">
                        {globalAnnouncements.map(renderAnnouncementCard)}
                      </div>
                    )}
                  </section>
                ) : groupedClubAnnouncements.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-blue-100">
                    <p className="text-gray-500 text-sm">
                      No club announcements found.
                    </p>
                    {canManageClubAnnouncements ? (
                      <p className="text-gray-400 text-xs mt-1.5">
                        Click + Add Announcement to create an announcement for your club.
                      </p>
                    ) : (
                      <p className="text-gray-400 text-xs mt-1.5">
                        Published announcements from your joined clubs will appear here.
                      </p>
                    )}
                  </div>
                ) : (
                  /* EACH CLUB ANNOUNCEMENT SECTION WITH PUBLISHED CLUB NAME */
                  groupedClubAnnouncements.map((group) => (
                    <section
                      key={group.clubKey}
                      className="bg-white/80 border border-blue-100 rounded-2xl p-4 md:p-5 shadow-xs space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-blue-100">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h2 className="text-base md:text-lg font-bold text-[#031428]">
                              {group.clubName}
                            </h2>
                            <p className="text-xs text-gray-500">
                              Published by {group.clubName}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {group.unreadCount > 0 && (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                              {group.unreadCount} Unread
                            </span>
                          )}
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                            {group.announcements.length}{" "}
                            {group.announcements.length === 1
                              ? "Announcement"
                              : "Announcements"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3.5">
                        {group.announcements.map(renderAnnouncementCard)}
                      </div>
                    </section>
                  ))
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
                : canManageClubAnnouncements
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
                {canManageClubAnnouncements && editingStatus === "published" ? (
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
                        : canManageClubAnnouncements && editingId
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
      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-announcement-modal-title"
          className="fixed inset-0 bg-[#031428]/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="delete-announcement-modal-title"
                    className="text-lg font-bold text-[#031428]"
                  >
                    Delete Announcement
                  </h3>
                  <p className="text-xs text-gray-500">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={deletingId === deleteTarget.announcement_id}
                onClick={() => setDeleteTarget(null)}
                aria-label="Close delete confirmation"
                className="text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full w-8 h-8 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
              <p className="text-sm text-gray-700 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-bold text-[#031428]">
                  "{deleteTarget.title}"
                </span>
                ?
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                  {deleteTarget.announcement_type === "global"
                    ? "Global"
                    : deleteTarget.club_name || "Club"}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                    deleteTarget.status === "published"
                      ? "bg-green-100 text-green-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {deleteTarget.status}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingId === deleteTarget.announcement_id}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deletingId === deleteTarget.announcement_id}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deletingId === deleteTarget.announcement_id ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Announcements;
