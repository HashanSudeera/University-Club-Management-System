import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Trophy, Users, Sparkles } from 'lucide-react';
import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import MemberTierCard, {
  TierBadge,
  GlobalRankStatsBar,
} from '../components/MemberTierCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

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
  const token = auth?.accessToken || localStorage.getItem('token');
  const currentUserId = auth?.user?.id || auth?.user?._id;

  const [userProfile, setUserProfile] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [rankStats, setRankStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRankingData = async () => {
      try {
        setLoading(true);
        setError('');

        const [statsRes, profileRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/auth/rank-stats`),
          token
            ? axios.get(`${API_BASE_URL}/api/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
              })
            : Promise.resolve(null),
        ]);

        if (statsRes?.data?.data) {
          setRankStats(statsRes.data.data);
        }
        if (Array.isArray(statsRes?.data?.leaderboard)) {
          setLeaderboard(statsRes.data.leaderboard);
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
  }, [token]);

  const fullName = userProfile
    ? `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim()
    : auth?.user?.firstName || 'Member';

  return (
    <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#0b1b32] flex items-center gap-2.5">
                  <Trophy className="w-7 h-7 text-amber-500" />
                  Member Rankings
                </h1>
                <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                  Global reputation levels across all joined university clubs (Silver: 350+ XP • Gold: 650+ XP)
                </p>
              </div>
              <Link
                to="/clubmemberprofile"
                className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
              >
                My Club Profile →
              </Link>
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
                {/* Global Member Reputation & Ranks Card */}
                <div className="bg-white rounded-2xl p-5 md:p-6 border border-blue-100 shadow-xs space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h2 className="text-lg font-bold text-[#0b1b32]">
                      Global Member Reputation & Ranks
                    </h2>
                    <Link
                      to="/clubmemberprofile"
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      View Full Profile →
                    </Link>
                  </div>

                  <MemberTierCard
                    xp={userProfile?.xp ?? 0}
                    tier={userProfile?.tier || 'Bronze'}
                    scope="global"
                    userName={`${fullName} • Global Score (${memberships.length} ${
                      memberships.length === 1 ? 'Club' : 'Clubs'
                    })`}
                  />

                  {rankStats && <GlobalRankStatsBar rankStats={rankStats} />}
                </div>

                {/* Global Leaderboard */}
                <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <h2 className="text-lg font-bold text-[#0b1b32]">
                        Global Leaderboard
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
                                  <TierBadge
                                    tier={member.tier}
                                    xp={member.xp}
                                    showXp={true}
                                    scope="global"
                                  />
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
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default Ranking;
