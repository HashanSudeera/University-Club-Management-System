import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import {
  X,
  Search,
  SlidersHorizontal,
  UserMinus,
  Award,
  Link2,
} from 'lucide-react';
import TopNav from '../components/Dashboard/TopNavbar';
import SideBar from '../components/Dashboard/ClubmanageSide';
import { TierBadge, GlobalRankStatsBar } from '../components/MemberTierCard';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = 'http://localhost:4000';
const CLUB_ROLES = ['Member', 'Secretary', 'Treasure', 'President'];

const ROLE_BADGE_STYLES = {
  President: 'bg-amber-100 text-amber-800',
  Secretary: 'bg-blue-100 text-blue-900',
  Treasure: 'bg-emerald-100 text-emerald-800',
  Member: 'bg-slate-100 text-slate-700',
};

const getInitials = (firstName = '', lastName = '') => {
  const full = `${firstName} ${lastName}`.trim();
  if (!full) return 'M';
  return full
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export default function ClubMemberManage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();

  const token = auth?.accessToken || localStorage.getItem('token');
  const currentUserId = auth?.user?.id || auth?.user?._id;
  const adminUserId = auth?.user?.user_id;

  const [club, setClub] = useState(null);
  const [rankStats, setRankStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // newest | name | role
  const [selectedIds, setSelectedIds] = useState([]);

  // Promote modal state
  const [promotingMember, setPromotingMember] = useState(null);
  const [targetRole, setTargetRole] = useState('Member');
  const [isPromoting, setIsPromoting] = useState(false);

  // Kick / Prune modal state
  const [kickingTarget, setKickingTarget] = useState(null); // single member object or { bulk: true, ids: [] }
  const [isKicking, setIsKicking] = useState(false);

  useEffect(() => {
    const fetchClubMembers = async () => {
      try {
        setLoading(true);
        setError('');

        let fetchedClub = null;
        if (id) {
          const res = await axios.get(`${API_BASE_URL}/api/clubs/${id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          fetchedClub = res.data?.data || res.data;
        } else if (adminUserId) {
          const res = await axios.get(`${API_BASE_URL}/api/clubadmin/${adminUserId}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          fetchedClub = res.data?.data;
        } else {
          setError('No club identifier found for your account.');
          setLoading(false);
          return;
        }

        if (!fetchedClub) {
          setError('Club not found.');
          setLoading(false);
          return;
        }

        setClub(fetchedClub);
        setMembers(fetchedClub.membership || []);
        axios
          .get(`${API_BASE_URL}/api/auth/rank-stats`)
          .then((statsRes) => {
            if (statsRes?.data?.data) setRankStats(statsRes.data.data);
          })
          .catch(() => {});
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to load club members.';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    };

    fetchClubMembers();
  }, [id, adminUserId, token]);

  const filteredMembers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = members.filter((m) => {
      if (!q) return true;
      const u = typeof m.user_id === 'object' ? m.user_id : {};
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.user_id || '').toLowerCase().includes(q) ||
        (m.membership_id || '').toLowerCase().includes(q) ||
        (m.club_role || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        const nameA = `${a.user_id?.firstName || ''} ${a.user_id?.lastName || ''}`.trim();
        const nameB = `${b.user_id?.firstName || ''} ${b.user_id?.lastName || ''}`.trim();
        return nameA.localeCompare(nameB);
      }
      if (sortBy === 'role') {
        return CLUB_ROLES.indexOf(b.club_role) - CLUB_ROLES.indexOf(a.club_role);
      }
      return new Date(b.join_date || 0) - new Date(a.join_date || 0);
    });
  }, [members, searchTerm, sortBy]);

  const cycleSort = () => {
    setSortBy((prev) => (prev === 'newest' ? 'name' : prev === 'name' ? 'role' : 'newest'));
  };

  const isSelf = (member) => {
    const memberUserId =
      typeof member.user_id === 'object' ? member.user_id?._id : member.user_id;
    return Boolean(currentUserId && memberUserId && String(memberUserId) === String(currentUserId));
  };

  const selectableMembers = filteredMembers.filter((m) => !isSelf(m));
  const allSelectableChecked =
    selectableMembers.length > 0 &&
    selectableMembers.every((m) => selectedIds.includes(m._id));

  const toggleSelectAll = () => {
    if (allSelectableChecked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableMembers.map((m) => m._id));
    }
  };

  const toggleSelectOne = (membershipId) => {
    setSelectedIds((prev) =>
      prev.includes(membershipId)
        ? prev.filter((item) => item !== membershipId)
        : [...prev, membershipId]
    );
  };

  const openPromoteModal = (member) => {
    setPromotingMember(member);
    setTargetRole(member.club_role || 'Member');
  };

  const handleConfirmPromote = async (e) => {
    e.preventDefault();
    if (!club || !promotingMember || !token) return;

    try {
      setIsPromoting(true);
      const res = await axios.patch(
        `${API_BASE_URL}/api/clubs/${club._id}/members/${promotingMember._id}/role`,
        { club_role: targetRole },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updatedMembership = res.data?.data;
      setMembers((prev) =>
        prev.map((m) =>
          m._id === promotingMember._id
            ? { ...m, ...(updatedMembership || {}), club_role: targetRole }
            : m
        )
      );
      setPromotingMember(null);
      toast.success(res.data?.message || `Member promoted to ${targetRole}!`);
    } catch (err) {
      console.error('Failed to promote member:', err);
      toast.error(err.response?.data?.message || 'Failed to update member role.');
    } finally {
      setIsPromoting(false);
    }
  };

  const handleConfirmKick = async () => {
    if (!club || !kickingTarget || !token) return;

    const idsToRemove = kickingTarget.bulk ? kickingTarget.ids : [kickingTarget._id];

    try {
      setIsKicking(true);
      await Promise.all(
        idsToRemove.map((membershipId) =>
          axios.delete(`${API_BASE_URL}/api/clubs/${club._id}/members/${membershipId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      );

      setMembers((prev) => prev.filter((m) => !idsToRemove.includes(m._id)));
      setSelectedIds((prev) => prev.filter((sid) => !idsToRemove.includes(sid)));
      setKickingTarget(null);
      toast.success(
        idsToRemove.length > 1
          ? `Removed ${idsToRemove.length} members from the club`
          : 'Member removed from the club'
      );
    } catch (err) {
      console.error('Failed to remove member:', err);
      toast.error(err.response?.data?.message || 'Failed to remove member.');
    } finally {
      setIsKicking(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-grey-50 font-sans text-blue-900 flex flex-col">
      <Toaster position="top-right" reverseOrder={false} />
      <TopNav />

      <div className="flex-1 flex justify-center px-4 overflow-y-auto">
        <div className="flex w-full max-w-[1200px] relative">
          <SideBar clubId={club?._id} />

          {/* Main Content Area */}
          <main className="flex-1 px-4 md:px-8 py-10 relative flex flex-col">
            {loading ? (
              <div className="flex-1 flex items-center justify-center py-20">
                <p className="text-sm font-semibold text-blue-900 animate-pulse">
                  Loading club members...
                </p>
              </div>
            ) : error || !club ? (
              <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
                <p className="text-sm font-semibold text-red-500">{error || 'Club not found'}</p>
                <Link to="/dashboard" className="text-xs font-semibold text-blue-600 hover:underline">
                  ← Back to Dashboard
                </Link>
              </div>
            ) : (
              <div className="w-full relative flex-1">
                <button
                  type="button"
                  onClick={handleBack}
                  className="absolute top-0 right-0 w-8 h-8 flex items-center justify-center border border-blue-400 rounded-full text-blue-400 hover:bg-blue-100 transition-colors z-10 cursor-pointer"
                  title="Go Back"
                >
                  <X size={16} />
                </button>

                <h2 className="text-h3 font-bold mb-2 text-blue-900">
                  Club Members — {club.club_name}
                </h2>

                <div className="flex items-center justify-between mb-6 pb-6 border-b border-grey-200">
                  <div className="max-w-2xl">
                    <p className="text-regular-body text-grey-300">
                      Manage enrolled members for your club. Promote members to leadership roles (Secretary, Treasure, President) or remove members from the roster.
                    </p>
                  </div>
                </div>

                {rankStats && (
                  <GlobalRankStatsBar rankStats={rankStats} compact={true} className="mb-5" />
                )}

                {/* Table Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                  <h3 className="text-large-body font-bold text-blue-900">
                    Roster ({filteredMembers.length})
                  </h3>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Search Bar */}
                    <div className="relative">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-grey-300"
                      />
                      <input
                        type="text"
                        placeholder="Search by name, email, or ID"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9 pr-4 py-2 bg-white border border-grey-200 rounded-md text-regular-body focus:outline-none focus:border-blue-500 w-64"
                      />
                    </div>

                    {/* Sort Button */}
                    <button
                      type="button"
                      onClick={cycleSort}
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-grey-200 rounded-md text-regular-body font-semibold text-blue-900 hover:bg-blue-50 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal size={14} />
                      Sort: {sortBy === 'newest' ? 'Newest' : sortBy === 'name' ? 'Name' : 'Role'}
                    </button>

                    {/* Prune / Kick Selected Button */}
                    <button
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={() => setKickingTarget({ bulk: true, ids: selectedIds })}
                      className="flex items-center gap-2 px-4 py-2 bg-[#fee2e2] text-error rounded-md text-regular-body font-semibold hover:bg-[#fca5a5] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <UserMinus size={14} />
                      Prune {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
                    </button>
                  </div>
                </div>

                {/* Members Table */}
                <div className="bg-white border border-grey-200 rounded-lg overflow-x-auto shadow-sm">
                  {filteredMembers.length === 0 ? (
                    <div className="p-10 text-center text-sm text-grey-300">
                      No matching club members found.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[780px]">
                      <thead>
                        <tr className="border-b border-grey-200 bg-grey-50">
                          <th className="p-4 w-12">
                            <input
                              type="checkbox"
                              checked={allSelectableChecked}
                              onChange={toggleSelectAll}
                              className="rounded border-grey-300 cursor-pointer"
                            />
                          </th>
                          <th className="p-4 text-caption font-bold text-grey-400 uppercase tracking-wider">
                            Name
                          </th>
                          <th className="p-4 text-caption font-bold text-grey-400 uppercase tracking-wider">
                            Member Since
                          </th>
                          <th className="p-4 text-caption font-bold text-grey-400 uppercase tracking-wider">
                            Academic Year
                          </th>
                          <th className="p-4 text-caption font-bold text-grey-400 uppercase tracking-wider">
                            Member ID
                          </th>
                          <th className="p-4 text-caption font-bold text-grey-400 uppercase tracking-wider">
                            Role
                          </th>
                          <th className="p-4 text-caption font-bold text-grey-400 uppercase tracking-wider text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMembers.map((member) => {
                          const userObj = typeof member.user_id === 'object' ? member.user_id : {};
                          const fullName =
                            `${userObj.firstName || ''} ${userObj.lastName || ''}`.trim() ||
                            'Club Member';
                          const selfMember = isSelf(member);
                          const creatorId =
                            typeof club?.createdBy === 'object'
                              ? club.createdBy?._id
                              : club?.createdBy;
                          const isOwnerOrAdminRow =
                            (creatorId &&
                              (userObj._id || member.user_id) &&
                              String(userObj._id || member.user_id) === String(creatorId)) ||
                            (club?.clubadmin_id &&
                              userObj.user_id &&
                              userObj.user_id === club.clubadmin_id);

                          return (
                            <tr
                              key={member._id}
                              className="border-b border-grey-50 hover:bg-blue-50/50 transition-colors"
                            >
                              <td className="p-4">
                                <input
                                  type="checkbox"
                                  disabled={selfMember}
                                  checked={selectedIds.includes(member._id)}
                                  onChange={() => toggleSelectOne(member._id)}
                                  className="rounded border-grey-300 cursor-pointer disabled:opacity-40"
                                />
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-500 font-bold text-large-body shrink-0">
                                    {getInitials(userObj.firstName, userObj.lastName)}
                                  </div>
                                  <div>
                                    <div className="font-bold text-blue-900 text-regular-body flex items-center gap-2 flex-wrap">
                                      <span>{fullName}</span>
                                      {selfMember && (
                                        <span className="text-xs font-normal text-blue-500">
                                          (You)
                                        </span>
                                      )}
                                      {isOwnerOrAdminRow ? (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                          Club Admin
                                        </span>
                                      ) : (
                                        <TierBadge
                                          tier={userObj.tier || member.tier}
                                          xp={userObj.xp ?? member.xp}
                                          showXp={true}
                                          scope="global"
                                        />
                                      )}
                                    </div>
                                    <div className="text-caption text-grey-300">
                                      {userObj.email || userObj.user_id || ''}
                                      {` • ${member.xp ?? 0} XP in this club`}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-regular-body text-blue-900">
                                {member.join_date
                                  ? new Date(member.join_date).toLocaleDateString()
                                  : '—'}
                              </td>
                              <td className="p-4 text-regular-body text-blue-900">
                                {userObj.academicYear || '—'}
                              </td>
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-grey-50 border border-grey-200 rounded text-caption text-blue-500 font-semibold">
                                  <Link2 size={10} />
                                  {member.membership_id || 'MEM'}
                                </span>
                              </td>
                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-caption font-bold ${
                                    ROLE_BADGE_STYLES[member.club_role] || ROLE_BADGE_STYLES.Member
                                  }`}
                                >
                                  <span className="w-2 h-2 rounded-full bg-current opacity-70" />
                                  {member.club_role || 'Member'}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openPromoteModal(member)}
                                    title="Promote / Change Role"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-100 hover:bg-blue-200 rounded-md transition-colors cursor-pointer"
                                  >
                                    <Award size={14} />
                                    Promote
                                  </button>
                                  <button
                                    type="button"
                                    disabled={selfMember}
                                    onClick={() => setKickingTarget(member)}
                                    title={selfMember ? 'Cannot kick yourself' : 'Kick Member'}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-error bg-[#fee2e2] hover:bg-[#fca5a5] disabled:opacity-40 rounded-md transition-colors cursor-pointer"
                                  >
                                    <UserMinus size={14} />
                                    Kick
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Footer */}
                <div className="mt-4 text-regular-body text-grey-300">
                  Showing <span className="font-bold text-blue-900">{filteredMembers.length}</span>{' '}
                  of <span className="font-bold text-blue-900">{members.length}</span> members
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Promote / Update Role Modal */}
      {promotingMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="promote-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmPromote}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="promote-modal-title" className="text-lg font-bold text-[#0b1b32]">
                Promote Member
              </h3>
              <button
                type="button"
                onClick={() => setPromotingMember(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Select a new club role for{' '}
              <span className="font-bold text-[#0b1b32]">
                {`${promotingMember.user_id?.firstName || ''} ${promotingMember.user_id?.lastName || ''}`.trim() ||
                  'this member'}
              </span>
              :
            </p>

            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#0b1b32] focus:outline-none focus:border-[#0b1b32]"
            >
              {CLUB_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPromotingMember(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPromoting}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0b1b32] hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {isPromoting ? 'Updating...' : 'Update Role'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Kick Member Confirmation Modal */}
      {kickingTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kick-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="kick-modal-title" className="text-lg font-bold text-[#0b1b32]">
                {kickingTarget.bulk ? 'Prune Selected Members' : 'Kick Member'}
              </h3>
              <button
                type="button"
                onClick={() => setKickingTarget(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              {kickingTarget.bulk ? (
                <>
                  Are you sure you want to remove{' '}
                  <span className="font-bold text-[#0b1b32]">
                    {kickingTarget.ids.length} selected members
                  </span>{' '}
                  from {club.club_name}?
                </>
              ) : (
                <>
                  Are you sure you want to kick{' '}
                  <span className="font-bold text-[#0b1b32]">
                    {`${kickingTarget.user_id?.firstName || ''} ${kickingTarget.user_id?.lastName || ''}`.trim() ||
                      'this member'}
                  </span>{' '}
                  from {club.club_name}?
                </>
              )}
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setKickingTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmKick}
                disabled={isKicking}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {isKicking ? 'Removing...' : kickingTarget.bulk ? 'Remove Members' : 'Kick Member'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
