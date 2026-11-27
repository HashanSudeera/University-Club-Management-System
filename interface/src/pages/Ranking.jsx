import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Trophy, Users, Sparkles } from 'lucide-react';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import MemberTierCard, {
  TierBadge,
  GlobalRankStatsBar,
} from '../components/MemberTierCard.jsx';
import ClubTierBadge from '../components/ClubTierBadge.jsx';
import {
  ClubProgressBarCard,
  GlobalClubRankStatsBar,
} from '../components/ClubRankStats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAbility, Can } from '@casl/react';

const API_BASE_URL = 'http://localhost:4000';

const getInitials = (firstName = '', lastName = '') => {
  const full = `${firstName} ${lastName}`.trim();
  if (!full) return 'M';
  return full
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

function Ranking() {
  const { auth } = useAuth();
  const ability = useAbility();
  const token = auth?.accessToken || localStorage.getItem('token');
  const currentUserId = auth?.user?.id || auth?.user?._id;
  const adminUserId = auth?.user?.user_id;
  const isClubAdmin = ability.can('viewOwnClubProgress', 'Ranking');

  const [userProfile, setUserProfile] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [rankStats, setRankStats] = useState(null);
  const [clubRankStats, setClubRankStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [clubLeaderboard, setClubLeaderboard] = useState([]);
  const [adminClub, setAdminClub] = useState(null);
  const [activeLeaderboard, setActiveLeaderboard] = useState(
    isClubAdmin ? 'clubs' : 'members'
  ); // 'members' | 'clubs'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRankingData = async () => {
      try {
        setLoading(true);
        setError('');

        const [statsRes, clubsRes, profileRes, adminClubRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/auth/rank-stats`),
          axios.get(`${API_BASE_URL}/api/clubs/leaderboard`).catch(() => null),
          token
            ? axios.get(`${API_BASE_URL}/api/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
              })
            : Promise.resolve(null),
          isClubAdmin && adminUserId
            ? axios
                .get(`${API_BASE_URL}/api/clubadmin/${adminUserId}`, {
                  headers: token ? { Authorization: `Bearer ${token}` } : {},
                })
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        if (statsRes?.data?.data) {
          setRankStats(statsRes.data.data);
        }
        if (Array.isArray(statsRes?.data?.leaderboard)) {
          setLeaderboard(statsRes.data.leaderboard);
        }

        const clubList = Array.isArray(clubsRes?.data?.data) ? clubsRes.data.data : [];
        setClubLeaderboard(clubList);

        if (clubsRes?.data?.clubRankStats) {
          setClubRankStats(clubsRes.data.clubRankStats);
        } else {
          const fallback = { bronze: 0, silver: 0, gold: 0, legend: 0, total: clubList.length };
          clubList.forEach((c) => {
            if (c.clubTier === 'Legend Club') fallback.legend += 1;
            else if (c.clubTier === 'Gold Club') fallback.gold += 1;
            else if (c.clubTier === 'Silver Club') fallback.silver += 1;
            else fallback.bronze += 1;
          });
          setClubRankStats(fallback);
        }

        if (adminClubRes?.data?.data) {
          setAdminClub(adminClubRes.data.data);
        } else if (isClubAdmin && clubList.length > 0) {
          const matched = clubList.find(
            (c) =>
              (adminUserId && c.clubadmin_id === adminUserId) ||
              (currentUserId && String(c.createdBy) === String(currentUserId))
          );
          if (matched) setAdminClub(matched);
        }

        if (profileRes?.data) {
          setUserProfile(profileRes.data);
          setMemberships(
            (profileRes.data.memberships || []).filter(
              (m) => m.club_id && typeof m.club_id === 'object'
            )
          );
          if (!statsRes?.data?.data && profileRes.data.rankStats) {
            setRankStats(profileRes.data.rankStats);
          }
        }
      } catch (err) {
        console.error('Error loading ranking page:', err);
        setError(err.response?.data?.message || 'Failed to load rankings.');
      } finally {
        setLoading(false);
      }
    };

    fetchRankingData();
  }, [token, isClubAdmin, adminUserId, currentUserId]);

  const fullName = useMemo(
    () =>
      userProfile
        ? `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim()
        : auth?.user?.firstName || 'Member',
    [userProfile, auth?.user?.firstName]
  );

  return (
    <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Page Header + Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#0b1b32] flex items-center gap-2.5">
                  <Trophy className="w-7 h-7 text-amber-500" />
                  Global Rankings
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Toggle Switch: Members vs Clubs */}
                <div
                  role="tablist"
                  aria-label="Rankings view switcher"
                  className="inline-flex items-center gap-1.5 bg-white border border-gray-200 p-1 rounded-2xl shadow-xs"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLeaderboard === 'members'}
                    onClick={() => setActiveLeaderboard('members')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeLeaderboard === 'members'
                        ? 'bg-[#0b1b32] text-white shadow-sm'
                        : 'text-gray-500 hover:text-[#0b1b32] hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Members</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        activeLeaderboard === 'members'
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {rankStats?.total ?? leaderboard.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLeaderboard === 'clubs'}
                    onClick={() => setActiveLeaderboard('clubs')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeLeaderboard === 'clubs'
                        ? 'bg-[#0b1b32] text-white shadow-sm'
                        : 'text-gray-500 hover:text-[#0b1b32] hover:bg-slate-50'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Clubs</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        activeLeaderboard === 'clubs'
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {clubRankStats?.total ?? clubLeaderboard.length}
                    </span>
                  </button>
                </div>

                <Link
                  to={
                    activeLeaderboard === 'clubs' && isClubAdmin && adminClub
                      ? `/clubmanage/${adminClub._id}?tab=statistics`
                      : '/clubmemberprofile'
                  }
                  className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors"
                >
                  {activeLeaderboard === 'clubs' && isClubAdmin && adminClub
                    ? 'My Club Stats →'
                    : 'My Club Profile →'}
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
                <p className="text-sm font-semibold text-gray-500 animate-pulse">
                  Loading global rankings...
                </p>
              </div>
            ) : error ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-red-200 text-red-600 text-sm font-semibold">
                {error}
              </div>
            ) : (
              <>
                {/* ==================== REPUTATION & RANK COUNTS SECTION (TOGGLED) ==================== */}
                {activeLeaderboard === 'members' ? (
                  <div className="bg-white rounded-2xl p-5 md:p-6 border border-blue-100 shadow-xs space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h2 className="text-lg font-bold text-[#0b1b32]">
                        Global Member Reputation & Ranks
                      </h2>
                      {token && (
                        <Link
                          to="/clubmemberprofile"
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          View Full Profile →
                        </Link>
                      )}
                    </div>

                    <Can I="viewMemberRank" a="Ranking">
                      {token && (
                        <MemberTierCard
                          xp={userProfile?.xp ?? 0}
                          tier={userProfile?.tier || 'Bronze'}
                          scope="global"
                          userName={`${fullName} • Global Score (${memberships.length} ${
                            memberships.length === 1 ? 'Club' : 'Clubs'
                          })`}
                        />
                      )}
                    </Can>

                    {rankStats && <GlobalRankStatsBar rankStats={rankStats} />}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl p-5 md:p-6 border border-blue-100 shadow-xs space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h2 className="text-lg font-bold text-[#0b1b32]">
                        Global Club Reputation & Ranks
                      </h2>
                      {isClubAdmin && adminClub && (
                        <Link
                          to={`/clubmanage/${adminClub._id}?tab=statistics`}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Manage Club Statistics →
                        </Link>
                      )}
                    </div>

                    {/* Club Admin's Own Club Progress Bar */}
                    {isClubAdmin && adminClub && (
                      <ClubProgressBarCard
                        gamificationScore={adminClub.gamificationScore ?? 0}
                        clubTier={adminClub.clubTier}
                        clubName={adminClub.club_name}
                      />
                    )}

                    {clubRankStats && <GlobalClubRankStatsBar clubRankStats={clubRankStats} />}
                  </div>
                )}

                {/* ==================== LEADERBOARD LIST (TOGGLED) ==================== */}
                {activeLeaderboard === 'members' ? (
                  <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <h2 className="text-lg font-bold text-[#0b1b32]">
                          Members Leaderboard
                        </h2>
                      </div>
                      <span className="text-xs text-gray-500 font-semibold flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Top {leaderboard.length} Members
                      </span>
                    </div>

                    <hr className="border-gray-100" />

                    {leaderboard.length === 0 ? (
                      <div className="bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300">
                        <p className="text-xs text-gray-400">No ranked members found yet.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {leaderboard.map((member, index) => {
                          const isMe =
                            currentUserId && String(member._id) === String(currentUserId);
                          const memberName =
                            `${member.firstName || ''} ${member.lastName || ''}`.trim() ||
                            'Member';
                          const rankNum = index + 1;

                          return (
                            <div
                              key={member._id}
                              className={`py-3 px-2 rounded-xl flex items-center justify-between gap-3 ${
                                isMe ? 'bg-blue-50/70' : ''
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                    rankNum === 1
                                      ? 'bg-amber-100 text-amber-700 border border-amber-300'
                                      : rankNum === 2
                                        ? 'bg-slate-200 text-slate-700 border border-slate-300'
                                        : rankNum === 3
                                          ? 'bg-orange-100 text-orange-800 border border-orange-300'
                                          : 'bg-gray-100 text-gray-500'
                                  }`}
                                >
                                  #{rankNum}
                                </div>

                                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                                  {getInitials(member.firstName, member.lastName)}
                                </div>

                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-sm font-bold text-[#0b1b32] truncate">
                                      {memberName}
                                    </p>
                                    {isMe && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">
                                        You
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-gray-400">
                                    {member.academicYear || 'Student'} • {member.clubCount}{' '}
                                    {member.clubCount === 1 ? 'Club' : 'Clubs'}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-sm font-extrabold text-[#0b1b32]">
                                  {member.xp} XP
                                </p>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase">
                                  {member.tier}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-purple-600" />
                        <h2 className="text-lg font-bold text-[#0b1b32]">
                          Club Leaderboard
                        </h2>
                      </div>
                    </div>

                    <hr className="border-gray-100" />

                    {clubLeaderboard.length === 0 ? (
                      <div className="bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300">
                        <p className="text-xs text-gray-400">No ranked clubs found yet.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {clubLeaderboard.map((clubItem, index) => {
                          const isMyClub =
                            adminClub && String(clubItem._id) === String(adminClub._id);
                          return (
                            <Link
                              key={clubItem._id}
                              to={`/club/${clubItem._id}`}
                              className={`py-3 px-2 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                                isMyClub ? 'bg-blue-50/70 hover:bg-blue-50' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                    index === 0
                                      ? 'bg-purple-100 text-purple-700 border border-purple-300'
                                      : index === 1
                                        ? 'bg-amber-100 text-amber-700 border border-amber-300'
                                        : index === 2
                                          ? 'bg-slate-200 text-slate-700 border border-slate-300'
                                          : 'bg-gray-100 text-gray-500'
                                  }`}
                                >
                                  #{index + 1}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-sm font-bold text-[#0b1b32] truncate">
                                      {clubItem.club_name}
                                    </p>
                                    {isMyClub && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">
                                        My Club
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-gray-400">
                                    {clubItem.category || 'Club'} •{' '}
                                    {clubItem.membership?.length || 0}{' '}
                                    {clubItem.membership?.length === 1 ? 'Member' : 'Members'}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-sm font-extrabold text-[#0b1b32]">
                                  {clubItem.gamificationScore ?? 0} pts
                                </p>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase">
                                  {clubItem.clubTier || 'Bronze Club'}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default Ranking;
