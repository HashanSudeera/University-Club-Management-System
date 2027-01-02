import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import {
  Pencil,
  Trash2,
  Image as ImageIcon,
  X,
  Eye,
  EyeOff,
  Edit3,
  UserPlus,
  Check,
  ChevronDown,
  User,
  LogOut,
  MessageSquare,
  MessageSquareOff,
  Send,
  ThumbsUp,
  Heart,
  PartyPopper,
  Laugh,
  Frown,
  GripVertical,
  RotateCcw,
  ArrowLeft,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import TopNavbar from '../components/Dashboard/TopNavbar';
import SideNavbar from '../components/Dashboard/SideNavbar';
import ImageUploadModal from '../components/ImageUploadModal';
import MemberTierCard, { TierBadge } from '../components/MemberTierCard';
import ClubTierBadge from '../components/ClubTierBadge';
import UserAvatar from '../components/UserAvatar';
import { getAnnouncementTheme } from '../utils/announcementTheme';
import { useAbility } from '@casl/react';
import { useAuth } from '../context/AuthContext';
import {
  defineAbilityFor,
  toClubSubject,
  toClubCommentSubject,
  ROLE_SORT_ORDER,
} from '../rbac/ability';

const API_BASE_URL = 'http://localhost:4000';

const DEFAULT_SECTION_ORDER = ['announcements', 'events', 'activities', 'members'];

const SECTION_SCROLL_AREA_CLASS =
  'space-y-4 overflow-y-auto pr-1.5 [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400';

const normalizeSectionOrder = (rawOrder) => {
  if (!Array.isArray(rawOrder)) return DEFAULT_SECTION_ORDER;
  const valid = [...new Set(rawOrder.filter((key) => DEFAULT_SECTION_ORDER.includes(key)))];
  DEFAULT_SECTION_ORDER.forEach((key) => {
    if (!valid.includes(key)) valid.push(key);
  });
  return valid;
};

const REACTION_OPTIONS = [
  {
    type: 'like',
    Icon: ThumbsUp,
    label: 'Like',
    activeClass: 'bg-blue-50 border-blue-300 text-blue-600 shadow-xs',
    popColorClass: 'text-blue-500',
    ringClass: 'border-blue-400',
  },
  {
    type: 'love',
    Icon: Heart,
    label: 'Love',
    activeClass: 'bg-rose-50 border-rose-300 text-rose-600 shadow-xs',
    popColorClass: 'text-rose-500 fill-rose-500',
    ringClass: 'border-rose-400',
  },
  {
    type: 'celebrate',
    Icon: PartyPopper,
    label: 'Celebrate',
    activeClass: 'bg-amber-50 border-amber-300 text-amber-600 shadow-xs',
    popColorClass: 'text-amber-500',
    ringClass: 'border-amber-400',
  },
  {
    type: 'funny',
    Icon: Laugh,
    label: 'Funny',
    activeClass: 'bg-yellow-50 border-yellow-300 text-yellow-600 shadow-xs',
    popColorClass: 'text-yellow-500',
    ringClass: 'border-yellow-400',
  },
  {
    type: 'sad',
    Icon: Frown,
    label: 'Sad',
    activeClass: 'bg-indigo-50 border-indigo-300 text-indigo-600 shadow-xs',
    popColorClass: 'text-indigo-500',
    ringClass: 'border-indigo-400',
  },
];

// Helper to handle full URLs, data URLs, and relative backend paths (e.g., "uploads/banner.jpg")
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

// Extract CSS object/background position from optional #pos=x,y URL hash
const getImagePosition = (path) => {
  const match = String(path || '').match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  return match ? `${match[1]}% ${match[2]}%` : '50% 50%';
};

// Helper to get initials from a name
const getInitials = (name = 'U') => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Helper to get current logged-in user from localStorage ('user' object or JWT 'token')
const getCurrentUser = () => {
  try {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      return JSON.parse(storedUser);
    }

    const token = localStorage.getItem('token');
    if (token && token.split('.').length === 3) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    }
  } catch (err) {
    console.error('Failed to parse user info:', err);
  }
  return null;
};

function ClubPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();

  const [club, setClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Post states
  const [postTitle, setPostTitle] = useState('');
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [imageModalTarget, setImageModalTarget] = useState(null); // null | 'create' | 'edit'
  const [isPublishing, setIsPublishing] = useState(false);

  // Post Reactions & Comments states
  const [commentInputs, setCommentInputs] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [submittingCommentId, setSubmittingCommentId] = useState(null);
  const [reactingPostId, setReactingPostId] = useState(null);
  const [reactionBursts, setReactionBursts] = useState({});
  const burstTimersRef = useRef({});
  const burstSeqRef = useRef(0);

  // Edit & Delete Post modal states
  const [editingPost, setEditingPost] = useState(null);
  const [editForm, setEditForm] = useState({
    post_title: '',
    description: '',
    post_image: '',
    commentsEnabled: true,
  });
  const [isUpdatingPost, setIsUpdatingPost] = useState(false);

  const [deletingPost, setDeletingPost] = useState(null);
  const [isDeletingPost, setIsDeletingPost] = useState(false);

  // Always starts in Public View (false)
  const [isEditMode, setIsEditMode] = useState(false);

  // Modal states
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [showLogoModal, setShowLogoModal] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showMemberMenu, setShowMemberMenu] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  // Drag-and-drop section layout states (Edit Mode)
  const [draggedSection, setDraggedSection] = useState(null);
  const [dragOverSection, setDragOverSection] = useState(null);
  const [isSavingLayout, setIsSavingLayout] = useState(false);

  const memberMenuRef = useRef(null);

  const token = auth?.accessToken || localStorage.getItem('token');
  const ability = useAbility();
  const currentUser = useMemo(() => auth?.user || getCurrentUser(), [auth?.user]);
  const isGuest = !currentUser && !token;

  useEffect(() => {
    const fetchClub = async () => {
      try {
        setLoading(true);
        setError('');

        const res = await axios.get(`${API_BASE_URL}/api/clubs/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        setIsEditMode(false);
        setClub(res.data);
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to load club details.';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchClub();
    }
  }, [id, token]);

  const clubSubject = useMemo(() => toClubSubject(club), [club]);

  // Determine if the current user is already a member of this club
  const myMembership = useMemo(() => {
    if (!club || !currentUser) return null;
    const currentUserId = currentUser._id || currentUser.id || currentUser.userId;
    if (!currentUserId) return null;

    return (
      (club.membership || []).find((m) => {
        const rawUser = m.user_id || m.user || m.userId;
        const memberUserId = typeof rawUser === 'object' ? rawUser?._id : rawUser;
        return memberUserId && String(memberUserId) === String(currentUserId);
      }) || null
    );
  }, [club, currentUser]);

  // Merge live club membership role (Secretary / Treasure) into CASL ability for this page
  const clubAbility = useMemo(() => {
    if (!currentUser || !club || !myMembership) return ability;
    const baseMemberships = Array.isArray(currentUser.memberships)
      ? currentUser.memberships
      : [];
    const mergedUser = {
      ...currentUser,
      role: auth?.role || currentUser.role,
      memberships: [
        ...baseMemberships.filter(
          (m) => String(m.clubMongoId) !== String(club._id)
        ),
        {
          clubMongoId: club._id ? String(club._id) : undefined,
          clubCustomId: club.club_id,
          club_role: myMembership.club_role,
        },
      ],
    };
    return defineAbilityFor(mergedUser);
  }, [ability, auth?.role, club, currentUser, myMembership]);

  // Evaluate club management & executive permissions via CASL
  const isClubAdmin = useMemo(() => {
    if (!club) return false;
    return clubAbility.can('update', clubSubject);
  }, [clubAbility, club, clubSubject]);

  const canAssignClubAdmin = clubAbility.can('assign', 'ClubAdminAssignment');
  const canModerateClub = clubAbility.can('manage', 'ClubAdminRequest');
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [showDeleteClubConfirm, setShowDeleteClubConfirm] = useState(false);
  const [deletingClub, setDeletingClub] = useState(false);

  const handleToggleClubVisibility = async () => {
    if (!club || togglingVisibility) return;
    try {
      setTogglingVisibility(true);
      const token = auth?.accessToken || localStorage.getItem('token');
      const nextVisible = club.isVisible === false;
      const res = await axios.patch(
        `${API_BASE_URL}/api/admin/clubs/${club._id}/visibility`,
        { isVisible: nextVisible },
        { headers: token ? { Authorization: `Bearer ${token}` } : {}, withCredentials: true }
      );
      setClub((prev) => ({
        ...prev,
        isVisible: res.data?.data?.isVisible ?? nextVisible,
      }));
      toast.success(
        res.data?.message || (nextVisible ? 'Club is now visible.' : 'Club is now hidden.')
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update club visibility.');
    } finally {
      setTogglingVisibility(false);
    }
  };

  const handleDeleteClub = async () => {
    if (!club || deletingClub) return;
    try {
      setDeletingClub(true);
      const token = auth?.accessToken || localStorage.getItem('token');
      const res = await axios.delete(`${API_BASE_URL}/api/admin/clubs/${club._id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
      });
      toast.success(res.data?.message || 'Club deleted successfully.');
      setShowDeleteClubConfirm(false);
      navigate('/ClubadminRequest');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete club.');
    } finally {
      setDeletingClub(false);
    }
  };
  const canUploadPost = club ? clubAbility.can('uploadPost', clubSubject) : false;
  const canCreateClubAnnouncement = club
    ? clubAbility.can('createAnnouncement', clubSubject)
    : false;
  const canCreateClubEvent = club ? clubAbility.can('createEvent', clubSubject) : false;

  const isMember = Boolean(myMembership);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (memberMenuRef.current && !memberMenuRef.current.contains(event.target)) {
        setShowMemberMenu(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowMemberMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Edit controls only render if CASL permits updating this club AND Edit Mode is active
  const canEdit = isClubAdmin && isEditMode;

  // Per-club Secretary / Treasure creation controls (shown directly without full Edit Mode)
  const canShowAddAnnouncementBtn = isClubAdmin ? canEdit : canCreateClubAnnouncement;
  const canShowAddEventBtn = isClubAdmin ? canEdit : canCreateClubEvent;
  const canShowPublishPostBox = isClubAdmin ? canEdit : canUploadPost;

  // Full club sections unlock for enrolled members, the club's Club Admin, or Uni Admin
  const canViewAllSections = isClubAdmin || isMember;

  // Join / Leave button visibility governed by CASL join/leave rules on this club
  const canEnrollInClub = useMemo(() => {
    if (!club || isClubAdmin) return false;
    return isMember ? clubAbility.can('leave', clubSubject) : clubAbility.can('join', clubSubject);
  }, [clubAbility, club, clubSubject, isClubAdmin, isMember]);

  // Join Club -> POST /api/clubs/:id/join
  const handleJoinClub = async () => {
    if (!club || isMember || isJoining) return;

    if (!token) {
      toast.error('Please log in to join this club.');
      return;
    }

    try {
      setIsJoining(true);
      const res = await axios.post(
        `${API_BASE_URL}/api/clubs/${club._id}/join`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const newMembership = res.data?.data;
      const reward = res.data?.reward;
      const clubGamification = res.data?.clubGamification;

      setClub((prev) => ({
        ...prev,
        ...(newMembership && {
          membership: [...(prev.membership || []), newMembership],
        }),
        ...(clubGamification && {
          gamificationScore: clubGamification.gamificationScore,
          clubTier: clubGamification.clubTier,
          scoreBreakdown: clubGamification.scoreBreakdown,
        }),
      }));

      if (reward && !reward.alreadyAwarded && !reward.skipped) {
        toast.success(
          `Joined ${club.club_name}! +${reward.pointsEarned} XP earned`
        );
        if (reward.leveledUp) {
          toast.success(`Global Level Up! You reached ${reward.tier} Rank ★`);
        }
      } else {
        toast.success(res.data?.message || `Joined ${club.club_name}!`);
      }
    } catch (err) {
      console.error('Failed to join club:', err);
      toast.error(err.response?.data?.message || 'Failed to join club.');
    } finally {
      setIsJoining(false);
    }
  };

  // Leave Club -> DELETE /api/clubs/:id/leave
  const handleLeaveClub = async () => {
    if (!club || !isMember || isLeaving) return;

    if (!token) {
      toast.error('Please log in to leave this club.');
      return;
    }

    try {
      setIsLeaving(true);
      const res = await axios.delete(`${API_BASE_URL}/api/clubs/${club._id}/leave`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const currentUserId = currentUser?._id || currentUser?.id || currentUser?.userId;
      const clubGamification = res.data?.clubGamification;
      setClub((prev) => ({
        ...prev,
        membership: (prev.membership || []).filter((m) => {
          if (myMembership?._id && m._id === myMembership._id) return false;
          const rawUser = m.user_id || m.user || m.userId;
          const memberUserId = typeof rawUser === 'object' ? rawUser?._id : rawUser;
          return String(memberUserId) !== String(currentUserId);
        }),
        ...(clubGamification && {
          gamificationScore: clubGamification.gamificationScore,
          clubTier: clubGamification.clubTier,
          scoreBreakdown: clubGamification.scoreBreakdown,
        }),
      }));
      setShowLeaveConfirm(false);
      setShowMemberMenu(false);
      toast.success(res.data?.message || `You have left ${club.club_name}`);
    } catch (err) {
      console.error('Failed to leave club:', err);
      toast.error(err.response?.data?.message || 'Failed to leave club.');
    } finally {
      setIsLeaving(false);
    }
  };

  const handleToggleEditMode = (nextMode) => {
    const target = typeof nextMode === 'boolean' ? nextMode : !isEditMode;
    if (target === isEditMode) return;

    setIsEditMode(target);
    if (target) {
      toast.success('Edit Mode enabled', { id: 'view-mode-toast' });
    } else {
      toast.success('Switched to Public View', { id: 'view-mode-toast' });
    }
  };

  // Upload Club Post -> POST /api/clubs/:id/posts
  const handlePublishPost = async (e) => {
    if (e) e.preventDefault();
    if (!club || !canShowPublishPostBox) return;

    if (!postTitle.trim()) {
      toast.error('Please enter a post title.');
      return;
    }

    if (!token) {
      toast.error('Please log in with permission to upload a club post.');
      return;
    }

    try {
      setIsPublishing(true);
      const res = await axios.post(
        `${API_BASE_URL}/api/clubs/${club._id}/posts`,
        {
          post_title: postTitle.trim(),
          description: postText.trim(),
          commentsEnabled,
          ...(postImage.trim() && { post_image: postImage.trim() }),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const createdPost = res.data?.data || res.data;
      const clubGamification = res.data?.clubGamification;
      setClub((prev) => ({
        ...prev,
        club_post: [createdPost, ...(prev.club_post || [])],
        ...(clubGamification && {
          gamificationScore: clubGamification.gamificationScore,
          clubTier: clubGamification.clubTier,
          scoreBreakdown: clubGamification.scoreBreakdown,
        }),
      }));
      setPostTitle('');
      setPostText('');
      setPostImage('');
      setCommentsEnabled(true);
      toast.success(res.data?.message || 'Club post uploaded successfully!');
    } catch (err) {
      console.error('Failed to publish post:', err);
      toast.error(err.response?.data?.message || 'Failed to publish club post.');
    } finally {
      setIsPublishing(false);
    }
  };

  // Open Edit Post Modal
  const openEditModal = (post) => {
    setEditingPost(post);
    setEditForm({
      post_title: post.post_title || '',
      description: post.description || post.content || post.caption || '',
      post_image: post.post_image || post.image_path || post.image || '',
      commentsEnabled: post.commentsEnabled !== false,
    });
  };

  // Save Edited Club Post -> PUT /api/clubs/:id/posts/:postId
  const handleUpdatePost = async (e) => {
    e.preventDefault();
    if (!club || !editingPost || !canEdit) return;

    if (!editForm.post_title.trim()) {
      toast.error('Post title cannot be empty.');
      return;
    }

    if (!token) {
      toast.error('Authentication required to update posts.');
      return;
    }

    try {
      setIsUpdatingPost(true);
      const res = await axios.put(
        `${API_BASE_URL}/api/clubs/${club._id}/posts/${editingPost._id}`,
        {
          post_title: editForm.post_title.trim(),
          description: editForm.description.trim(),
          post_image: editForm.post_image.trim(),
          commentsEnabled: editForm.commentsEnabled,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updatedPost = res.data?.data || res.data;
      setClub((prev) => ({
        ...prev,
        club_post: (prev.club_post || []).map((p) =>
          p._id === editingPost._id ? updatedPost : p
        ),
      }));
      setEditingPost(null);
      toast.success(res.data?.message || 'Club post updated successfully!');
    } catch (err) {
      console.error('Failed to update post:', err);
      toast.error(err.response?.data?.message || 'Failed to update club post.');
    } finally {
      setIsUpdatingPost(false);
    }
  };

  // Confirm Delete Club Post -> DELETE /api/clubs/:id/posts/:postId
  const handleConfirmDeletePost = async () => {
    if (!club || !deletingPost || !canEdit) return;

    if (!token) {
      toast.error('Authentication required to delete posts.');
      return;
    }

    try {
      setIsDeletingPost(true);
      const res = await axios.delete(
        `${API_BASE_URL}/api/clubs/${club._id}/posts/${deletingPost._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const clubGamification = res.data?.clubGamification;
      setClub((prev) => ({
        ...prev,
        club_post: (prev.club_post || []).filter((p) => p._id !== deletingPost._id),
        ...(clubGamification && {
          gamificationScore: clubGamification.gamificationScore,
          clubTier: clubGamification.clubTier,
          scoreBreakdown: clubGamification.scoreBreakdown,
        }),
      }));
      setDeletingPost(null);
      toast.success(res.data?.message || 'Club post deleted successfully!');
    } catch (err) {
      console.error('Failed to delete post:', err);
      toast.error(err.response?.data?.message || 'Failed to delete club post.');
    } finally {
      setIsDeletingPost(false);
    }
  };

  const replacePostInState = (updatedPost) => {
    if (!updatedPost?._id) return;
    setClub((prev) => ({
      ...prev,
      club_post: (prev.club_post || []).map((p) =>
        p._id === updatedPost._id ? updatedPost : p
      ),
    }));
  };

  useEffect(() => {
    const timers = burstTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => clearTimeout(timerId));
    };
  }, []);

  const triggerReactionBurst = (postId, type) => {
    const key = `${postId}:${type}`;
    burstSeqRef.current += 1;
    const burstId = `burst-${burstSeqRef.current}`;

    if (burstTimersRef.current[key]) {
      clearTimeout(burstTimersRef.current[key]);
    }

    setReactionBursts((prev) => ({ ...prev, [key]: burstId }));

    burstTimersRef.current[key] = setTimeout(() => {
      setReactionBursts((prev) => {
        if (prev[key] !== burstId) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      delete burstTimersRef.current[key];
    }, 720);
  };

  // React to Club Post -> POST /api/clubs/:id/posts/:postId/react
  const handleReactPost = async (postId, type, wasSelected = false) => {
    if (!club || reactingPostId) return;
    if (!token) {
      toast.error('Please log in to react to posts.');
      return;
    }

    if (!wasSelected) {
      triggerReactionBurst(postId, type);
    }

    try {
      setReactingPostId(postId);
      const res = await axios.post(
        `${API_BASE_URL}/api/clubs/${club._id}/posts/${postId}/react`,
        { type },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.data) {
        replacePostInState(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update reaction.');
    } finally {
      setReactingPostId(null);
    }
  };

  // Add Comment to Club Post -> POST /api/clubs/:id/posts/:postId/comments
  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    if (!club || submittingCommentId) return;

    const text = (commentInputs[postId] || '').trim();
    if (!text) {
      toast.error('Please write a comment first.');
      return;
    }
    if (!token) {
      toast.error('Please log in to comment.');
      return;
    }

    try {
      setSubmittingCommentId(postId);
      const res = await axios.post(
        `${API_BASE_URL}/api/clubs/${club._id}/posts/${postId}/comments`,
        { text },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.data) {
        replacePostInState(res.data.data);
      }
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
      toast.success('Comment posted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add comment.');
    } finally {
      setSubmittingCommentId(null);
    }
  };

  // Delete Comment -> DELETE /api/clubs/:id/posts/:postId/comments/:commentId
  const handleDeleteComment = async (postId, commentId) => {
    if (!club || !token) return;
    try {
      const res = await axios.delete(
        `${API_BASE_URL}/api/clubs/${club._id}/posts/${postId}/comments/${commentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.data) {
        replacePostInState(res.data.data);
      }
      toast.success('Comment removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete comment.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
        {isGuest ? <Navbar /> : <TopNavbar />}
        <div className="flex flex-1">
          {!isGuest && <SideNavbar />}
          <main className="flex-1 flex items-center justify-center p-8">
            <p className="text-sm font-semibold text-gray-500">Loading club details...</p>
          </main>
        </div>
        {isGuest && <Footer />}
      </div>
    );
  }

  if (error || !club) {
    return (
      <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
        {isGuest ? <Navbar /> : <TopNavbar />}
        <div className="flex flex-1">
          {!isGuest && <SideNavbar />}
          <main className="flex-1 flex flex-col items-center justify-center p-8 gap-3">
            <p className="text-sm font-semibold text-red-500">{error || 'Club not found'}</p>
            <Link
              to={isGuest ? '/' : '/explore'}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              {isGuest ? '← Back to Home' : '← Back to Club Explore'}
            </Link>
          </main>
        </div>
        {isGuest && <Footer />}
      </div>
    );
  }

  const announcements = [...(club.announcement || [])].sort(
    (a, b) =>
      new Date(b.publishedAt || b.createdAt || 0) -
      new Date(a.publishedAt || a.createdAt || 0)
  );
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const events = isGuest
    ? (club.event || [])
        .filter(
          (ev) =>
            ev &&
            String(ev.status || '').toLowerCase() !== 'completed' &&
            (!ev.date || new Date(ev.date) >= startOfToday)
        )
        .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0))
    : club.event || [];
  const activities = [...(club.club_post || [])].sort(
    (a, b) => new Date(b.publish_date || b.createdAt || 0) - new Date(a.publish_date || a.createdAt || 0)
  );
  const isClubOwnerMember = (member) => {
    if (!club || !member) return false;
    const rawUser = member.user_id || member.user || member.userId;
    const memberUserId = typeof rawUser === 'object' ? rawUser?._id : rawUser;
    const memberCustomUserId = typeof rawUser === 'object' ? rawUser?.user_id : null;
    const creatorId = typeof club.createdBy === 'object' ? club.createdBy?._id : club.createdBy;

    if (creatorId && memberUserId && String(memberUserId) === String(creatorId)) {
      return true;
    }
    if (club.clubadmin_id && memberCustomUserId && memberCustomUserId === club.clubadmin_id) {
      return true;
    }
    return false;
  };
  const getMemberRoleRank = (member) => {
    if (isClubOwnerMember(member)) return ROLE_SORT_ORDER.length - 1;
    const rawRole = String(member?.club_role || member?.role || 'Member').trim().toLowerCase();
    return ROLE_SORT_ORDER.indexOf(rawRole);
  };
  const members = [...(club.membership || [])].sort((a, b) => {
    const roleDiff = getMemberRoleRank(b) - getMemberRoleRank(a);
    if (roleDiff !== 0) return roleDiff;
    return new Date(b.join_date || 0) - new Date(a.join_date || 0);
  });
  const sectionOrder = normalizeSectionOrder(club.section_order);
  const isCustomLayout = sectionOrder.some((key, idx) => key !== DEFAULT_SECTION_ORDER[idx]);

  const persistSectionOrder = async (nextOrder, previousOrder) => {
    if (!club?._id || !token) return;
    try {
      setIsSavingLayout(true);
      await axios.put(
        `${API_BASE_URL}/api/clubs/${club._id}`,
        { section_order: nextOrder },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Section layout saved');
    } catch (err) {
      setClub((prev) => (prev ? { ...prev, section_order: previousOrder } : prev));
      toast.error(err.response?.data?.message || 'Failed to save section layout.');
    } finally {
      setIsSavingLayout(false);
    }
  };

  const handleSectionDragStart = (e, sectionKey) => {
    if (!canEdit) return;
    setDraggedSection(sectionKey);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', sectionKey);
    const cardEl = e.currentTarget.closest('[data-section-card]');
    if (cardEl && e.dataTransfer.setDragImage) {
      e.dataTransfer.setDragImage(cardEl, 24, 24);
    }
  };

  const handleSectionDragEnd = () => {
    setDraggedSection(null);
    setDragOverSection(null);
  };

  const handleSectionDragOver = (e, sectionKey) => {
    if (!canEdit || !draggedSection || draggedSection === sectionKey) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverSection !== sectionKey) {
      setDragOverSection(sectionKey);
    }
  };

  const handleSectionDragLeave = (e, sectionKey) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverSection((prev) => (prev === sectionKey ? null : prev));
    }
  };

  const handleSectionDrop = async (e, targetKey) => {
    e.preventDefault();
    const sourceKey = draggedSection || e.dataTransfer.getData('text/plain');
    setDraggedSection(null);
    setDragOverSection(null);
    if (!canEdit || !sourceKey || sourceKey === targetKey) return;

    const previousOrder = [...sectionOrder];
    const nextOrder = [...sectionOrder];
    const fromIndex = nextOrder.indexOf(sourceKey);
    const toIndex = nextOrder.indexOf(targetKey);
    if (fromIndex === -1 || toIndex === -1) return;

    nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, sourceKey);

    setClub((prev) => (prev ? { ...prev, section_order: nextOrder } : prev));
    await persistSectionOrder(nextOrder, previousOrder);
  };

  const handleResetLayout = async () => {
    if (!canEdit || !isCustomLayout) return;
    const previousOrder = [...sectionOrder];
    const nextOrder = [...DEFAULT_SECTION_ORDER];
    setClub((prev) => (prev ? { ...prev, section_order: nextOrder } : prev));
    await persistSectionOrder(nextOrder, previousOrder);
  };

  const visibleSectionKeys = sectionOrder.filter(
    (key) => canViewAllSections || key === 'announcements' || key === 'events'
  );
  const leftColumnKeys = visibleSectionKeys.filter((_, idx) => idx % 2 === 0);
  const rightColumnKeys = visibleSectionKeys.filter((_, idx) => idx % 2 === 1);

  const getSectionCardProps = (sectionKey) => ({
    'data-section-card': sectionKey,
    style: { order: visibleSectionKeys.indexOf(sectionKey) },
    onDragOver: (e) => handleSectionDragOver(e, sectionKey),
    onDragLeave: (e) => handleSectionDragLeave(e, sectionKey),
    onDrop: (e) => handleSectionDrop(e, sectionKey),
    className: `bg-white p-6 rounded-2xl shadow-sm border flex flex-col transition-all ${
      canEdit && draggedSection === sectionKey
        ? 'opacity-60 border-dashed border-[#0b1b32]/50 scale-[0.99]'
        : canEdit && dragOverSection === sectionKey && draggedSection !== sectionKey
          ? 'border-blue-500 ring-2 ring-blue-400/40 bg-blue-50/20'
          : canEdit
            ? 'border-dashed border-slate-300 hover:border-slate-400'
            : 'border-gray-200'
    }`,
  });

  const getSectionHeaderProps = (sectionKey) => ({
    draggable: canEdit,
    onDragStart: (e) => handleSectionDragStart(e, sectionKey),
    onDragEnd: handleSectionDragEnd,
    title: canEdit ? 'Drag to reorder this section' : undefined,
    className: `flex items-center justify-between mb-4 ${
      canEdit ? 'cursor-grab active:cursor-grabbing select-none' : ''
    }`,
  });

  const renderSectionCard = (sectionKey) => {
    if (sectionKey === 'announcements') {
      return (
        <div key="announcements" {...getSectionCardProps('announcements')}>
          <div {...getSectionHeaderProps('announcements')}>
            <div className="flex items-center gap-2.5">
              {canEdit && (
                <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
              )}
              <h2 className="text-[16px] font-bold text-[#0b1b32]">Latest Announcements</h2>
              <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                {announcements.length} Active
              </span>
            </div>
            {canShowAddAnnouncementBtn && (
              <Link
                to="/announcements"
                draggable={false}
                onDragStart={(e) => e.stopPropagation()}
                className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center"
              >
                + New
              </Link>
            )}
          </div>

          <hr className="border-gray-100 mb-4" />

          {announcements.length === 0 ? (
            <div className="flex-1 bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300 flex items-center justify-center">
              <p className="text-gray-400 text-xs">No announcements posted yet.</p>
            </div>
          ) : (
            <div className={`${SECTION_SCROLL_AREA_CLASS} max-h-[360px]`}>
              {announcements.map((item) => {
                const theme = getAnnouncementTheme(item.category, item.priority);
                const CategoryIcon = theme.Icon;

                return (
                  <div
                    key={item._id}
                    className={`p-4 rounded-xl border transition-colors ${theme.cardClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${theme.iconBoxClass}`}
                      >
                        <CategoryIcon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${theme.badgeClass}`}
                            >
                              <CategoryIcon className="w-3 h-3" />
                              {item.category || theme.label}
                            </span>
                            <span className="text-[11px] text-gray-500 font-medium">
                              {item.publishedAt || item.createdAt
                                ? new Date(item.publishedAt || item.createdAt).toLocaleDateString()
                                : 'Recent'}
                            </span>
                          </div>
                        </div>

                        <h3 className="text-sm font-bold text-[#0b1b32] mb-1">
                          {item.title || 'Announcement'}
                        </h3>
                        <p className="text-xs text-gray-600 leading-relaxed">
                          {item.content || item.message || item.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (sectionKey === 'events') {
      return (
        <div key="events" {...getSectionCardProps('events')}>
          <div {...getSectionHeaderProps('events')}>
            <div className="flex items-center gap-2.5">
              {canEdit && (
                <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
              )}
              <h2 className="text-[16px] font-bold text-[#0b1b32]">Upcoming Events</h2>
              <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                {events.length} Scheduled
              </span>
            </div>
            {canShowAddEventBtn && (
              <Link
                to={`/AddEvent?clubId=${encodeURIComponent(club.club_id || club._id)}`}
                state={{ club }}
                draggable={false}
                onDragStart={(e) => e.stopPropagation()}
                className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center"
              >
                + Add Event
              </Link>
            )}
          </div>

          <hr className="border-gray-100 mb-4" />

          {events.length === 0 ? (
            <div className="flex-1 bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300 flex items-center justify-center">
              <p className="text-gray-400 text-xs">No upcoming events scheduled.</p>
            </div>
          ) : (
            <div className={`${SECTION_SCROLL_AREA_CLASS} max-h-[312px]`}>
              {events.map((event) => {
                const eventDate = event.date ? new Date(event.date) : null;
                const month = eventDate
                  ? eventDate.toLocaleString('en-US', { month: 'short' }).toUpperCase()
                  : 'TBA';
                const day = eventDate ? eventDate.getDate() : '--';

                const eventTargetId = event._id || event.event_id;
                const displayTime =
                  event.time ||
                  (eventDate
                    ? eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Time TBA');

                return (
                  <Link
                    key={eventTargetId}
                    to={`/events/${eventTargetId}`}
                    className="p-4 rounded-xl border border-gray-100 bg-[#fafbfd] hover:border-blue-200 hover:bg-blue-50/40 transition-colors flex gap-4 items-start group cursor-pointer"
                  >
                    <div className="bg-[#0b1b32] text-white rounded-xl w-12 h-14 flex flex-col items-center justify-center shrink-0 shadow-sm group-hover:bg-blue-900 transition-colors">
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                        {month}
                      </span>
                      <span className="text-lg font-bold leading-tight">{day}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0b1b32] group-hover:text-blue-700 transition-colors leading-snug">
                          {event.title || event.event_name || 'Club Event'}
                        </h3>
                        {event.category && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded shrink-0 bg-blue-100 text-blue-600">
                            {event.category}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-400 mt-1">
                        {displayTime} • {event.location || 'Campus'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (sectionKey === 'activities' && canViewAllSections) {
      return (
        <div key="activities" {...getSectionCardProps('activities')}>
          <div {...getSectionHeaderProps('activities')}>
            <div className="flex items-center gap-2.5">
              {canEdit && (
                <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
              )}
              <h2 className="text-[16px] font-bold text-[#0b1b32]">Recent Activities</h2>
            </div>
            {canEdit && (
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.stopPropagation()}
                className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                Feed Moderation
              </button>
            )}
          </div>

          {/* Create Post Box (Club Admin in Edit Mode, or Secretary / Treasure) */}
          {canShowPublishPostBox && (
            <form
              onSubmit={handlePublishPost}
              className="border border-gray-200 rounded-xl p-4 bg-[#fafbfd] mb-5 space-y-3"
            >
              <div className="flex items-start gap-3">
                <UserAvatar
                  src={currentUser?.profilePhoto}
                  name={
                    currentUser?.firstName
                      ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim()
                      : club.club_name
                  }
                  sizeClass="w-8 h-8"
                  className="mt-0.5"
                  fallbackClassName="bg-[#0b1b32] text-white text-xs font-bold"
                />
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Post title (e.g. Robotics Workshop Highlights)"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-[#0b1b32] placeholder-gray-400 focus:outline-none focus:border-[#0b1b32]"
                  />
                  <textarea
                    rows="2"
                    value={postText}
                    onChange={(e) => setPostText(e.target.value)}
                    placeholder="Share a club achievement, event highlight, or update..."
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 placeholder-gray-400 resize-none focus:outline-none focus:border-[#0b1b32]"
                  />
                </div>
              </div>

              {postImage.trim() && (
                <div className="relative pl-11">
                  <img
                    src={getImageUrl(postImage.trim())}
                    alt="Post preview"
                    className="w-full h-auto max-h-[500px] object-cover rounded-xl border border-gray-200"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPostImage('')}
                    title="Remove image"
                    className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-gray-200/70">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setImageModalTarget('create')}
                    className={`text-xs flex items-center gap-1.5 cursor-pointer px-2.5 py-1 rounded-md transition-colors ${
                      postImage
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-gray-500 hover:text-[#0b1b32]'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    {postImage ? 'Change Image' : 'Add Image'}
                  </button>

                  {/* Toggle Comments On/Off for this post */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={commentsEnabled}
                    onClick={() => setCommentsEnabled((prev) => !prev)}
                    className={`text-xs flex items-center gap-1.5 cursor-pointer px-2.5 py-1 rounded-md border transition-colors ${
                      commentsEnabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold'
                        : 'bg-slate-100 text-gray-500 border-gray-200 font-medium'
                    }`}
                  >
                    {commentsEnabled ? (
                      <MessageSquare className="w-3.5 h-3.5" />
                    ) : (
                      <MessageSquareOff className="w-3.5 h-3.5" />
                    )}
                    Comments: {commentsEnabled ? 'On' : 'Off'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isPublishing}
                  className="bg-[#0b1b32] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium px-4 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {isPublishing ? 'Publishing...' : 'Publish Post'}
                </button>
              </div>
            </form>
          )}

          {/* Activity Feed */}
          {activities.length === 0 ? (
            <div className="bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300">
              <p className="text-gray-400 text-xs">No club posts yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((post) => {
                const postImageSrc = post.post_image || post.image_path || post.image;
                const postDate = post.publish_date || post.createdAt;
                const postDesc = post.description || post.content || post.caption;

                return (
                  <div key={post._id} className="border border-gray-100 rounded-xl p-4 bg-white">
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(post.authorName || post.author?.name || club.club_name)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#0b1b32] leading-tight">
                              {post.authorName || post.author?.name || club.club_name}
                            </h4>
                            {post.post_id && (
                              <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                                {post.post_id}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">
                            {postDate ? new Date(postDate).toLocaleDateString() : 'JUST NOW'}
                          </p>
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(post)}
                            title="Edit post"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0b1b32] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPost(post)}
                            title="Delete post"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>

                    {post.post_title && (
                      <h5 className="text-sm font-bold text-[#0b1b32] mb-1">
                        {post.post_title}
                      </h5>
                    )}

                    {postDesc && (
                      <p className="text-xs text-gray-600 leading-relaxed mb-3">
                        {postDesc}
                      </p>
                    )}

                    {postImageSrc && (
                      <img
                        src={getImageUrl(postImageSrc)}
                        alt={post.post_title || 'Activity'}
                        style={{ objectPosition: getImagePosition(postImageSrc) }}
                        className="w-full h-auto max-h-[520px] object-cover rounded-xl border border-gray-100"
                      />
                    )}

                    {/* Reactions & Comments Bar */}
                    {(() => {
                      const reactions = post.reactions || [];
                      const comments = post.comments || [];
                      const currentUserId =
                        currentUser?._id || currentUser?.id || currentUser?.userId;
                      const myReaction = reactions.find((r) => {
                        const uid = typeof r.user_id === 'object' ? r.user_id?._id : r.user_id;
                        return uid && currentUserId && String(uid) === String(currentUserId);
                      });
                      const isCommentsOpen =
                        expandedComments[post._id] ?? comments.length > 0;
                      const canInteract = isMember || isClubAdmin;
                      const postAllowsComments = post.commentsEnabled !== false;

                      return (
                        <div className="mt-3 pt-3 border-t border-gray-100 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {/* Reaction Buttons */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {REACTION_OPTIONS.map((opt) => {
                                const { Icon: ReactionIcon } = opt;
                                const count = reactions.filter(
                                  (r) => r.type === opt.type
                                ).length;
                                const isSelected = myReaction?.type === opt.type;
                                const burstKey = reactionBursts[`${post._id}:${opt.type}`];

                                return (
                                  <button
                                    key={opt.type}
                                    type="button"
                                    disabled={!canInteract || reactingPostId === post._id}
                                    onClick={() => handleReactPost(post._id, opt.type, isSelected)}
                                    title={opt.label}
                                    aria-label={opt.label}
                                    className={`group relative inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all duration-150 ${
                                      isSelected
                                        ? opt.activeClass
                                        : 'bg-[#f8fafc] border-gray-200 text-gray-600 hover:bg-slate-100'
                                    } ${
                                      canInteract
                                        ? 'cursor-pointer hover:-translate-y-0.5 hover:scale-105 active:scale-90'
                                        : 'opacity-60 cursor-not-allowed'
                                    }`}
                                  >
                                    {burstKey && (
                                      <>
                                        <span
                                          key={`ring-${burstKey}`}
                                          aria-hidden="true"
                                          className={`pointer-events-none absolute inset-0 rounded-full border-2 animate-react-ring ${opt.ringClass}`}
                                        />
                                        <span
                                          key={`float-${burstKey}`}
                                          aria-hidden="true"
                                          className="pointer-events-none absolute left-1/2 -top-1 z-20 animate-react-float drop-shadow-sm"
                                        >
                                          <ReactionIcon className={`w-5 h-5 ${opt.popColorClass}`} />
                                        </span>
                                      </>
                                    )}
                                    <ReactionIcon
                                      key={burstKey ? `icon-${burstKey}` : 'icon-idle'}
                                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                        burstKey
                                          ? 'animate-react-pop'
                                          : canInteract
                                            ? 'group-hover:scale-110'
                                            : ''
                                      } ${
                                        isSelected && opt.type === 'love' ? 'fill-rose-500' : ''
                                      }`}
                                    />
                                    {count > 0 && <span>{count}</span>}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Comment Toggle / Status Pill */}
                            {postAllowsComments ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedComments((prev) => ({
                                    ...prev,
                                    [post._id]: !isCommentsOpen,
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#0b1b32] cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                {comments.length}{' '}
                                {comments.length === 1 ? 'Comment' : 'Comments'}
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400">
                                <MessageSquareOff className="w-3.5 h-3.5" />
                                Comments Off
                              </span>
                            )}
                          </div>

                          {/* Comments Section */}
                          {!postAllowsComments ? (
                            <p className="text-[11px] text-gray-400 italic">
                              Comments are turned off for this post.
                            </p>
                          ) : (
                            isCommentsOpen && (
                              <div className="space-y-2.5 bg-[#f8fafc] rounded-xl p-3 border border-gray-100">
                                {comments.length === 0 ? (
                                  <p className="text-[11px] text-gray-400">
                                    No comments yet. Be the first to comment!
                                  </p>
                                ) : (
                                  <div className="space-y-2">
                                    {comments.map((c) => {
                                      const cUser =
                                        typeof c.user_id === 'object' ? c.user_id : null;
                                      const cName = cUser?.firstName
                                        ? `${cUser.firstName} ${cUser.lastName || ''}`.trim()
                                        : 'Club Member';
                                      const canDeleteComment = clubAbility.can(
                                        'delete',
                                        toClubCommentSubject(c, club)
                                      );

                                      return (
                                        <div
                                          key={c._id}
                                          className="flex items-start justify-between gap-2 bg-white rounded-lg p-2.5 border border-gray-100"
                                        >
                                          <div className="flex items-start gap-2 min-w-0">
                                            <UserAvatar
                                              src={cUser?.profilePhoto}
                                              name={cName}
                                              sizeClass="w-6 h-6"
                                              className="mt-0.5"
                                              fallbackClassName="bg-blue-100 text-blue-700 font-bold text-[10px]"
                                            />
                                            <div className="min-w-0">
                                              <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-[#0b1b32]">
                                                  {cName}
                                                </span>
                                                <span className="text-[10px] text-gray-400">
                                                  {c.createdAt
                                                    ? new Date(c.createdAt).toLocaleDateString()
                                                    : ''}
                                                </span>
                                              </div>
                                              <p className="text-xs text-gray-600 break-words">
                                                {c.text}
                                              </p>
                                            </div>
                                          </div>

                                          {canDeleteComment && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleDeleteComment(post._id, c._id)
                                              }
                                              title="Delete comment"
                                              className="text-gray-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {canInteract && (
                                  <form
                                    onSubmit={(e) => handleAddComment(e, post._id)}
                                    className="flex items-center gap-2 pt-1"
                                  >
                                    <input
                                      type="text"
                                      value={commentInputs[post._id] || ''}
                                      onChange={(e) =>
                                        setCommentInputs((prev) => ({
                                          ...prev,
                                          [post._id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Write a comment..."
                                      className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-[#0b1b32] placeholder-gray-400 focus:outline-none focus:border-[#0b1b32]"
                                    />
                                    <button
                                      type="submit"
                                      disabled={submittingCommentId === post._id}
                                      className="bg-[#0b1b32] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Send className="w-3 h-3" />
                                      Post
                                    </button>
                                  </form>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (sectionKey === 'members' && canViewAllSections) {
      return (
        <div key="members" {...getSectionCardProps('members')}>
          <div {...getSectionHeaderProps('members')}>
              <div className="flex items-center gap-2.5 flex-wrap">
              {canEdit && (
                <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
              )}
              <h2 className="text-[16px] font-bold text-[#0b1b32]">Club Members</h2>
              <span className="text-xs text-gray-400 font-medium">
                {members.length} Enrolled
              </span>
            </div>
            {canEdit && (
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.stopPropagation()}
                className="bg-[#0b1b32] hover:bg-slate-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                + Invite
              </button>
            )}
          </div>

          <hr className="border-gray-100 mb-3" />

          {/* Regular Member Progress Card (Excluded for Club Owner / Admin) */}
          {isMember && myMembership && !isClubAdmin && !isClubOwnerMember(myMembership) && (
            <div className="mb-4">
              <MemberTierCard
                xp={myMembership.xp ?? 0}
                tier={myMembership.tier || 'Bronze'}
                userName={`${club.club_name} • ${myMembership.club_role || 'Member'}`}
              />
            </div>
          )}

          {members.length === 0 ? (
            <div className="bg-[#f4f6f9] rounded-xl p-8 text-center border border-dashed border-gray-300">
              <p className="text-gray-400 text-xs">No members enrolled yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {members.map((member, index) => {
                const u = typeof member.user_id === 'object' ? member.user_id : member.user;
                const memberName = u?.firstName
                  ? `${u.firstName} ${u.lastName || ''}`.trim()
                  : u?.name || member.name || `Member ${index + 1}`;
                const memberEmail = u?.email || member.email || '';
                const memberRole = member.club_role || member.role || 'MEMBER';
                const isOwnerOrAdminRow = isClubOwnerMember(member);

                return (
                  <div key={member._id || index} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        src={u?.profilePhoto}
                        name={memberName}
                        sizeClass="w-9 h-9"
                        fallbackClassName="bg-blue-100 text-blue-700 text-xs font-bold"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-[#0b1b32] truncate">{memberName}</p>
                          {!isOwnerOrAdminRow && (
                            <TierBadge tier={member.tier || 'Bronze'} xp={member.xp ?? 0} />
                          )}
                        </div>
                        {memberEmail && (
                          <p className="text-xs text-gray-400 truncate">{memberEmail}</p>
                        )}
                      </div>
                    </div>

                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 shrink-0 uppercase">
                      {isOwnerOrAdminRow ? 'Club Admin' : memberRole}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer */}
          <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between">
            {canEdit || canAssignClubAdmin ? (
              <Link
                to={`/clubmembermanage/${club._id}`}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {canAssignClubAdmin
                  ? `Manage Members & Admin (${members.length})`
                  : `View Full Roster (${members.length})`}
              </Link>
            ) : (
              <span className="text-xs text-gray-400">
                {members.length} Active {members.length === 1 ? 'Member' : 'Members'}
              </span>
            )}
            <span className="text-[11px] text-gray-400">
              Status: <span className="capitalize font-medium">{club.status}</span>
            </span>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-[#eef1f6] font-sans flex flex-col">
      <Toaster position="top-right" reverseOrder={false} />
      {/* Top Navigation */}
      {isGuest ? <Navbar /> : <TopNavbar />}

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        {/* Sidebar Navigation (logged-in users only) */}
        {!isGuest && <SideNavbar />}

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">
            {isGuest && (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b1b32] hover:text-blue-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Link>
            )}
            {/* ==================== ADMIN VIEW MODE SWITCHER ==================== */}
            {isClubAdmin && (
              <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isEditMode ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  <span className="text-xs font-bold text-[#0b1b32]">
                    {isEditMode ? 'Edit Mode Active' : 'Public View'}
                  </span>
                  <span className="text-xs text-gray-400 hidden sm:inline">
                    {isEditMode
                      ? '• Drag section headers to reorder windows, or update club info, posts, events, and announcements.'
                      : '• You are viewing this page as club members and visitors see it.'}
                  </span>
                </div>

                {/* Toggle Switch */}
                <div className="flex items-center gap-3">
                  {canEdit && isCustomLayout && (
                    <button
                      type="button"
                      onClick={handleResetLayout}
                      disabled={isSavingLayout}
                      className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-[#0b1b32] bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      title="Reset sections to default order"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset Layout
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleEditMode(false)}
                    className={`flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                      !isEditMode ? 'text-[#0b1b32]' : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Public View
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEditMode}
                    aria-label="Toggle Public View and Edit Mode"
                    onClick={() => handleToggleEditMode()}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0b1b32]/30 cursor-pointer ${
                      isEditMode ? 'bg-[#0b1b32]' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                        isEditMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleEditMode(true)}
                    className={`flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                      isEditMode ? 'text-[#0b1b32]' : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Mode
                  </button>
                </div>
              </div>
            )}

            {/* ==================== HIDDEN CLUB NOTICE ==================== */}
            {club.isVisible === false && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium shadow-xs">
                <div className="flex items-center gap-2">
                  <EyeOff className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    This club is currently <strong>hidden</strong> from Club Explore and Rankings.
                  </span>
                </div>
                {canModerateClub && (
                  <button
                    type="button"
                    onClick={handleToggleClubVisibility}
                    disabled={togglingVisibility}
                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {togglingVisibility ? 'Updating...' : 'Make Visible'}
                  </button>
                )}
              </div>
            )}

            {/* ==================== HERO / HEADER CARD ==================== */}
            <div className="rounded-2xl shadow-sm border border-gray-200 bg-[#0b1b32]">
              {/* Banner Image */}
              <div
                className="w-full h-52 md:h-[260px] bg-cover relative bg-slate-800 rounded-t-2xl overflow-hidden"
                style={{
                  backgroundImage: `url('${getImageUrl(club.banner_path, '/sports.jpg')}')`,
                  backgroundPosition: getImagePosition(club.banner_path),
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1b32]/80 via-black/20 to-transparent" />

                {/* Category Pill */}
                {club.category && (
                  <span className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-white/20 uppercase tracking-wider">
                    {club.category}
                  </span>
                )}

                {/* Club Tier Corner Ribbon */}
                <ClubTierBadge
                  variant="ribbon"
                  clubTier={club.clubTier}
                  score={club.gamificationScore}
                />

                {/* Edit Banner Button (Edit Mode Only) */}
                {canEdit && (
                  <button
                    onClick={() => setShowBannerModal(true)}
                    className="absolute top-4 right-16 bg-black/50 hover:bg-black/70 backdrop-blur-sm text-white text-xs font-medium px-3.5 py-2 rounded-lg border border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h4l2-2h6l2 2h4v12H3V7z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                    Edit Banner
                  </button>
                )}
              </div>

              {/* Dark Navy Club Info Bar */}
              <div className="px-6 py-4 rounded-b-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-md border-2 border-slate-700 overflow-hidden">
                      {club.logo_path ? (
                        <img
                          src={getImageUrl(club.logo_path)}
                          alt={club.club_name}
                          style={{ objectPosition: getImagePosition(club.logo_path) }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-extrabold text-[#0b1b32]">
                          {getInitials(club.club_name)}
                        </span>
                      )}
                    </div>

                    {/* Update Club Logo Button (Edit Mode Only) */}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setShowLogoModal(true)}
                        title="Update Club Logo"
                        aria-label="Update Club Logo"
                        className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-white hover:bg-slate-100 text-[#0b1b32] border border-slate-300 shadow-md flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                        {club.club_name}
                      </h1>
                    </div>
                    <p className="text-slate-300 text-xs md:text-sm max-w-md leading-snug mt-0.5">
                      {club.description || 'No description available for this club.'}
                    </p>
                  </div>
                </div>

                {/* Right: Roster Avatars + Action Buttons */}
                <div className="flex flex-wrap items-center gap-5 w-full lg:w-auto justify-between lg:justify-end">
                  <div className="flex items-center gap-3">
                    {!isGuest && (
                      <div className="flex -space-x-2">
                        {members.slice(0, 3).map((m, idx) => {
                          const u = typeof m.user_id === 'object' ? m.user_id : m.user;
                          const label = u?.firstName
                            ? `${u.firstName} ${u.lastName || ''}`
                            : u?.name || m.name || 'M';
                          return (
                            <UserAvatar
                              key={m._id || idx}
                              src={u?.profilePhoto}
                              name={label}
                              sizeClass="w-7 h-7"
                              className="border-2 border-[#0b1b32]"
                              fallbackClassName="bg-sky-400 text-[10px] font-bold text-[#0b1b32]"
                            />
                          );
                        })}
                        {members.length > 3 && (
                          <div className="w-7 h-7 rounded-full bg-slate-700 border-2 border-[#0b1b32] flex items-center justify-center text-[10px] font-semibold text-white">
                            +{members.length - 3}
                          </div>
                        )}
                      </div>
                    )}
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {club.memberCount ?? members.length} Club Members
                    </span>
                  </div>

                  {/* Guest Join Club CTA -> Register page */}
                  {isGuest && (
                    <Link
                      to="/register"
                      className="bg-[#f0c05a] hover:bg-[#e5b347] text-[#0b1b32] text-xs font-bold px-5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    >
                      <UserPlus className="w-4 h-4" />
                      Join Club
                    </Link>
                  )}

                  {/* Join Club / Joined Dropdown governed by CASL join/leave permissions */}
                  {!isGuest && canEnrollInClub && (
                    isMember ? (
                      <div className="relative" ref={memberMenuRef}>
                        <button
                          type="button"
                          onClick={() => setShowMemberMenu((prev) => !prev)}
                          aria-haspopup="menu"
                          aria-expanded={showMemberMenu}
                          className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/30 text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          Joined
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              showMemberMenu ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {showMemberMenu && (
                          <div
                            role="menu"
                            className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 text-[#0b1b32] z-40"
                          >
                            <div className="px-4 py-2 border-b border-gray-100">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                Membership
                              </p>
                              <p className="text-xs font-bold text-[#0b1b32] mt-0.5">
                                Role: {myMembership?.club_role || 'Member'}
                              </p>
                            </div>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setShowMemberMenu(false);
                                navigate(`/clubmemberprofile/${club._id}`);
                              }}
                              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#0b1b32] hover:bg-slate-50 transition-colors cursor-pointer text-left"
                            >
                              <User className="w-3.5 h-3.5 text-blue-600" />
                              Club Member Profile
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setShowMemberMenu(false);
                                setShowLeaveConfirm(true);
                              }}
                              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left border-t border-gray-100"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              Leave Club
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleJoinClub}
                        disabled={isJoining}
                        className="bg-[#f0c05a] hover:bg-[#e5b347] disabled:opacity-60 text-[#0b1b32] text-xs font-bold px-5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <UserPlus className="w-4 h-4" />
                        {isJoining ? 'Joining...' : 'Join Club'}
                      </button>
                    )
                  )}

                  {/* Admin Action Buttons (Edit Mode Only) */}
                  {canEdit && (
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link to={`/clubmanage/${club._id}`}>
                        <button className="bg-slate-800/90 hover:bg-slate-700 text-white text-xs font-medium px-4 py-2.5 rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
                          </svg>
                          Manage Club
                        </button>
                      </Link>
                    </div>
                  )}

                  {/* University Admin Moderation Controls */}
                  {canModerateClub && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleClubVisibility}
                        disabled={togglingVisibility}
                        className={`text-xs font-semibold px-3.5 py-2.5 rounded-lg border flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                          club.isVisible === false
                            ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/40'
                            : 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700'
                        }`}
                      >
                        {club.isVisible === false ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            {togglingVisibility ? 'Updating...' : 'Show Club'}
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            {togglingVisibility ? 'Updating...' : 'Hide Club'}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowDeleteClubConfirm(true)}
                        className="bg-red-600/90 hover:bg-red-600 text-white text-xs font-semibold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ==================== CLUB SECTIONS AUTO-PACKED COLUMNS ==================== */}
            <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
              <div className="contents lg:flex lg:flex-col lg:gap-6">
                {leftColumnKeys.map((sectionKey) => renderSectionCard(sectionKey))}
              </div>
              {rightColumnKeys.length > 0 && (
                <div className="contents lg:flex lg:flex-col lg:gap-6">
                  {rightColumnKeys.map((sectionKey) => renderSectionCard(sectionKey))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {isGuest && <Footer />}

      {/* ==================== UPLOAD MODALS (EDIT MODE ONLY) ==================== */}
      {canEdit && (
        <>
          {/* 1. Update Banner Modal */}
          <ImageUploadModal
            isOpen={showBannerModal}
            onClose={() => setShowBannerModal(false)}
            title="Update Club Banner"
            uploadUrl={`${API_BASE_URL}/api/clubs/${club._id}/banner`}
            method="put"
            fieldName="banner"
            initialImage={club.banner_path || ''}
            previewVariant="banner"
            onSuccess={(updatedClub) => {
              const newBanner = updatedClub?.banner_path || updatedClub?.data?.banner_path;
              if (newBanner) {
                setClub((prev) => ({ ...prev, banner_path: newBanner }));
              }
              toast.success(updatedClub?.message || 'Club banner updated successfully!');
            }}
          />

          {/* 1b. Update Logo Modal */}
          <ImageUploadModal
            isOpen={showLogoModal}
            onClose={() => setShowLogoModal(false)}
            title="Update Club Logo"
            uploadUrl={`${API_BASE_URL}/api/clubs/${club._id}/logo`}
            method="put"
            fieldName="logo"
            initialImage={club.logo_path || ''}
            previewVariant="logo"
            onSuccess={(updatedClub) => {
              const newLogo = updatedClub?.logo_path || updatedClub?.data?.logo_path;
              if (newLogo) {
                setClub((prev) => ({ ...prev, logo_path: newLogo }));
              }
              toast.success(updatedClub?.message || 'Club logo updated successfully!');
            }}
          />

          {/* 2. Edit Club Post Modal */}
          {editingPost && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-post-modal-title"
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <form
                onSubmit={handleUpdatePost}
                className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 id="edit-post-modal-title" className="text-lg font-bold text-[#0b1b32]">
                    Edit Club Post
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
                    aria-label="Close edit modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Post Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editForm.post_title}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, post_title: e.target.value }))
                      }
                      placeholder="Enter post title"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs text-[#0b1b32] focus:outline-none focus:border-[#0b1b32]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Description
                    </label>
                    <textarea
                      rows="3"
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      placeholder="Write a description for this post..."
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-700 resize-none focus:outline-none focus:border-[#0b1b32]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-gray-600">
                        Post Image
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setImageModalTarget('edit')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b1b32] bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          {editForm.post_image ? 'Change Image' : 'Add Image'}
                        </button>
                        {editForm.post_image && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm((prev) => ({ ...prev, post_image: '' }))
                            }
                            className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {editForm.post_image.trim() ? (
                      <img
                        src={getImageUrl(editForm.post_image.trim())}
                        alt="Edited post preview"
                        className="w-full h-auto max-h-72 object-cover rounded-xl border border-gray-200"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-20 rounded-xl border border-dashed border-gray-200 bg-[#fafbfd] flex items-center justify-center text-xs text-gray-400">
                        No image attached
                      </div>
                    )}
                  </div>

                  {/* Allow / Disable Comments Toggle in Edit Modal */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-semibold text-gray-600">
                      Allow member comments
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={editForm.commentsEnabled}
                      onClick={() =>
                        setEditForm((prev) => ({
                          ...prev,
                          commentsEnabled: !prev.commentsEnabled,
                        }))
                      }
                      className={`text-xs flex items-center gap-1.5 cursor-pointer px-3 py-1 rounded-lg border transition-colors ${
                        editForm.commentsEnabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold'
                          : 'bg-slate-100 text-gray-500 border-gray-200 font-medium'
                      }`}
                    >
                      {editForm.commentsEnabled ? (
                        <MessageSquare className="w-3.5 h-3.5" />
                      ) : (
                        <MessageSquareOff className="w-3.5 h-3.5" />
                      )}
                      {editForm.commentsEnabled ? 'Comments On' : 'Comments Off'}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingPost}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0b1b32] hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {isUpdatingPost ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 3. Delete Club Post Confirmation Modal */}
          {deletingPost && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-post-modal-title"
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 id="delete-post-modal-title" className="text-lg font-bold text-[#0b1b32]">
                    Delete Post
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDeletingPost(null)}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
                    aria-label="Close delete modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="font-bold text-[#0b1b32]">
                    "{deletingPost.post_title || 'this post'}"
                  </span>
                  ? This action cannot be undone.
                </p>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeletingPost(null)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeletePost}
                    disabled={isDeletingPost}
                    className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {isDeletingPost ? 'Deleting...' : 'Delete Post'}
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* 4. Post Image Picker Modal (URL + Drag & Drop) */}
          <ImageUploadModal
            isOpen={Boolean(imageModalTarget)}
            onClose={() => setImageModalTarget(null)}
            title="Select Post Image"
            previewVariant="post"
            initialImage={
              imageModalTarget === 'edit' ? editForm.post_image : postImage
            }
            onSelectImage={(selectedImg) => {
              if (imageModalTarget === 'edit') {
                setEditForm((prev) => ({ ...prev, post_image: selectedImg }));
              } else {
                setPostImage(selectedImg);
              }
              toast.success('Image attached to post');
            }}
          />
        </>
      )}

      {/* ==================== DELETE CLUB CONFIRMATION MODAL (UNI ADMIN) ==================== */}
      {showDeleteClubConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0b1b32]">
                Delete Club
              </h3>
              <button
                type="button"
                onClick={() => !deletingClub && setShowDeleteClubConfirm(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
                aria-label="Close delete club modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <span className="font-bold text-[#0b1b32]">{club.club_name}</span>?
              This will also remove its memberships, posts, and linked announcements.
              This action cannot be undone.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteClubConfirm(false)}
                disabled={deletingClub}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteClub}
                disabled={deletingClub}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50"
              >
                {deletingClub ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== LEAVE CLUB CONFIRMATION MODAL ==================== */}
      {showLeaveConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-club-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="leave-club-modal-title" className="text-lg font-bold text-[#0b1b32]">
                Leave Club
              </h3>
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
                aria-label="Close leave modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to leave{' '}
              <span className="font-bold text-[#0b1b32]">{club.club_name}</span>? You will only see announcements and upcoming events until you rejoin.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLeaveClub}
                disabled={isLeaving}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {isLeaving ? 'Leaving...' : 'Leave Club'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClubPage;