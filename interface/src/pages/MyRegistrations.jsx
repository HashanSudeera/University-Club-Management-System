import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from "react-hot-toast";
import { Calendar, MapPin, Download, Trash2, Ticket, AlertCircle ,ShieldCheck,Clock} from 'lucide-react';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path;
  }
  return `http://localhost:4000${path.startsWith('/') ? path : `/${path}`}`;
};

const MyRegistrations = () => {
  const { auth } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  // Fetch all registrations of current user
  useEffect(() => {
    const fetchRegistrations = async () => {
      try {
        const res = await axios.get("http://localhost:4000/api/eventRegisters/my", {
          headers: { Authorization: `Bearer ${auth?.accessToken}` },
          withCredentials: true,
        });
        setRegistrations(res.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load registrations");
      } finally {
        setLoading(false);
      }
    };

    if (auth?.accessToken) {
      fetchRegistrations();
    }
  }, [auth]);

  // Direct File Download to Computer's Downloads Folder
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

      // Convert to Base64 image data URL (forces direct download on all browsers)
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = filename || `Ticket-${filename || 'Pass'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Ticket saved to your Downloads folder!", { id: "dl-ticket" });
    };
    img.onerror = () => {
      window.open(imageUrl, '_blank');
      toast.dismiss("dl-ticket");
    };
    img.src = imageUrl;
  };

  // Cancel a registration
  const handleCancel = async (regId) => {
    const confirmCancel = window.confirm("Are you sure you want to cancel this registration?");
    if (!confirmCancel) return;

    setCancellingId(regId);
    try {
      await axios.delete(`http://localhost:4000/api/eventRegisters/${regId}`, {
        headers: { Authorization: `Bearer ${auth?.accessToken}` },
        withCredentials: true,
      });

      // Remove the cancelled registration from UI
      setRegistrations((prev) => prev.filter((item) => item._id !== regId));
      toast.success("Registration cancelled successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel registration.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-6">

            {/* Page Header */}
            <div className="border-b-2 border-blue-900 pb-3 flex justify-between items-center">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-blue-950">My Registrations</h1>
                <p className="text-sm text-gray-600 mt-1">View your event passes and tickets</p>
              </div>
              <span className="bg-blue-100 text-blue-800 font-bold px-3 py-1 rounded-full text-xs">
                {registrations.length} {registrations.length === 1 ? 'Event' : 'Events'}
              </span>
            </div>

            {/* Loading & Error States */}
            {loading && (
              <div className="text-center py-12 text-gray-500 font-medium">
                Loading your registrations...
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl flex items-center gap-3">
                <AlertCircle size={20} />
                <span>{error}</span>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && registrations.length === 0 && (
              <div className="bg-white rounded-2xl border border-blue-100 p-12 text-center shadow-sm">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600 mb-4">
                  <Ticket size={32} />
                </div>
                <h2 className="text-xl font-bold text-gray-800 mb-2">No Registrations Found</h2>
                <p className="text-gray-500 text-sm mb-6">
                  You haven't registered for any events yet. Check out the explore tab!
                </p>
                <a
                  href="/events"
                  className="bg-[#031428] text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-900 transition-colors inline-block"
                >
                  Browse Events
                </a>
              </div>
            )}

            {/* Registrations List */}
            {!loading && !error && registrations.length > 0 && (
              <div className="grid grid-cols-1 gap-6">
                {registrations.map((reg) => {
                  const event = reg.event_id;
                  const ticketUrl = reg.ticket_path ? resolveAssetUrl(reg.ticket_path) : null;

                  return (
                    <div
                      key={reg._id}
                      className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6 flex flex-col md:flex-row gap-6 items-center"
                    >
                      {/* Ticket Preview or QR Placeholder */}
                      <div className="w-full md:w-56 shrink-0 bg-gray-50 border border-gray-200 rounded-xl overflow-hidden flex flex-col items-center justify-center p-3 text-center">
                        {ticketUrl ? (
                          <img
                            src={ticketUrl}
                            alt="Ticket Pass"
                            className="w-full h-auto rounded-lg shadow-sm"
                          />
                        ) : (
                          <div className="py-8 text-gray-400 flex flex-col items-center gap-2">
                            <Ticket size={40} />
                            <span className="text-xs font-medium">Digital Pass</span>
                          </div>
                        )}
                        <span className="text-[11px] font-bold text-blue-900 mt-2 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                          ID: {reg.eventReg_id}
                        </span>
                      </div>

                      {/* Event Details */}
                      <div className="flex-1 space-y-3 w-full">
                        <div className="flex items-start justify-between">
                          <div>
                            <h2 className="text-xl font-bold text-[#031428]">
                              {event?.title || "Event Title"}
                            </h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                              Registered on: {new Date(reg.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          {event?.status && (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-green-100 text-green-700">
                              {event.status}
                            </span>
                          )}
                        </div>
                                                {/* 🌟 Organizing Crew Approval Status Banner */}
                        {reg.participationRole === 'Organizing Crew' && (
                          <div className={`inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                            reg.crewStatus === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : reg.crewStatus === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}>
                            {reg.crewStatus === 'approved' ? (
                              <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                            ) : reg.crewStatus === 'rejected' ? (
                              <AlertCircle size={14} className="text-rose-600 shrink-0" />
                            ) : (
                              <Clock size={14} className="text-amber-600 shrink-0" />
                            )}
                            <span>
                              {reg.crewStatus === 'approved'
                                ? 'Organizing Committee: Approved'
                                : reg.crewStatus === 'rejected'
                                ? 'Organizing Crew: Declined (Attending as Member)'
                                : 'Organizing Crew: Pending Admin Approval'}
                            </span>
                            {reg.crewTitle && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#031428] text-amber-300">
                                {reg.crewTitle}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Date & Location */}
                        <div className="flex flex-wrap gap-4 text-xs text-gray-600">
                          {event?.date && (
                            <div className="flex items-center gap-1.5">
                              <Calendar size={14} className="text-blue-600" />
                              <span>{new Date(event.date).toLocaleString()}</span>
                            </div>
                          )}
                          {event?.location && (
                            <div className="flex items-center gap-1.5">
                              <MapPin size={14} className="text-blue-600" />
                              <span>{event.location}</span>
                            </div>
                          )}
                        </div>

                        {/* Addons display if present */}
                        {reg.addons && Object.keys(reg.addons).length > 0 && (
                          <div className="bg-gray-50 border border-gray-100 rounded-lg p-2.5 text-xs text-gray-600 flex flex-wrap gap-3">
                            {Object.entries(reg.addons).map(([k, v]) => (
                              <span key={k}>
                                <strong className="capitalize">{k.replace('_', ' ')}:</strong> {String(v)}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-3 pt-2">
                          {ticketUrl && (
                            <button
                              type="button"
                              onClick={() => handleDownloadTicket(ticketUrl, `Ticket-${reg.eventReg_id}.png`)}
                              className="inline-flex items-center gap-2 bg-[#031428] text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-blue-900 transition-all shadow-sm active:scale-95 cursor-pointer"
                            >
                              <Download size={14} /> Download Ticket
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCancel(reg._id)}
                            disabled={cancellingId === reg._id}
                            className="inline-flex items-center gap-2 bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                            {cancellingId === reg._id ? "Cancelling..." : "Cancel Registration"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
};

export default MyRegistrations;