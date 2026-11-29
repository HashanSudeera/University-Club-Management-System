import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import Navbar from '../components/Navbar';
import MemberTierCard, { TierBadge, GlobalRankStatsBar } from '../components/MemberTierCard';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = 'http://localhost:4000';

function UserProfile() {
  const { auth, setAuth } = useAuth();
  const token = auth?.accessToken || localStorage.getItem('token');

  const initialFormState = {
    firstName: auth?.user?.firstName || '',
    lastName: auth?.user?.lastName || '',
    academicYear: auth?.user?.academicYear || '1st Year',
    universityEmail: auth?.user?.email || '',
    address: '',
  };

  const [formData, setFormData] = useState(initialFormState);
  const [globalGamification, setGlobalGamification] = useState({ xp: 0, tier: 'Bronze' });
  const [rankStats, setRankStats] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [xpHistory, setXpHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;

    const fetchProfileAndXp = async () => {
      try {
        const [profileRes, historyRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${API_BASE_URL}/api/auth/xp-history`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const u = profileRes.data;
        if (u) {
          setFormData({
            firstName: u.firstName || '',
            lastName: u.lastName || '',
            academicYear: u.academicYear || '1st Year',
            universityEmail: u.email || '',
            address: u.address || '',
          });
          setGlobalGamification({
            xp: u.xp ?? 0,
            tier: u.tier || 'Bronze',
          });
          setRankStats(u.rankStats || null);
          setMemberships(u.memberships || []);
        }
        setXpHistory(historyRes.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      }
    };

    fetchProfileAndXp();
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Please log in to update your profile.');
      return;
    }

    try {
      setSaving(true);
      const res = await axios.put(
        `${API_BASE_URL}/api/auth/me`,
        {
          firstName: formData.firstName,
          lastName: formData.lastName,
          academicYear: formData.academicYear,
          address: formData.address,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data?.user) {
        setAuth((prev) =>
          prev
            ? {
                ...prev,
                user: {
                  ...prev.user,
                  firstName: res.data.user.firstName,
                  lastName: res.data.user.lastName,
                  academicYear: res.data.user.academicYear,
                },
              }
            : prev
        );
      }
      toast.success(res.data?.message || 'Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearAll = () => {
    setFormData((prev) => ({
      ...prev,
      firstName: '',
      lastName: '',
      address: '',
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <Toaster position="top-right" reverseOrder={false} />
      <Navbar />

      <div className="max-w-4xl mx-auto p-6 md:p-8 font-sans space-y-6 mt-4">
        {/* Per-Club Separate Progress Cards + Final Global Score Section */}
        <div className="bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#031428]">My Club Progress Cards</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Separate Bronze, Silver, and Gold progress card for each club you joined
              </p>
            </div>
            <Link to="/explore" className="text-xs font-semibold text-blue-600 hover:underline">
              Explore Clubs →
            </Link>
          </div>

          {memberships.length === 0 ? (
            <div className="bg-gray-50 rounded-xl p-5 text-center border border-dashed border-gray-200">
              <p className="text-sm text-gray-500">
                Join a club to unlock a club progress card and build your Global Reputation Score.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberships.map((m) => {
                const clubInfo = typeof m.club_id === 'object' ? m.club_id : null;
                const clubLabel = clubInfo?.club_name || 'Club Membership';
                return (
                  <Link
                    key={m._id}
                    to={clubInfo?._id ? `/clubmemberprofile/${clubInfo._id}` : '/explore'}
                  >
                    <MemberTierCard
                      xp={m.xp ?? 0}
                      tier={m.tier || 'Bronze'}
                      userName={`${clubLabel} • ${m.club_role || 'Member'}`}
                      className="h-full hover:opacity-95 transition-opacity"
                    />
                  </Link>
                );
              })}
            </div>
          )}

          {/* Finally: Profile Global Score & Rank Counts */}
          <div className="pt-4 border-t border-gray-100 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-lg font-bold text-[#031428]">My Global Reputation Score</h3>
                <p className="text-xs text-gray-500">
                  Total score combined across all {memberships.length}{' '}
                  {memberships.length === 1 ? 'joined club' : 'joined clubs'}
                </p>
              </div>
              <TierBadge
                tier={globalGamification.tier}
                xp={globalGamification.xp}
                showXp={true}
                scope="global"
              />
            </div>

            <MemberTierCard
              xp={globalGamification.xp}
              tier={globalGamification.tier}
              scope="global"
              userName={`${`${formData.firstName} ${formData.lastName}`.trim() || 'Member'} • Global Reputation Score`}
            />

            {rankStats && <GlobalRankStatsBar rankStats={rankStats} />}
          </div>
        </div>

        {/* Personal Info Form Card */}
        <div className="bg-white text-[#111827] p-8 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Personal info</h1>
            <span className="px-4 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 rounded-full">
              {auth?.role || 'Member'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 tracking-wider uppercase mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Enter your display name"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-[#F9FAFB] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 tracking-wider uppercase mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Enter your last name"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-[#F9FAFB] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 tracking-wider uppercase mb-2">
                  Academic Year
                </label>
                <select
                  name="academicYear"
                  value={formData.academicYear}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-[#F9FAFB] focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 tracking-wider uppercase mb-2">
                  University E-mail
                </label>
                <input
                  type="email"
                  name="universityEmail"
                  value={formData.universityEmail}
                  disabled
                  placeholder="Enter your email"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 tracking-wider uppercase mb-2">
                Your Address
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter your address"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-[#F9FAFB] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
              />
            </div>

            <hr className="border-gray-100 my-8" />

            <div className="flex items-center gap-6 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-[#111827] text-white font-medium rounded-full hover:bg-gray-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {saving ? 'Updating...' : 'Update profile'}
              </button>

              <button
                type="button"
                onClick={handleClearAll}
                className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                Clear all
              </button>
            </div>
          </form>
        </div>

        {/* Recent XP Activity Log */}
        {xpHistory.length > 0 && (
          <div className="bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-[#031428] mb-4">Recent Club XP Activity</h2>
            <div className="divide-y divide-gray-100">
              {xpHistory.map((log) => (
                <div key={log._id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#031428]">
                      {log.action.replace(/_/g, ' ')}
                      {log.clubId?.club_name ? ` — ${log.clubId.club_name}` : ''}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full text-xs">
                    +{log.points} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default UserProfile;
