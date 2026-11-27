import React, { useEffect, useState } from "react";
import { ArrowUpRight, Info, RefreshCw, X, Image as ImageIcon } from "lucide-react";
import TopNavbar from "../../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../../components/Dashboard/SideNavbar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import api, { authConfig } from "../../services/api.js";

const ClubAdminRequests = () => {
  const { auth } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedClub, setSelectedClub] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const fetchRequests = async () => {
    if (!auth?.accessToken) {
      setLoading(false);
      setError("Please log in as University Admin to view club requests.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/api/admin/club-requests", authConfig(auth.accessToken));
      setRequests(response.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load pending club requests. Check the backend route and your University Admin role.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [auth?.accessToken]);

  const handleViewDetails = async (clubMongoId) => {
    try {
      setDetailsLoading(true);
      setSelectedClub(null);
      const response = await api.get(`/api/admin/club-requests/${clubMongoId}`, authConfig(auth.accessToken));
      setSelectedClub(response.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load this club's details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const adminName = (user) => {
    if (!user) return "Unknown Club Admin";
    return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "Club Admin";
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />
      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-[#1e293b] pb-3 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0f172a] tracking-tight">Club Approval Requests</h2>
                <p className="text-sm text-gray-500 mt-1">Review clubs submitted by Club Admins.</p>
              </div>
              <button onClick={fetchRequests} className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#0f172a] hover:text-blue-700 bg-white border border-slate-200 rounded-lg px-4 py-2">
                <RefreshCw size={16} /> Refresh
              </button>
            </div>

            {error && <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

            <div className="bg-[#b4c3d4]/60 p-3 rounded-2xl border border-slate-300/80">
              <div className="hidden md:flex bg-[#0b192c] text-white rounded-xl px-6 py-3.5 items-center justify-between text-sm font-bold shadow-sm mb-3">
                <div className="w-[28%]">Club Name</div>
                <div className="w-[24%]">Club Admin</div>
                <div className="w-[25%]">Category</div>
                <div className="w-[15%]">Submitted</div>
                <div className="w-[8%] text-right">View</div>
              </div>

              {loading ? (
                <div className="p-10 text-center text-slate-700 font-medium">Loading pending requests...</div>
              ) : requests.length === 0 ? (
                <div className="p-10 text-center text-slate-700 font-medium">No pending club requests.</div>
              ) : (
                <div className="space-y-2.5">
                  {requests.map((club) => (
                    <div key={club._id} className="bg-white hover:bg-slate-50 transition-colors rounded-xl px-5 md:px-6 py-4 flex flex-col md:flex-row md:items-center gap-3 text-sm text-[#0f172a] shadow-sm">
                      <div className="md:w-[28%]">
                        <p className="font-bold">{club.club_name}</p>
                        <p className="text-xs text-gray-500 mt-1">{club.club_id}</p>
                      </div>
                      <div className="md:w-[24%]">
                        <p className="font-semibold">{adminName(club.createdBy)}</p>
                        <p className="text-xs text-gray-500">{club.createdBy?.email || "Email not available"}</p>
                      </div>
                      <div className="md:w-[25%] text-gray-700">{club.category}</div>
                      <div className="md:w-[15%] text-gray-600">{club.createdAt ? new Date(club.createdAt).toLocaleDateString() : "—"}</div>
                      <div className="md:w-[8%] flex md:justify-end">
                        <button onClick={() => handleViewDetails(club._id)} className="inline-flex items-center gap-2 rounded-lg bg-[#0b192c] text-white px-3 py-2 hover:bg-blue-900 transition-colors" title="View club details">
                          <Info size={17} /><span className="md:hidden">View details</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-4">This page currently supports viewing pending requests and their details. Approve / Reject buttons will be connected when those backend endpoints are added.</p>
          </div>
        </main>
      </div>

      {(detailsLoading || selectedClub) && (
        <div className="fixed inset-0 z-100 bg-slate-950/50 flex items-center justify-center p-4" onClick={() => !detailsLoading && setSelectedClub(null)}>
          <section className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="text-xl font-bold text-[#0b192c]">Club Request Details</h3>
              <button onClick={() => setSelectedClub(null)} className="p-2 rounded-lg hover:bg-gray-100" aria-label="Close details"><X size={20} /></button>
            </div>
            {detailsLoading ? (
              <div className="p-12 text-center text-gray-600">Loading club details...</div>
            ) : selectedClub && (
              <div className="p-5 space-y-4">
                <div className="h-48 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                  {selectedClub.banner_path || selectedClub.logo_path ? (
                    <img src={selectedClub.banner_path || selectedClub.logo_path} alt={selectedClub.club_name} className="w-full h-full object-cover" />
                  ) : <ImageIcon size={54} className="text-slate-400" />}
                </div>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h4 className="text-xl font-bold text-[#0b192c]">{selectedClub.club_name}</h4>
                    <p className="text-sm text-gray-500 mt-1">{selectedClub.club_id} · {selectedClub.category}</p>
                  </div>
                  <span className="h-fit capitalize rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">{selectedClub.status}</span>
                </div>
                <div>
                  <h5 className="text-sm font-bold text-gray-700 mb-1">Description</h5>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{selectedClub.description || "No description provided."}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 text-sm">
                  <p><span className="font-semibold">Submitted by:</span> {adminName(selectedClub.createdBy)}</p>
                  <p className="mt-1"><span className="font-semibold">Email:</span> {selectedClub.createdBy?.email || "Not available"}</p>
                  <p className="mt-1"><span className="font-semibold">Submitted date:</span> {selectedClub.createdAt ? new Date(selectedClub.createdAt).toLocaleString() : "Not available"}</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default ClubAdminRequests;
