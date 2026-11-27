import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import {
  X,
  Image as ImageIcon,
  ExternalLink,
  RefreshCw,
  Award,
  BarChart3,
  Shield,
} from 'lucide-react';
import TopNav from '../components/Dashboard/TopNavbar';
import SideBar from '../components/Dashboard/ClubmanageSide';
import ImageUploadModal from '../components/ImageUploadModal';
import ClubGamificationCard from '../components/ClubGamificationCard';
import ClubTierBadge from '../components/ClubTierBadge';
import { useAuth } from '../context/AuthContext';
import { useAbility } from '@casl/react';
import { toClubSubject } from '../rbac/ability';

const API_BASE_URL = 'http://localhost:4000';

const DEFAULT_CATEGORIES = [
  'Technology',
  'Sports',
  'Academic',
  'Cultural',
  'Arts & Photography',
  'Social & Volunteer',
];

const getImageUrl = (path) => {
  if (!path) return '';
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

export default function ClubManage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const ability = useAbility();

  const activeTab = searchParams.get('tab') === 'statistics' ? 'statistics' : 'profile';

  const token = auth?.accessToken || localStorage.getItem('token');
  const adminUserId = auth?.user?.user_id;

  const [club, setClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingStats, setRefreshingStats] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [savedData, setSavedData] = useState({
    club_name: '',
    category: '',
    description: '',
    logo_path: '',
    banner_path: '',
  });
  const [formData, setFormData] = useState(savedData);

  const [imageModalMode, setImageModalMode] = useState(null); // null | 'logo' | 'banner'

  const applyClubPayload = (fetchedClub) => {
    const initial = {
      club_name: fetchedClub.club_name || '',
      category: fetchedClub.category || '',
      description: fetchedClub.description || '',
      logo_path: fetchedClub.logo_path || '',
      banner_path: fetchedClub.banner_path || '',
    };

    setClub(fetchedClub);
    setSavedData(initial);
    setFormData(initial);
  };

  useEffect(() => {
    let ignore = false;

    const loadClubDetails = async () => {
      try {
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
          if (!ignore) {
            setError('No club identifier found for your account.');
            setLoading(false);
          }
          return;
        }

        if (ignore) return;

        if (!fetchedClub) {
          setError('Club not found.');
          return;
        }

        applyClubPayload(fetchedClub);
      } catch (err) {
        if (ignore) return;
        const msg = err.response?.data?.message || 'Failed to load club details.';
        setError(msg);
        toast.error(msg);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadClubDetails();
    return () => {
      ignore = true;
    };
  }, [id, adminUserId, token]);

  const handleRefreshStats = async () => {
    try {
      setRefreshingStats(true);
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
      }
      if (fetchedClub) {
        applyClubPayload(fetchedClub);
        toast.success('Club statistics refreshed!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to refresh statistics.');
    } finally {
      setRefreshingStats(false);
    }
  };

  const hasChanges = useMemo(
    () =>
      formData.club_name !== savedData.club_name ||
      formData.category !== savedData.category ||
      formData.description !== savedData.description ||
      formData.logo_path !== savedData.logo_path ||
      formData.banner_path !== savedData.banner_path,
    [formData, savedData]
  );

  const categoryOptions = useMemo(() => {
    const list = [...DEFAULT_CATEGORIES];
    if (formData.category && !list.includes(formData.category)) {
      list.unshift(formData.category);
    }
    return list;
  }, [formData.category]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveChanges = async () => {
    if (!club) return;
    if (!formData.club_name.trim()) {
      toast.error('Club name is required.');
      return;
    }
    if (!formData.category.trim()) {
      toast.error('Club category is required.');
      return;
    }
    if (!token || !ability.can('update', toClubSubject(club))) {
      toast.error('You do not have permission to edit this club.');
      return;
    }

    try {
      setSaving(true);
      const res = await axios.put(
        `${API_BASE_URL}/api/clubs/${club._id}`,
        {
          club_name: formData.club_name.trim(),
          category: formData.category.trim(),
          description: formData.description,
          logo_path: formData.logo_path,
          banner_path: formData.banner_path,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const updated = res.data?.data || {};
      const nextSaved = {
        club_name: updated.club_name ?? formData.club_name.trim(),
        category: updated.category ?? formData.category.trim(),
        description: updated.description ?? formData.description,
        logo_path: updated.logo_path ?? formData.logo_path,
        banner_path: updated.banner_path ?? formData.banner_path,
      };

      setClub((prev) => ({ ...prev, ...updated }));
      setSavedData(nextSaved);
      setFormData(nextSaved);
      toast.success(res.data?.message || 'Club details updated successfully!');
    } catch (err) {
      console.error('Error updating club details:', err);
      toast.error(err.response?.data?.message || 'Failed to save club changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setFormData(savedData);
    toast('Changes discarded');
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
          <main className="flex-1 px-8 py-10 relative flex flex-col">
            {loading ? (
              <div className="flex-1 flex items-center justify-center py-20">
                <p className="text-sm font-semibold text-blue-900 animate-pulse">
                  Loading club details...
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
              <div className="max-w-4xl relative flex-1">
                {/* Close Button */}
                <button
                  type="button"
                  onClick={handleBack}
                  className="absolute top-0 right-0 w-8 h-8 flex items-center justify-center border border-blue-400 rounded-full text-blue-400 hover:bg-blue-100 transition-colors cursor-pointer"
                  title="Go Back"
                >
                  <X size={16} />
                </button>

                <div className="flex flex-wrap items-center gap-3 mb-2 pr-10">
                  <h2 className="text-h3 font-bold">
                    {activeTab === 'statistics' ? 'Club Statistics' : 'Club Profile'}
                  </h2>
                  {club.club_id && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900">
                      {club.club_id}
                    </span>
                  )}
                  <Link
                    to={`/club/${club._id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500 hover:underline"
                  >
                    View Public Page
                    <ExternalLink size={12} />
                  </Link>
                </div>

                {activeTab === 'statistics' ? (
                  <div className="space-y-6 pb-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-regular-body text-grey-300 max-w-2xl">
                        Track your club&apos;s gamification rank, live score breakdown, and tier progression across members, events, activities, and regular member rank bonuses.
                      </p>
                      <button
                        type="button"
                        onClick={handleRefreshStats}
                        disabled={refreshingStats}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-xs font-semibold text-blue-900 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw size={13} className={refreshingStats ? 'animate-spin' : ''} />
                        {refreshingStats ? 'Refreshing...' : 'Refresh Stats'}
                      </button>
                    </div>

                    <ClubGamificationCard
                      gamificationScore={club.gamificationScore ?? 0}
                      clubTier={club.clubTier}
                      scoreBreakdown={club.scoreBreakdown || {}}
                      clubName={club.club_name}
                    />

                    {/* Scoring Rules & Tier Roadmap */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="bg-white rounded-2xl border border-blue-100 p-5 space-y-3 shadow-xs">
                        <div className="flex items-center gap-2">
                          <Award size={18} className="text-blue-600" />
                          <h3 className="text-base font-bold text-[#0b1b32]">
                            Club Scoring Rules
                          </h3>
                        </div>
                        <ul className="space-y-2 text-xs text-gray-600">
                          <li className="flex items-center justify-between py-1.5 border-b border-gray-100">
                            <span>Enrolled Member</span>
                            <span className="font-bold text-[#0b1b32]">+10 pts / member</span>
                          </li>
                          <li className="flex items-center justify-between py-1.5 border-b border-gray-100">
                            <span>Event Hosted</span>
                            <span className="font-bold text-[#0b1b32]">+50 pts / event</span>
                          </li>
                          <li className="flex items-center justify-between py-1.5 border-b border-gray-100">
                            <span>Activity Post / Announcement</span>
                            <span className="font-bold text-[#0b1b32]">+15 pts / item</span>
                          </li>
                          <li className="flex items-center justify-between py-1.5">
                            <span>Regular Member Rank Bonus (Owner excluded)</span>
                            <span className="font-bold text-[#0b1b32]">
                              +5 Bronze • +20 Silver • +50 Gold
                            </span>
                          </li>
                        </ul>
                      </div>

                      <div className="bg-white rounded-2xl border border-blue-100 p-5 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-[#0b1b32]">
                            Club Tier Milestones
                          </h3>
                          <Link
                            to="/ranking"
                            className="text-xs font-semibold text-blue-600 hover:underline"
                          >
                            Club Leaderboard →
                          </Link>
                        </div>
                        <div className="space-y-2 text-xs">
                          {[
                            { name: 'Bronze Club', range: '0 – 299 pts' },
                            { name: 'Silver Club', range: '300 – 799 pts' },
                            { name: 'Gold Club', range: '800 – 1,499 pts' },
                            { name: 'Legend Club', range: '1,500+ pts' },
                          ].map((tierRow) => {
                            const isCurrent = club.clubTier === tierRow.name;
                            return (
                              <div
                                key={tierRow.name}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                                  isCurrent
                                    ? 'bg-blue-50 border-blue-300'
                                    : 'bg-[#f8fafc] border-gray-100'
                                }`}
                              >
                                <ClubTierBadge clubTier={tierRow.name} size="sm" />
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-gray-600">
                                    {tierRow.range}
                                  </span>
                                  {isCurrent && (
                                    <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                                      Current
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-regular-body text-grey-300 max-w-2xl mb-10">
                      Personalize your club&apos;s public profile to stand out to the university community. Update your name, category, logo, cover image, and bio.
                    </p>

                    {/* Form Fields */}
                <div className="space-y-8">
                  {/* Club Name & Category */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
                    <div>
                      <label
                        htmlFor="club_name"
                        className="block text-large-body text-blue-500 font-semibold mb-2"
                      >
                        Club Name
                      </label>
                      <input
                        id="club_name"
                        name="club_name"
                        type="text"
                        value={formData.club_name}
                        onChange={handleChange}
                        className="w-full bg-blue-100 text-blue-900 p-3 rounded-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition-shadow"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="category"
                        className="block text-large-body text-blue-500 font-semibold mb-2"
                      >
                        Category
                      </label>
                      <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        className="w-full bg-blue-100 text-blue-900 p-3 rounded-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition-shadow"
                      >
                        {categoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <hr className="border-blue-300/30" />

                  {/* Logo */}
                  <div>
                    <h4 className="text-large-body text-blue-500 font-semibold mb-1">Logo</h4>
                    <p className="text-regular-body text-grey-300 mb-3">
                      We recommend an image at least 512px x 512px
                    </p>
                    <div className="flex flex-wrap items-center gap-5">
                      <div className="w-20 h-20 rounded-full bg-blue-100 border-2 border-blue-200 overflow-hidden flex items-center justify-center shrink-0">
                        {formData.logo_path ? (
                          <img
                            src={getImageUrl(formData.logo_path)}
                            alt="Club logo"
                            style={{ objectPosition: getImagePosition(formData.logo_path) }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon size={24} className="text-blue-400" />
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setImageModalMode('logo')}
                          className="bg-blue-500 text-white px-6 py-2 rounded-md text-regular-body font-semibold hover:bg-blue-600 transition-colors cursor-pointer"
                        >
                          Change Club Logo
                        </button>
                        {formData.logo_path && (
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, logo_path: '' }))}
                            className="bg-blue-100 text-error px-6 py-2 rounded-md text-regular-body font-semibold hover:bg-blue-200 transition-colors cursor-pointer"
                          >
                            Remove Club Logo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <hr className="border-blue-300/30" />

                  {/* Cover Image (Banner) */}
                  <div>
                    <h4 className="text-large-body text-blue-500 font-semibold mb-1">
                      Cover Image
                    </h4>
                    <p className="text-regular-body text-grey-300 mb-3">
                      Displayed as your club cover image on your club page and dashboard card (recommended 1200px x 400px)
                    </p>

                    <div className="max-w-2xl space-y-3">
                      <div className="w-full h-44 rounded-lg bg-blue-100 border border-blue-200 overflow-hidden flex items-center justify-center">
                        {formData.banner_path ? (
                          <img
                            src={getImageUrl(formData.banner_path)}
                            alt="Club cover"
                            style={{ objectPosition: getImagePosition(formData.banner_path) }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 text-blue-400">
                            <ImageIcon size={32} />
                            <span className="text-xs font-medium">No cover image set</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setImageModalMode('banner')}
                          className="bg-blue-500 text-white px-6 py-2 rounded-md text-regular-body font-semibold hover:bg-blue-600 transition-colors cursor-pointer"
                        >
                          Change Cover Image
                        </button>
                        {formData.banner_path && (
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, banner_path: '' }))}
                            className="bg-blue-100 text-error px-6 py-2 rounded-md text-regular-body font-semibold hover:bg-blue-200 transition-colors cursor-pointer"
                          >
                            Remove Cover Image
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <hr className="border-blue-300/30" />

                  {/* Editable Description */}
                  <div className="pb-8">
                    <h4 className="text-large-body text-blue-500 font-semibold mb-1">
                      Description
                    </h4>
                    <p className="text-regular-body text-grey-300 mb-3">
                      Tell students what your organization is about and why they should join.
                    </p>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      className="w-full max-w-2xl h-32 bg-blue-100 text-blue-900 p-3 rounded-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition-shadow resize-none"
                    />
                  </div>
                </div>

                {/* Dynamic Pop-up Unsaved Changes Footer */}
                <div
                  className={`sticky bottom-10 mt-10 max-w-3xl flex items-center justify-between border border-blue-200 bg-grey-50/95 backdrop-blur-md px-6 py-4 rounded-lg shadow-lg transition-all duration-300 ease-in-out z-10 ${
                    hasChanges
                      ? 'opacity-100 translate-y-0 visible'
                      : 'opacity-0 translate-y-8 invisible pointer-events-none'
                  }`}
                >
                  <span className="text-large-body text-blue-900 font-semibold">
                    You have unsaved changes.
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={saving}
                      className="px-4 py-2 rounded-md text-regular-body font-semibold text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveChanges}
                      disabled={saving}
                      className="bg-blue-500 text-white px-6 py-2 rounded-md text-regular-body font-semibold hover:bg-blue-600 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
                  </>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Image Upload & Position Modal for Logo / Cover Image */}
      <ImageUploadModal
        isOpen={Boolean(imageModalMode)}
        onClose={() => setImageModalMode(null)}
        title={imageModalMode === 'logo' ? 'Update Club Logo' : 'Update Cover Image'}
        previewVariant={imageModalMode === 'logo' ? 'logo' : 'banner'}
        initialImage={imageModalMode === 'logo' ? formData.logo_path : formData.banner_path}
        onSelectImage={(selectedImg) => {
          if (imageModalMode === 'logo') {
            setFormData((prev) => ({ ...prev, logo_path: selectedImg }));
            toast.success('Logo ready — click Save Changes to apply');
          } else {
            setFormData((prev) => ({ ...prev, banner_path: selectedImg }));
            toast.success('Cover image ready — click Save Changes to apply');
          }
        }}
      />
    </div>
  );
}
