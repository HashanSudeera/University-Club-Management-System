import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Award,
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  Sparkles,
  Users,
  ArrowLeft,
} from 'lucide-react';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import MemberTierCard, { TierBadge, GlobalRankStatsBar } from '../components/MemberTierCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = 'http://localhost:4000';

const XP_ACTION_LABELS = {
  JOIN_CLUB: { label: 'Joined Club', points: 20 },
  EARLY_RSVP: { label: 'Event RSVP', points: 10 },
  EVENT_ATTENDED: { label: 'Attended Event', points: 50 },
  EVENT_FEEDBACK: { label: 'Event Feedback', points: 15 },
  VOLUNTEER: { label: 'Volunteered', points: 100 },
};

const getImageUrl = (path, fallback = '') => {
  if (!path) return fallback;
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('/') ||
    path.startsWith('data:')
  ) {
    return path;
  }
  return `${API_BASE_URL}/${path}`;
};

const getImagePosition = (path) => {
  const match = String(path || '').match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  return match ? `${match[1]}% ${match[2]}%` : '50% 50%';
};

const getInitials = (name = 'C') =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

function ClubMemberProfile() {
  const { clubId } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();

  const token = auth?.accessToken || localStorage.getItem('token');

  const [userProfile, setUserProfile] = useState(null);
  const [rankStats, setRankStats] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [selectedClubId, setSelectedClubId] = useState(clubId || '');
  const [clubDetails, setClubDetails] = useState(null);
  const [xpLogs, setXpLogs] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingClub, setLoadingClub] = useState(false);
  const [error, setError] = useState('');

  // 1. Fetch user's global profile, rank counts, global XP history, and all joined club memberships
  useEffect(() => {
    const fetchMemberships = async () => {
      if (!token) {
        setError('Please log in to view your member profile.');
        setLoadingProfile(false);
        return;
      }

      try {
        setLoadingProfile(true);
        setError('');
        const [profileRes, xpRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${API_BASE_URL}/api/auth/xp-history`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const user = profileRes.data;
        const list = (user?.memberships || []).filter(
          (m) => m.club_id && typeof m.club_id === 'object'
        );

        setUserProfile(user);
        setRankStats(user?.rankStats || null);
        setMemberships(list);
        setXpLogs(xpRes.data?.data || []);

        if (list.length > 0) {
          const matched = clubId
            ? list.find(
                (m) =>
                  String(m.club_id._id) === String(clubId) ||
                  m.club_id.club_id === clubId
              )
            : null;
          setSelectedClubId(matched ? matched.club_id._id : list[0].club_id._id);
        } else {
          setSelectedClubId('');
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load club member profiles.');
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchMemberships();
  }, [token, clubId]);

  const activeMembership = useMemo(
    () =>
      memberships.find((m) => String(m.club_id?._id) === String(selectedClubId)) ||
      memberships[0] ||
      null,
    [memberships, selectedClubId]
  );

  const activeClubSummary = activeMembership?.club_id || null;

  // 2. Fetch full club details whenever selected club changes
  useEffect(() => {
    const activeId = activeClubSummary?._id;
    if (!activeId || !token) return;

    const fetchClubProfileData = async () => {
      try {
        setLoadingClub(true);
        const clubRes = await axios.get(`${API_BASE_URL}/api/clubs/${activeId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setClubDetails(clubRes.data);
      } catch (err) {
        console.error('Error loading club profile details:', err);
      } finally {
        setLoadingClub(false);
      }
    };

    fetchClubProfileData();
  }, [activeClubSummary?._id, token]);

  const handleSelectClub = (targetClubId) => {
    setSelectedClubId(targetClubId);
    navigate(`/clubmemberprofile/${targetClubId}`, { replace: true });
  };

  const fullName = userProfile
    ? `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim()
    : auth?.user?.firstName || 'Member';

  const recentActivities = useMemo(() => {
    const posts = clubDetails?.club_post || [];
    return [...posts].sort(
      (a, b) =>
        new Date(b.publish_date || b.createdAt || 0) -
        new Date(a.publish_date || a.createdAt || 0)
    );
  }, [clubDetails]);

  return (
    <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline mb-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <h1 className="text-2xl md:text-3xl font-bold text-[#0b1b32]">
                  Club Member Profile
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <span className="bg-white border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold text-[#0b1b32] shadow-xs">
                  {memberships.length}{' '}
                  {memberships.length === 1 ? 'Joined Club' : 'Joined Clubs'}
                </span>
              </div>
            </div>

            {loadingProfile ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
                <p className="text-sm font-semibold text-gray-500 animate-pulse">
                  Loading your club profiles...
                </p>
              </div>
            ) : error ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-red-200 text-red-600 text-sm font-semibold">
                {error}
              </div>
            ) : (
              <>
                {/* Separate Progress Card for Each Joined Club */}
                {memberships.length === 0 ? (
                  <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300 space-y-3">
                    <Award className="w-10 h-10 text-blue-400 mx-auto" />
                    <h2 className="text-lg font-bold text-[#0b1b32]">No Joined Clubs Yet</h2>
                    <p className="text-xs md:text-sm text-gray-500 max-w-md mx-auto">
                      You start at Bronze level. Join clubs and participate in events to earn XP and level up to Silver and Gold globally.
                    </p>
                    <Link
                      to="/explore"
                      className="inline-block bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors"
                    >
                      Explore Clubs
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <h2 className="text-base md:text-lg font-bold text-[#0b1b32]">
                            Club Progress Cards ({memberships.length})
                          </h2>
                          <p className="text-xs text-gray-500">
                            Click any club progress card to view its details and posts
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {memberships.map((m) => {
                          const c = m.club_id;
                          const isActive = String(c._id) === String(activeClubSummary?._id);

                          return (
                            <button
                              key={m._id}
                              type="button"
                              onClick={() => handleSelectClub(c._id)}
                              className={`text-left rounded-2xl transition-all cursor-pointer ${
                                isActive
                                  ? 'ring-2 ring-blue-500 ring-offset-2'
                                  : 'hover:opacity-95'
                              }`}
                            >
                              <MemberTierCard
                                xp={m.xp ?? 0}
                                tier={m.tier || 'Bronze'}
                                userName={`${c.club_name} • ${m.club_role || 'Member'}`}
                                className="h-full"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                {/* Selected Club Details + Member Tier Card */}
                {activeMembership && activeClubSummary && (
                  <>
                    <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-200 bg-[#0b1b32]">
                      <div
                        className="w-full h-44 md:h-52 bg-cover relative bg-slate-800"
                        style={{
                          backgroundImage: `url('${getImageUrl(
                            activeClubSummary.banner_path,
                            '/sports.jpg'
                          )}')`,
                          backgroundPosition: getImagePosition(activeClubSummary.banner_path),
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1b32]/90 via-black/25 to-transparent" />
                        {activeClubSummary.category && (
                          <span className="absolute top-4 left-4 bg-black/50 backdrop-blur-xs text-white text-[11px] font-semibold px-3 py-1 rounded-lg border border-white/20 uppercase tracking-wider">
                            {activeClubSummary.category}
                          </span>
                        )}
                        <Link
                          to={`/club/${activeClubSummary._id}`}
                          className="absolute top-4 right-4 bg-white/95 hover:bg-white text-[#0b1b32] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
                        >
                          Open Club Page
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>

                      <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-white">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shrink-0 border-2 border-slate-700 overflow-hidden">
                            {activeClubSummary.logo_path ? (
                              <img
                                src={getImageUrl(activeClubSummary.logo_path)}
                                alt={activeClubSummary.club_name}
                                style={{ objectPosition: getImagePosition(activeClubSummary.logo_path) }}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-extrabold text-[#0b1b32]">
                                {getInitials(activeClubSummary.club_name)}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2 className="text-xl md:text-2xl font-bold">
                                {activeClubSummary.club_name}
                              </h2>
                              {activeClubSummary.club_id && (
                                <span className="text-[10px] font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                                  {activeClubSummary.club_id}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-300 text-xs md:text-sm max-w-2xl mt-0.5">
                              {activeClubSummary.description || 'No description provided.'}
                            </p>
                          </div>
                        </div>

                        {/* Membership Metadata */}
                        <div className="flex flex-wrap items-center gap-4 text-xs bg-white/5 border border-white/10 rounded-xl px-4 py-3 shrink-0">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                              Club Role
                            </span>
                            <span className="font-bold text-[#f0c05a]">
                              {activeMembership.club_role || 'Member'}
                            </span>
                          </div>
                          <div className="border-l border-white/10 pl-4">
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                              Joined Date
                            </span>
                            <span className="font-semibold text-white flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {activeMembership.join_date
                                ? new Date(activeMembership.join_date).toLocaleDateString()
                                : '—'}
                            </span>
                          </div>
                          <div className="border-l border-white/10 pl-4">
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                              Total Roster
                            </span>
                            <span className="font-semibold text-white flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-400" />
                              {clubDetails?.membership?.length ?? '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* XP Gains & Recent Club Activities */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                      {/* Left: Global XP Gain History across all clubs */}
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            <h3 className="text-[16px] font-bold text-[#0b1b32]">
                              Global XP Gain History
                            </h3>
                          </div>
                          <span className="text-xs font-bold text-[#0b1b32] bg-slate-100 px-2.5 py-1 rounded-full">
                            {userProfile?.xp ?? 0} Global XP
                          </span>
                        </div>

                        <hr className="border-gray-100" />

                        {loadingProfile ? (
                          <p className="text-xs text-gray-400 py-6 text-center animate-pulse">
                            Loading XP history...
                          </p>
                        ) : xpLogs.length === 0 ? (
                          <div className="bg-[#f4f6f9] rounded-xl p-6 text-center border border-dashed border-gray-300">
                            <p className="text-xs text-gray-500">
                              No XP activity recorded yet. Join clubs or attend events to gain XP!
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-gray-100">
                            {xpLogs.map((log) => {
                              const meta = XP_ACTION_LABELS[log.action];
                              const clubLabel =
                                typeof log.clubId === 'object' ? log.clubId?.club_name : '';
                              return (
                                <div
                                  key={log._id}
                                  className="py-3 flex items-center justify-between gap-3"
                                >
                                  <div>
                                    <p className="text-sm font-bold text-[#0b1b32]">
                                      {meta?.label || log.action.replace(/_/g, ' ')}
                                      {clubLabel ? ` — ${clubLabel}` : ''}
                                    </p>
                                    <p className="text-[11px] text-gray-400">
                                      {new Date(log.createdAt).toLocaleString()}
                                    </p>
                                  </div>
                                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full shrink-0">
                                    +{log.points} XP
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* XP Earning Guide */}
                        <div className="bg-[#f8fafc] border border-gray-100 rounded-xl p-3.5 space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            How to Earn Global XP
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {Object.entries(XP_ACTION_LABELS).map(([key, item]) => (
                              <span
                                key={key}
                                className="text-[11px] font-semibold bg-white border border-gray-200 text-[#0b1b32] px-2.5 py-1 rounded-lg"
                              >
                                {item.label}: <span className="text-emerald-600">+{item.points} XP</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default ClubMemberProfile;
