import React, { useState, useEffect } from "react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { useAbility, Can } from "@casl/react";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import ImageUploadModal from "../components/ImageUploadModal";
import MemberTierCard, { TierBadge } from "../components/MemberTierCard";

const API_BASE_URL = "http://localhost:4000";
const API = `${API_BASE_URL}/api/users`;

const GLOBAL_TIER_THEMES = {
  Bronze: {
    bannerStyle: {
      background: "linear-gradient(135deg, #2b180b 0%, #6b3d1c 55%, #3a200d 100%)",
    },
    ringColor: "#CD7F32",
    barColor: "#CD7F32",
    badgeBg: "#F7EBDD",
    badgeText: "#8A4F16",
  },
  Silver: {
    bannerStyle: {
      background: "linear-gradient(135deg, #334155 0%, #64748b 52%, #475569 100%)",
    },
    ringColor: "#CBD5E1",
    barColor: "#64748B",
    badgeBg: "#F1F5F9",
    badgeText: "#334155",
  },
  Gold: {
    bannerStyle: {
      background: "linear-gradient(135deg, #422b04 0%, #9a670a 55%, #4d3204 100%)",
    },
    ringColor: "#FFD700",
    barColor: "#E2B33C",
    badgeBg: "#FBF3DB",
    badgeText: "#7A5A06",
  },
  Default: {
    bannerStyle: {
      background: "linear-gradient(135deg, #000c1a 0%, #0B1F44 100%)",
    },
    ringColor: "#E2B33C",
    barColor: "#E2B33C",
    badgeBg: "#FBF3DB",
    badgeText: "#7A5A06",
  },
};

const calculateGlobalTier = (xp = 0) => {
  if (xp >= 650) return "Gold";
  if (xp >= 350) return "Silver";
  return "Bronze";
};

const resolvePhotoUrl = (path) => {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("blob:") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const getPhotoPosition = (path) => {
  const match = String(path || "").match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  return match ? `${match[1]}% ${match[2]}%` : "50% 50%";
};

// Small helper components

const DefaultAvatar = () => (
  <svg viewBox="0 0 24 24" className="h-full w-full text-[#8A94A8]" fill="currentColor">
    <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.2 0-7.5 2.2-7.5 5v1h15v-1c0-2.8-3.3-5-7.5-5Z" />
  </svg>
);

const PencilIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const EyeIcon = ({ open }) =>
  open ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.5 6 10 6c1.5 0 2.8-.3 4-.8" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );

const LockIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const CheckIcon = ({ done }) => (
  <span
    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
      done ? "bg-[#E2B33C] text-[#0B1F44]" : "border border-[#C5CCDA] text-transparent"
    }`}
  >
    ✓
  </span>
);

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-[#0B1730] placeholder-[#A3ACBD] outline-none transition focus:border-[#0B1F44] focus:ring-4 focus:ring-[#0B1F44]/10";

const Field = ({ label, error, hint, children }) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium text-[#33405A]">{label}</label>
    {children}
    {error ? (
      <p className="mt-1.5 text-xs text-red-600">{error}</p>
    ) : hint ? (
      <p className="mt-1.5 text-xs text-[#7B869B]">{hint}</p>
    ) : null}
  </div>
);

const Section = ({ title, subtitle, children }) => (
  <section className="border-t border-[#E6EAF2] pt-6 first:border-t-0 first:pt-0">
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-[#0B1730]">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-[#7B869B]">{subtitle}</p>}
    </div>
    {children}
  </section>
);

const LockedInput = ({ value, placeholder }) => (
  <div className="relative">
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      readOnly
      disabled
      className={`${inputBase} cursor-not-allowed border-[#E6EAF2] bg-[#F4F6FA] pr-10 text-[#6B768C]`}
    />
    <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[#A3ACBD]">
      <LockIcon />
    </span>
  </div>
);

const PasswordInput = ({ name, value, onChange, show, onToggle, error, placeholder, autoComplete }) => (
  <div className="relative">
    <input
      type={show ? "text" : "password"}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className={`${inputBase} pr-12 ${error ? "border-red-400" : "border-[#D9DFEA]"}`}
    />
    <button
      type="button"
      onClick={onToggle}
      aria-label={show ? "Hide password" : "Show password"}
      className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#7B869B] hover:text-[#0B1F44]"
    >
      <EyeIcon open={show} />
    </button>
  </div>
);

// Main component

function UserProfile() {
  const { auth, setAuth } = useAuth();
  const ability = useAbility();

  const emptyForm = { firstName: "", lastName: "", phone: "", address: "" };
  const emptyPw = { newPassword: "", confirmPassword: "" };

  const [formData, setFormData] = useState(emptyForm);
  const [savedData, setSavedData] = useState(emptyForm);
  const [readOnly, setReadOnly] = useState({ universityEmail: "", year: "", photo: "" });
  const [globalGamification, setGlobalGamification] = useState({
    xp: auth?.user?.xp ?? 0,
    tier: auth?.user?.tier || "Bronze",
  });
  const [memberships, setMemberships] = useState([]);
  const [xpHistory, setXpHistory] = useState([]);
  const [passwords, setPasswords] = useState(emptyPw);
  const [showPw, setShowPw] = useState({ newPassword: false, confirmPassword: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const token = auth?.accessToken || localStorage.getItem("token");
  const userId = auth?.user?.id || auth?.user?._id;
  const canViewXp = ability.can("viewMemberRank", "Ranking");

  // Load user details, global reputation stats, and XP history
  useEffect(() => {
    const fetchUserData = async () => {
      if (!userId || !token) {
        setLoading(false);
        return;
      }
      try {
        const [profileRes, meRes, historyRes] = await Promise.all([
          axios.get(`${API}/profile/${userId}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          canViewXp
            ? axios
                .get(`${API_BASE_URL}/api/auth/me`, {
                  headers: { Authorization: `Bearer ${token}` },
                })
                .catch(() => null)
            : Promise.resolve(null),
          canViewXp
            ? axios
                .get(`${API_BASE_URL}/api/auth/xp-history`, {
                  headers: { Authorization: `Bearer ${token}` },
                })
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        const data = profileRes.data;
        const loaded = {
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          phone: data.phone || "",
          address: data.address || "",
        };
        setFormData(loaded);
        setSavedData(loaded);
        setReadOnly({
          universityEmail:
            data.universityEmail || data.email || auth?.user?.universityEmail || auth?.user?.email || "",
          year: data.year || data.academicYear || "",
          photo: data.profilePhoto || data.profileImage || data.avatar || "",
        });

        const meData = meRes?.data;
        const resolvedXp = meData?.xp ?? data.xp ?? 0;
        const resolvedTier = meData?.tier || data.tier || calculateGlobalTier(resolvedXp);
        setGlobalGamification({ xp: resolvedXp, tier: resolvedTier });
        if (meData) {
          setMemberships(
            (meData.memberships || []).filter((m) => m.club_id && typeof m.club_id === "object")
          );
        }

        setXpHistory(historyRes?.data?.data || []);
        setImgFailed(false);
      } catch (error) {
        console.error("Loading error:", error);
        toast.error("Could not load your profile. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    if (auth) fetchUserData();
  }, [auth, userId, token, canViewXp]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/[^\d+\s]/g, "");
    setFormData((prev) => ({ ...prev, phone: value }));
    setErrors((prev) => ({ ...prev, phone: "" }));
  };

  const handlePwChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // Persist selected photo from ImageUploadModal
  const handlePhotoUpload = async (selectedImage) => {
    if (!userId || !token) {
      toast.error("Please log in first.");
      return;
    }

    const previousPhoto = readOnly.photo;
    setReadOnly((prev) => ({ ...prev, photo: selectedImage }));
    setImgFailed(false);
    setUploading(true);

    try {
      const res = await axios.post(
        `${API}/upload-photo`,
        { userId, profilePhoto: selectedImage },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }
      );
      const serverUrl = res.data?.photo || res.data?.profilePhoto || selectedImage;
      setReadOnly((prev) => ({ ...prev, photo: serverUrl }));
      setAuth((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profilePhoto: serverUrl,
              },
            }
          : prev
      );
      toast.success("Profile photo updated");
    } catch (error) {
      console.error("Photo upload error:", error);
      setReadOnly((prev) => ({ ...prev, photo: previousPhoto }));
      toast.error(error?.response?.data?.message || "Could not upload your photo. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!formData.firstName.trim()) e.firstName = "First name is required";
    if (!formData.lastName.trim()) e.lastName = "Last name is required";
    if (!formData.address.trim()) e.address = "Address is required";

    const phoneDigits = formData.phone.replace(/\D/g, "");
    if (!phoneDigits) e.phone = "Phone number is required";
    else if (phoneDigits.length !== 10) e.phone = "Enter a valid phone number";

    if (passwords.newPassword || passwords.confirmPassword) {
      if (passwords.newPassword.length < 8) e.newPassword = "Use at least 8 characters";
      if (passwords.confirmPassword !== passwords.newPassword) e.confirmPassword = "Passwords do not match";
    }
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();

    const v = validate();
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }
    if (!userId || !token) {
      toast.error("Please log in first.");
      return;
    }

    const payload = {
      userId,
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
    };
    if (passwords.newPassword) payload.password = passwords.newPassword;

    setSaving(true);
    try {
      const res = await axios.put(`${API}/update-profile`, payload, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      if (res.status === 200) {
        const cleanData = {
          firstName: payload.firstName,
          lastName: payload.lastName,
          phone: payload.phone,
          address: payload.address,
        };
        setFormData(cleanData);
        setSavedData(cleanData);
        setPasswords(emptyPw);
        setShowPw({ newPassword: false, confirmPassword: false });
        if (res.data?.user) {
          setAuth((prev) =>
            prev
              ? {
                  ...prev,
                  user: {
                    ...prev.user,
                    firstName: res.data.user.firstName,
                    lastName: res.data.user.lastName,
                    phone: res.data.user.phone,
                    address: res.data.user.address,
                  },
                }
              : prev
          );
        }
        toast.success("Profile updated successfully");
      }
    } catch (error) {
      console.error("Update error:", error);
      toast.error(error?.response?.data?.message || "Could not update your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setFormData(savedData);
    setPasswords(emptyPw);
    setShowPw({ newPassword: false, confirmPassword: false });
    setErrors({});
  };

  const fullName = `${savedData.firstName} ${savedData.lastName}`.trim() || "Your name";

  const resolvedGlobalTier = canViewXp
    ? calculateGlobalTier(globalGamification.xp)
    : null;
  const activeCardTheme =
    (resolvedGlobalTier && GLOBAL_TIER_THEMES[resolvedGlobalTier]) ||
    GLOBAL_TIER_THEMES.Default;

  const hasChanges = Boolean(
    Object.keys(formData).some((key) => formData[key].trim() !== savedData[key].trim()) ||
      passwords.newPassword.trim() ||
      passwords.confirmPassword.trim()
  );

  const checklist = [
    { label: "Name", done: !!(savedData.firstName && savedData.lastName) },
    { label: "Profile photo", done: !!readOnly.photo },
    { label: "Phone number", done: !!savedData.phone },
    { label: "Address", done: !!savedData.address },
  ];
  const percent = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);

  const cls = (name) => `${inputBase} ${errors[name] ? "border-red-400" : "border-[#D9DFEA]"}`;

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
      <Navbar />

      <Toaster
        position="top-center"
        containerStyle={{ top: 90 }}
        toastOptions={{
          duration: 3000,
          style: {
            background: "#0B1F44",
            color: "#fff",
            borderRadius: "14px",
            fontSize: "14px",
            padding: "14px 20px",
            boxShadow: "0 20px 50px rgba(11,31,68,0.35)",
          },
          success: { iconTheme: { primary: "#E2B33C", secondary: "#0B1F44" } },
          error: {
            style: { background: "#DC2626", color: "#fff" },
            iconTheme: { primary: "#fff", secondary: "#DC2626" },
          },
        }}
      />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0B1730]">Account settings</h1>
          <p className="mt-1 text-sm text-[#7B869B]">Manage your personal details, global ranking, and password.</p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[310px_1fr]">
          {/* Left side: tier-themed banner, avatar picker & completeness */}
          <aside className="overflow-hidden rounded-2xl border border-[#E6EAF2] bg-white shadow-sm lg:sticky lg:top-24">
            <div className="h-24 relative transition-all duration-300" style={activeCardTheme.bannerStyle}>
              {canViewXp && resolvedGlobalTier && (
                <div className="absolute top-3 right-3">
                  <TierBadge
                    tier={resolvedGlobalTier}
                    xp={globalGamification.xp}
                    scope="global"
                  />
                </div>
              )}
            </div>
            <div className="px-6 pb-6 text-center">
              <div className="group relative -mt-[4.5rem] mx-auto h-36 w-36">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(true)}
                  disabled={uploading}
                  aria-label="Change profile photo"
                  style={{ boxShadow: `0 0 0 3px ${activeCardTheme.ringColor}, 0 10px 25px rgba(11,31,68,0.18)` }}
                  className="relative block h-full w-full overflow-hidden rounded-full border-4 border-white bg-[#E9EDF5] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0B1F44]/40 cursor-pointer transition-all duration-300"
                >
                  {readOnly.photo && !imgFailed ? (
                    <img
                      src={resolvePhotoUrl(readOnly.photo)}
                      alt={fullName}
                      style={{ objectPosition: getPhotoPosition(readOnly.photo) }}
                      onError={() => setImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <DefaultAvatar />
                  )}

                  <span
                    className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#0B1F44]/60 text-white transition-opacity duration-200 ${
                      uploading ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                    }`}
                  >
                    {uploading ? (
                      <span className="h-7 w-7 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <>
                        <PencilIcon />
                        <span className="text-xs font-medium">Change photo</span>
                      </>
                    )}
                  </span>
                </button>
              </div>

              <h2 className="mt-5 text-xl font-semibold text-[#0B1730]">{loading ? "Loading…" : fullName}</h2>
              <p className="mt-1 break-all text-sm text-[#7B869B]">
                {readOnly.universityEmail || (loading ? "" : "No university email found")}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
                {readOnly.year && (
                  <span
                    style={{
                      backgroundColor: activeCardTheme.badgeBg,
                      color: activeCardTheme.badgeText,
                    }}
                    className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
                  >
                    {readOnly.year}
                  </span>
                )}
              </div>

              <div className="mt-6 border-t border-[#E6EAF2] pt-5 text-left">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-[#33405A]">Profile completeness</span>
                  <span className="font-semibold text-[#0B1F44]">{percent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#E9EDF5]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${percent}%`, backgroundColor: activeCardTheme.barColor }}
                  />
                </div>
                <ul className="mt-4 space-y-2">
                  {checklist.map((item) => (
                    <li key={item.label} className="flex items-center gap-2.5 text-sm text-[#52607A]">
                      <CheckIcon done={item.done} />
                      <span className={item.done ? "" : "text-[#7B869B]"}>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Member Tier Card directly below Profile completeness */}
              <Can I="viewMemberRank" a="Ranking">
                <div className="mt-5 border-t border-[#E6EAF2] pt-5 text-left">
                  <MemberTierCard
                    xp={globalGamification.xp}
                    tier={resolvedGlobalTier || "Bronze"}
                    scope="global"
                    userName={`${fullName} • Global Score (${memberships.length} ${
                      memberships.length === 1 ? "Club" : "Clubs"
                    })`}
                    className="!p-4"
                  />
                </div>
              </Can>
            </div>
          </aside>

          {/* Right column: edit form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-2xl border border-[#E6EAF2] bg-white p-6 shadow-sm sm:p-7"
          >
            <Section title="Personal details" subtitle="This is how your name appears across Club Link.">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="First name" error={errors.firstName}>
                  <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} className={cls("firstName")} />
                </Field>
                <Field label="Last name" error={errors.lastName}>
                  <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} className={cls("lastName")} />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Address" error={errors.address}>
                    <input type="text" name="address" value={formData.address} onChange={handleChange} className={cls("address")} />
                  </Field>
                </div>
              </div>
            </Section>

            <Section title="Contact & academic" subtitle="Your phone is shared with club organisers. University details can’t be changed.">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Phone number" error={errors.phone}>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handlePhoneChange}
                    placeholder="07X XXX XXXX"
                    className={cls("phone")}
                  />
                </Field>
                <Field label="Academic year">
                  <LockedInput value={readOnly.year} placeholder="Not set" />
                </Field>
                <div className="md:col-span-2">
                  <Field label="University email">
                    <LockedInput value={readOnly.universityEmail} placeholder="Not set" />
                  </Field>
                </div>
              </div>
            </Section>

            <Section title="Password" subtitle="Leave both fields empty to keep your current password.">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="New password" error={errors.newPassword} hint="At least 8 characters.">
                  <PasswordInput
                    name="newPassword"
                    value={passwords.newPassword}
                    onChange={handlePwChange}
                    show={showPw.newPassword}
                    onToggle={() => setShowPw((p) => ({ ...p, newPassword: !p.newPassword }))}
                    error={errors.newPassword}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Confirm new password" error={errors.confirmPassword}>
                  <PasswordInput
                    name="confirmPassword"
                    value={passwords.confirmPassword}
                    onChange={handlePwChange}
                    show={showPw.confirmPassword}
                    onToggle={() => setShowPw((p) => ({ ...p, confirmPassword: !p.confirmPassword }))}
                    error={errors.confirmPassword}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />
                </Field>
              </div>
            </Section>

            <div className="flex flex-col-reverse items-stretch gap-3 border-t border-[#E6EAF2] pt-5 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={!hasChanges || saving}
                className="rounded-full px-5 py-3 text-sm font-semibold text-[#52607A] transition hover:bg-[#F4F6FA] disabled:cursor-not-allowed disabled:opacity-70"
              >
                Discard changes
              </button>
              <button
                type="submit"
                disabled={!hasChanges || saving || loading}
                className="rounded-full bg-[#0B1F44] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#13306A] focus:outline-none focus:ring-4 focus:ring-[#0B1F44]/20 disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </div>

        {/* Recent XP Activity Log */}
        {xpHistory.length > 0 && (
          <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-[#E6EAF2]">
            <h2 className="text-lg font-bold text-[#031428] mb-4">Recent Club XP Activity</h2>
            <div className="divide-y divide-gray-100">
              {xpHistory.map((log) => (
                <div key={log._id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#031428]">
                      {log.action.replace(/_/g, " ")}
                      {log.clubId?.club_name ? ` — ${log.clubId.club_name}` : ""}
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
      </main>

      <ImageUploadModal
        isOpen={showPhotoModal}
        onClose={() => setShowPhotoModal(false)}
        title="Update Profile Photo"
        previewVariant="logo"
        folder="user-avatar"
        initialImage={readOnly.photo}
        onSelectImage={handlePhotoUpload}
      />
    </div>
  );
}

export default UserProfile;
