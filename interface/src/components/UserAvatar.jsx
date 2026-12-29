import React, { useState } from 'react';

const API_BASE_URL = 'http://localhost:4000';

/**
 * Normalizes a profile photo path or URL and parses optional `#pos=x,y` focal coordinates.
 */
const parseAvatarSrc = (raw) => {
  if (!raw || typeof raw !== 'string') {
    return { url: '', objectPosition: '50% 50%' };
  }

  const [base, hash] = raw.split('#pos=');
  let objectPosition = '50% 50%';
  if (hash) {
    const [x, y] = hash.split(',');
    if (x && y) {
      objectPosition = `${x}% ${y}%`;
    }
  }

  const trimmed = base.trim();
  if (!trimmed) {
    return { url: '', objectPosition };
  }

  const url =
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
      ? trimmed
      : `${API_BASE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;

  return { url, objectPosition };
};

const getInitials = (name = '') => {
  const clean = String(name || '').trim();
  if (!clean) return 'U';
  return clean
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

/**
 * Shared user avatar component displaying profilePhoto with focal point support
 * and graceful fallback to initials or a custom fallback icon.
 */
const UserAvatar = ({
  src,
  name = '',
  sizeClass = 'w-9 h-9',
  shapeClass = 'rounded-full',
  className = '',
  fallbackClassName = 'bg-blue-100 text-blue-700 font-bold text-xs',
  fallbackIcon = null,
}) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const { url, objectPosition } = parseAvatarSrc(src);
  const showImage = Boolean(url) && failedUrl !== url;

  if (showImage) {
    return (
      <img
        src={url}
        alt={name ? `${name} avatar` : 'User avatar'}
        onError={() => setFailedUrl(url)}
        style={{ objectPosition }}
        className={`${sizeClass} ${shapeClass} object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${shapeClass} flex items-center justify-center shrink-0 ${fallbackClassName} ${className}`}
      title={name || undefined}
    >
      {fallbackIcon || getInitials(name)}
    </div>
  );
};

export default UserAvatar;
