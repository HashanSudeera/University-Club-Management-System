import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Info,
  RefreshCw,
  X,
  Image as ImageIcon,
  Check,
  Trash2,
  Eye,
  EyeOff,
  Search,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";

import TopNavbar from "../../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../../components/Dashboard/SideNavbar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import api, { authConfig } from "../../services/api.js";

const ClubAdminRequests = () => {
  const { auth } = useAuth();
  const accessToken = auth?.accessToken;

  const [activeTab, setActiveTab] = useState("requests"); // 'requests' | 'clubs'
  const [requests, setRequests] = useState([]);
  const [allClubs, setAllClubs] = useState([]);
  const [clubSearch, setClubSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [clubsLoading, setClubsLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedClub, setSelectedClub] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // null | 'approve' | 'reject'
  const [rejectionFeedback, setRejectionFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [clubToDelete, setClubToDelete] = useState(null);
  const [togglingClubId, setTogglingClubId] = useState(null);
  const [deletingClub, setDeletingClub] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });

  const showToast = useCallback((message, type = "success") => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 3000);
  }, []);

  // Fetch pending club requests
  const fetchRequests = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      setError("Please log in as University Admin.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/api/admin/club-requests",
        authConfig(accessToken)
      );

      setRequests(response.data?.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load pending club requests."
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  // Fetch all clubs for visibility & deletion management
  const fetchAllClubs = useCallback(async () => {
    if (!accessToken) {
      setClubsLoading(false);
      return;
    }

    try {
      setClubsLoading(true);
      setError("");

      const response = await api.get(
        "/api/admin/clubs",
        authConfig(accessToken)
      );

      setAllClubs(response.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load clubs.");
    } finally {
      setClubsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      if (!accessToken) {
        if (active) {
          setLoading(false);
          setError("Please log in as University Admin.");
        }
        return;
      }

      try {
        if (active) {
          setLoading(true);
          setClubsLoading(true);
          setError("");
        }

        const [reqRes, clubsRes] = await Promise.all([
          api.get("/api/admin/club-requests", authConfig(accessToken)),
          api.get("/api/admin/clubs", authConfig(accessToken)),
        ]);

        if (active) {
          setRequests(reqRes.data?.data || []);
          setAllClubs(clubsRes.data?.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load club administration data."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
          setClubsLoading(false);
        }
      }
    };

    loadInitial();
    return () => {
      active = false;
    };
  }, [accessToken]);

  const handleRefresh = () => {
    fetchRequests();
    fetchAllClubs();
  };

  // View club details
  const handleViewDetails = async (clubMongoId) => {
    try {
      setDetailsLoading(true);
      setSelectedClub(null);

      const response = await api.get(
        `/api/admin/club-requests/${clubMongoId}`,
        authConfig(accessToken)
      );

      setSelectedClub(response.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load club details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const openConfirmModal = (action) => {
    setConfirmAction(action);
    setRejectionFeedback("");
    setFeedbackError("");
  };

  const closeConfirmModal = () => {
    if (actionLoading) return;
    setConfirmAction(null);
    setRejectionFeedback("");
    setFeedbackError("");
  };

  // Close confirmation modal on Escape key
  useEffect(() => {
    if (!confirmAction) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !actionLoading) {
        setConfirmAction(null);
        setRejectionFeedback("");
        setFeedbackError("");
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmAction, actionLoading]);

  // Approve or Reject club request via custom modal
  const handleConfirmClubAction = async (e) => {
    if (e) e.preventDefault();
    if (!selectedClub || !confirmAction) return;

    const action = confirmAction;
    const actionText = action === "approve" ? "approve" : "reject";
    const trimmedFeedback = rejectionFeedback.trim();

    if (action === "reject" && !trimmedFeedback) {
      setFeedbackError(
        "Please enter feedback explaining what changes are needed for approval."
      );
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setFeedbackError("");

      await api.patch(
        `/api/admin/club-requests/${selectedClub._id}/${action}`,
        action === "reject" ? { feedback: trimmedFeedback } : {},
        authConfig(accessToken)
      );

      const clubName = selectedClub.club_name;
      setConfirmAction(null);
      setRejectionFeedback("");
      setSelectedClub(null);

      showToast(
        action === "approve"
          ? `${clubName} has been approved successfully!`
          : `${clubName} has been rejected with feedback sent to the Club Admin.`,
        action === "approve" ? "success" : "error"
      );

      await Promise.all([fetchRequests(), fetchAllClubs()]);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        `Unable to ${actionText} this club request.`;
      if (action === "reject") {
        setFeedbackError(msg);
      } else {
        setError(msg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle club visibility (Visible <-> Hidden)
  const handleToggleVisibility = async (club) => {
    try {
      setTogglingClubId(club._id);
      setError("");

      const nextVisible = club.isVisible === false;
      const response = await api.patch(
        `/api/admin/clubs/${club._id}/visibility`,
        { isVisible: nextVisible },
        authConfig(accessToken)
      );

      const updated = response.data?.data;
      setAllClubs((prev) =>
        prev.map((c) =>
          c._id === club._id
            ? { ...c, isVisible: updated?.isVisible ?? nextVisible }
            : c
        )
      );

      showToast(
        response.data?.message ||
          (nextVisible
            ? `${club.club_name} is now visible.`
            : `${club.club_name} is now hidden.`),
        "success"
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update club visibility."
      );
    } finally {
      setTogglingClubId(null);
    }
  };

  // Permanently delete club
  const handleConfirmDeleteClub = async () => {
    if (!clubToDelete) return;

    try {
      setDeletingClub(true);
      setError("");

      const response = await api.delete(
        `/api/admin/clubs/${clubToDelete._id}`,
        authConfig(accessToken)
      );

      const deletedName = clubToDelete.club_name;
      setAllClubs((prev) => prev.filter((c) => c._id !== clubToDelete._id));
      setRequests((prev) => prev.filter((c) => c._id !== clubToDelete._id));
      setClubToDelete(null);

      showToast(
        response.data?.message || `${deletedName} has been deleted.`,
        "success"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete club.");
    } finally {
      setDeletingClub(false);
    }
  };

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    if (!q) return allClubs;
    return allClubs.filter(
      (club) =>
        (club.club_name || "").toLowerCase().includes(q) ||
        (club.category || "").toLowerCase().includes(q) ||
        (club.club_id || "").toLowerCase().includes(q)
    );
  }, [allClubs, clubSearch]);

  // Get admin name
  const adminName = (user) => {
    if (!user) return "Unknown Club Admin";
    return (
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.email ||
      "Club Admin"
    );
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      {/* Success / Error Notification */}
      {notification.show && (
        <div
          className={`fixed top-20 right-5 z-200 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl text-white transition-all duration-300 ${
            notification.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {notification.type === "success" ? (
            <Check size={22} />
          ) : (
            <X size={22} />
          )}

          <p className="font-semibold text-sm">{notification.message}</p>

          <button
            onClick={() =>
              setNotification({ show: false, message: "", type: "" })
            }
            className="ml-2 hover:opacity-70 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
      )}
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-[#1e293b] pb-3 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0f172a] tracking-tight">
                  {activeTab === "requests"
                    ? "Club Approval Requests"
                    : "Manage All Clubs"}
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  {activeTab === "requests"
                    ? "Review clubs submitted by Club Admins."
                    : "Control club visibility on Explore & Rankings or permanently delete clubs."}
                </p>
              </div>

              <button
                onClick={handleRefresh}
                disabled={loading || clubsLoading}
                className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#0f172a] hover:text-blue-700 bg-white border border-slate-200 rounded-lg px-4 py-2 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  size={16}
                  className={loading || clubsLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <button
                type="button"
                onClick={() => setActiveTab("requests")}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
                  activeTab === "requests"
                    ? "bg-[#0b192c] text-white shadow-sm"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                Pending Requests
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    activeTab === "requests"
                      ? "bg-[#f0c05a] text-[#0b192c]"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {requests.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("clubs")}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
                  activeTab === "clubs"
                    ? "bg-[#0b192c] text-white shadow-sm"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                Manage All Clubs
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    activeTab === "clubs"
                      ? "bg-[#f0c05a] text-[#0b192c]"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {allClubs.length}
                </span>
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {activeTab === "requests" ? (
              <>
                {/* Requests Table */}
                <div className="bg-[#b4c3d4]/60 p-3 rounded-2xl border border-slate-300/80">
                  <div className="hidden md:flex bg-[#0b192c] text-white rounded-xl px-6 py-3.5 items-center justify-between text-sm font-bold shadow-sm mb-3">
                    <div className="w-[28%]">Club Name</div>
                    <div className="w-[24%]">Club Admin</div>
                    <div className="w-[25%]">Category</div>
                    <div className="w-[15%]">Submitted</div>
                    <div className="w-[8%] text-right">View</div>
                  </div>

                  {loading ? (
                    <div className="p-10 text-center text-slate-700 font-medium">
                      Loading pending requests...
                    </div>
                  ) : requests.length === 0 ? (
                    <div className="p-10 text-center text-slate-700 font-medium">
                      No pending club requests.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {requests.map((club) => (
                        <div
                          key={club._id}
                          className="bg-white hover:bg-slate-50 transition-colors rounded-xl px-5 md:px-6 py-4 flex flex-col md:flex-row md:items-center gap-3 text-sm text-[#0f172a] shadow-sm"
                        >
                          <div className="md:w-[28%]">
                            <p className="font-bold">{club.club_name}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {club.club_id}
                            </p>
                          </div>

                          <div className="md:w-[24%]">
                            <p className="font-semibold">
                              {adminName(club.createdBy)}
                            </p>
                            <p className="text-xs text-gray-500">
                              {club.createdBy?.email || "Email not available"}
                            </p>
                          </div>

                          <div className="md:w-[25%] text-gray-700">
                            {club.category}
                          </div>

                          <div className="md:w-[15%] text-gray-600">
                            {club.createdAt
                              ? new Date(club.createdAt).toLocaleDateString()
                              : "—"}
                          </div>

                          <div className="md:w-[8%] flex md:justify-end">
                            <button
                              onClick={() => handleViewDetails(club._id)}
                              className="inline-flex items-center gap-2 rounded-lg bg-[#0b192c] text-white px-3 py-2 hover:bg-blue-900 transition-colors cursor-pointer"
                              title="View club details"
                            >
                              <Info size={17} />
                              <span className="md:hidden">View details</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-500 mt-4">
                  Review each club request before approving or rejecting it.
                </p>
              </>
            ) : (
              <>
                {/* Search Bar */}
                <div className="relative mb-4 max-w-md">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={clubSearch}
                    onChange={(e) => setClubSearch(e.target.value)}
                    placeholder="Search clubs by name, ID, or category..."
                    className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-blue-500 shadow-xs"
                  />
                </div>

                {/* All Clubs Management Table */}
                <div className="bg-[#b4c3d4]/60 p-3 rounded-2xl border border-slate-300/80">
                  <div className="hidden md:flex bg-[#0b192c] text-white rounded-xl px-6 py-3.5 items-center justify-between text-sm font-bold shadow-sm mb-3">
                    <div className="w-[26%]">Club</div>
                    <div className="w-[15%]">Category</div>
                    <div className="w-[13%]">Status</div>
                    <div className="w-[18%]">Visibility</div>
                    <div className="w-[28%] text-right">Actions</div>
                  </div>

                  {clubsLoading ? (
                    <div className="p-10 text-center text-slate-700 font-medium">
                      Loading clubs...
                    </div>
                  ) : filteredClubs.length === 0 ? (
                    <div className="p-10 text-center text-slate-700 font-medium">
                      No clubs found.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredClubs.map((club) => {
                        const isVisible = club.isVisible !== false;
                        const isToggling = togglingClubId === club._id;

                        return (
                          <div
                            key={club._id}
                            className={`rounded-xl px-5 md:px-6 py-4 flex flex-col md:flex-row md:items-center gap-3 text-sm text-[#0f172a] shadow-sm transition-colors ${
                              isVisible
                                ? "bg-white hover:bg-slate-50"
                                : "bg-amber-50/70 border border-amber-200 hover:bg-amber-50"
                            }`}
                          >
                            <div className="md:w-[26%] min-w-0">
                              <p className="font-bold truncate">
                                {club.club_name}
                              </p>
                              <p className="text-xs text-gray-500 mt-0.5 truncate">
                                {club.club_id} · {adminName(club.createdBy)}
                              </p>
                            </div>

                            <div className="md:w-[15%] text-gray-700 text-xs font-semibold">
                              {club.category}
                            </div>

                            <div className="md:w-[13%]">
                              <span
                                className={`inline-block capitalize text-xs font-bold px-2.5 py-1 rounded-full ${
                                  club.status === "approved"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : club.status === "rejected"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {club.status}
                              </span>
                            </div>

                            <div className="md:w-[18%]">
                              <button
                                type="button"
                                onClick={() => handleToggleVisibility(club)}
                                disabled={isToggling}
                                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                                  isVisible
                                    ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                    : "bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200"
                                }`}
                                title={
                                  isVisible
                                    ? "Click to hide this club from students"
                                    : "Click to make this club visible to students"
                                }
                              >
                                {isVisible ? (
                                  <>
                                    <Eye size={14} />
                                    {isToggling ? "Updating..." : "Visible"}
                                  </>
                                ) : (
                                  <>
                                    <EyeOff size={14} />
                                    {isToggling ? "Updating..." : "Hidden"}
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="md:w-[28%] flex items-center md:justify-end gap-2">
                              <Link
                                to={`/club/${club.club_id || club._id}`}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b192c] text-white px-3 py-2 text-xs font-semibold hover:bg-blue-900 transition-colors"
                                title="View club page"
                              >
                                <ExternalLink size={14} />
                                View
                              </Link>

                              <button
                                type="button"
                                onClick={() => setClubToDelete(club)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 text-white px-3 py-2 text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
                                title="Delete club permanently"
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-500 mt-4">
                  Hidden clubs are removed from Club Explore and Rankings until made visible again.
                </p>
              </>
            )}
          </div>
        </main>
      </div>

      {/* Club Details Modal */}
      {(detailsLoading || selectedClub) && (
        <div
          className="fixed inset-0 z-100 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => {
            if (!detailsLoading && !actionLoading) {
              setSelectedClub(null);
            }
          }}
        >
          <section
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="text-xl font-bold text-[#0b192c]">
                Club Request Details
              </h3>

              <button
                onClick={() => setSelectedClub(null)}
                disabled={actionLoading}
                className="p-2 rounded-lg hover:bg-gray-100 cursor-pointer"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="p-12 text-center text-gray-600">
                Loading club details...
              </div>
            ) : (
              selectedClub && (
                <div className="p-5 space-y-4">
                  {/* Club Banner */}
                  <div className="h-48 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                    {selectedClub.banner_path || selectedClub.logo_path ? (
                      <img
                        src={selectedClub.banner_path || selectedClub.logo_path}
                        alt={selectedClub.club_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon size={54} className="text-slate-400" />
                    )}
                  </div>

                  {/* Club Information */}
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h4 className="text-xl font-bold text-[#0b192c]">
                        {selectedClub.club_name}
                      </h4>

                      <p className="text-sm text-gray-500 mt-1">
                        {selectedClub.club_id} · {selectedClub.category}
                      </p>
                    </div>

                    <span className="h-fit capitalize rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">
                      {selectedClub.status}
                    </span>
                  </div>

                  {/* Description */}
                  <div>
                    <h5 className="text-sm font-bold text-gray-700 mb-1">
                      Description
                    </h5>

                    <p className="text-sm text-gray-600 whitespace-pre-wrap">
                      {selectedClub.description || "No description provided."}
                    </p>
                  </div>

                  {/* Admin Information */}
                  <div className="rounded-xl bg-slate-50 p-4 text-sm">
                    <p>
                      <span className="font-semibold">Submitted by:</span>{" "}
                      {adminName(selectedClub.createdBy)}
                    </p>

                    <p className="mt-1">
                      <span className="font-semibold">Email:</span>{" "}
                      {selectedClub.createdBy?.email || "Not available"}
                    </p>

                    <p className="mt-1">
                      <span className="font-semibold">Submitted date:</span>{" "}
                      {selectedClub.createdAt
                        ? new Date(selectedClub.createdAt).toLocaleString()
                        : "Not available"}
                    </p>
                  </div>

                  {/* Approve / Reject Buttons */}
                  <div className="flex flex-col sm:flex-row justify-end gap-3 pt-3 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => openConfirmModal("reject")}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 text-white px-5 py-2.5 font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      <X size={17} />
                      Reject Request
                    </button>

                    <button
                      type="button"
                      onClick={() => openConfirmModal("approve")}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 text-white px-5 py-2.5 font-semibold hover:bg-green-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Check size={18} />
                      Approve Club
                    </button>
                  </div>
                </div>
              )
            )}
          </section>
        </div>
      )}

      {/* Approve / Reject Confirmation Modal (replaces browser alert) */}
      {confirmAction && selectedClub && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="club-action-modal-title"
          className="fixed inset-0 z-110 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeConfirmModal}
        >
          <form
            onSubmit={handleConfirmClubAction}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              className={`px-6 py-4 flex items-center justify-between gap-3 border-b ${
                confirmAction === "approve"
                  ? "bg-emerald-50 border-emerald-100"
                  : "bg-red-50 border-red-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    confirmAction === "approve"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-red-100 text-red-600"
                  }`}
                >
                  {confirmAction === "approve" ? (
                    <Check size={20} strokeWidth={2.5} />
                  ) : (
                    <AlertTriangle size={20} />
                  )}
                </div>
                <div>
                  <h3
                    id="club-action-modal-title"
                    className="text-lg font-bold text-[#0b192c] leading-tight"
                  >
                    {confirmAction === "approve"
                      ? "Approve Club Request"
                      : "Reject Club Request"}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 truncate max-w-[260px]">
                    {selectedClub.club_name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeConfirmModal}
                disabled={actionLoading}
                aria-label="Close confirmation modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/70 cursor-pointer disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {confirmAction === "approve" ? (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Are you sure you want to approve{" "}
                  <span className="font-bold text-[#0b192c]">
                    {selectedClub.club_name}
                  </span>
                  ? It will become verified and visible to all students on Club
                  Explore immediately, and the Club Admin will be notified.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Tell{" "}
                    <span className="font-bold text-[#0b192c]">
                      {adminName(selectedClub.createdBy)}
                    </span>{" "}
                    what changes are required for{" "}
                    <span className="font-bold text-[#0b192c]">
                      {selectedClub.club_name}
                    </span>{" "}
                    to be approved.
                  </p>

                  <div>
                    <label
                      htmlFor="rejection-feedback"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Feedback / Required Changes{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="rejection-feedback"
                      rows={4}
                      maxLength={500}
                      autoFocus
                      value={rejectionFeedback}
                      onChange={(e) => {
                        setRejectionFeedback(e.target.value);
                        if (feedbackError) setFeedbackError("");
                      }}
                      placeholder="e.g. Please provide a clearer description of club goals, upload a higher-resolution logo, and verify the club category."
                      className={`w-full rounded-xl border p-3 text-sm text-slate-800 placeholder-slate-400 resize-none focus:outline-none focus:ring-2 transition-all ${
                        feedbackError
                          ? "border-red-400 bg-red-50/40 focus:ring-red-200 focus:border-red-500"
                          : "border-slate-200 bg-slate-50 focus:bg-white focus:ring-red-100 focus:border-red-400"
                      }`}
                    />
                    <div className="flex items-center justify-between gap-2 mt-1">
                      {feedbackError ? (
                        <p className="text-xs font-medium text-red-600">
                          {feedbackError}
                        </p>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Sent directly to the Club Admin via notification &amp;
                          dashboard.
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {rejectionFeedback.length}/500
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeConfirmModal}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors ${
                    confirmAction === "approve"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {confirmAction === "approve" ? (
                    <>
                      <Check size={16} />
                      {actionLoading ? "Approving..." : "Confirm Approval"}
                    </>
                  ) : (
                    <>
                      <X size={16} />
                      {actionLoading ? "Rejecting..." : "Confirm Rejection"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Club Confirmation Modal */}
      {clubToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-110 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !deletingClub && setClubToDelete(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0b192c]">
                  Delete Club Permanently?
                </h3>
                <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                  Are you sure you want to delete{" "}
                  <span className="font-bold text-[#0b192c]">
                    {clubToDelete.club_name}
                  </span>
                  ? This will also remove its memberships, posts, and linked
                  announcements. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setClubToDelete(null)}
                disabled={deletingClub}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteClub}
                disabled={deletingClub}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={15} />
                {deletingClub ? "Deleting..." : "Delete Club"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClubAdminRequests;
