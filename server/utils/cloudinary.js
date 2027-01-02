import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary from CLOUDINARY_URL in server/.env and enforce HTTPS URLs.
cloudinary.config({ secure: true });

export const CLOUDINARY_FOLDERS = {
  USER_AVATAR: 'ClubLink/user-avatar',
  CLUB_LOGO: 'ClubLink/club-logo',
  CLUB_BANNER: 'ClubLink/club-banner',
  CLUB_POST: 'ClubLink/club-post',
  EVENT_POSTER: 'ClubLink/event-poster',
  TICKETS: 'ClubLink/tickets',
};

export const CLOUDINARY_FOLDER_KEYS = {
  'user-avatar': CLOUDINARY_FOLDERS.USER_AVATAR,
  'club-logo': CLOUDINARY_FOLDERS.CLUB_LOGO,
  'club-banner': CLOUDINARY_FOLDERS.CLUB_BANNER,
  'club-post': CLOUDINARY_FOLDERS.CLUB_POST,
  'event-poster': CLOUDINARY_FOLDERS.EVENT_POSTER,
  tickets: CLOUDINARY_FOLDERS.TICKETS,
};

const POS_HASH_REGEX = /#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/;

const extractPositionHash = (value = '') => {
  const match = String(value).match(POS_HASH_REGEX);
  return match ? match[0] : '';
};

const stripPositionHash = (value = '') => String(value).replace(POS_HASH_REGEX, '');

export const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_URL && cloudinary.config().cloud_name);

export const isCloudinaryUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(stripPositionHash(url.trim()));
    return parsed.hostname === 'res.cloudinary.com' || parsed.hostname.endsWith('.res.cloudinary.com');
  } catch {
    return false;
  }
};

export const extractCloudinaryPublicId = (url) => {
  if (!isCloudinaryUrl(url)) return null;
  try {
    const parsed = new URL(stripPositionHash(url.trim()));
    const match = parsed.pathname.match(/\/upload\/(?:v\d+\/)?(.+)$/);
    if (!match || !match[1]) return null;
    return match[1].replace(/\.[a-zA-Z0-9]+$/, '');
  } catch {
    return null;
  }
};

export const uploadBufferToCloudinary = (buffer, folder, options = {}) =>
  new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      return reject(new Error('Cloudinary is not configured on the server.'));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );

    uploadStream.end(buffer);
  });

export const uploadMulterFileToCloudinary = async (file, folder, options = {}) => {
  if (!file) return null;

  if (file.buffer) {
    const result = await uploadBufferToCloudinary(file.buffer, folder, options);
    return result?.secure_url || null;
  }

  if (file.path) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder,
        resource_type: 'image',
        ...options,
      });
      return result?.secure_url || null;
    } finally {
      if (fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch {
          // ignore temp cleanup failure
        }
      }
    }
  }

  return null;
};

export const uploadImageValueToCloudinary = async (value, folder, options = {}) => {
  if (value === undefined || value === null) return value;

  const raw = String(value).trim();
  if (!raw) return raw;

  const posHash = extractPositionHash(raw);
  const cleanValue = stripPositionHash(raw);

  // Only upload base64 data URIs from local device uploads; keep existing HTTP(S)/legacy paths untouched.
  if (!cleanValue.startsWith('data:image/')) {
    return raw;
  }

  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured on the server.');
  }

  const result = await cloudinary.uploader.upload(cleanValue, {
    folder,
    resource_type: 'image',
    ...options,
  });

  return `${result.secure_url}${posHash}`;
};

export const deleteFromCloudinary = async (url) => {
  if (!isCloudinaryConfigured() || !isCloudinaryUrl(url)) {
    return { skipped: true };
  }

  const publicId = extractCloudinaryPublicId(url);
  if (!publicId) {
    return { skipped: true };
  }

  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (error) {
    console.error(`[Cloudinary] Failed to delete asset ${publicId}:`, error.message);
    return { error: error.message };
  }
};

export const areSameStoredAsset = (previousUrl, nextUrl) => {
  if (!previousUrl || !nextUrl) return false;
  const prevClean = stripPositionHash(String(previousUrl).trim());
  const nextClean = stripPositionHash(String(nextUrl).trim());
  if (!prevClean || !nextClean) return false;
  if (prevClean === nextClean) return true;

  if (isCloudinaryUrl(prevClean) && isCloudinaryUrl(nextClean)) {
    const prevId = extractCloudinaryPublicId(prevClean);
    const nextId = extractCloudinaryPublicId(nextClean);
    return Boolean(prevId && nextId && prevId === nextId);
  }

  return false;
};

export const deleteStoredAsset = async (url) => {
  if (!url || typeof url !== 'string') return { skipped: true };
  const cleanUrl = stripPositionHash(url.trim());
  if (!cleanUrl || cleanUrl.startsWith('data:')) return { skipped: true };

  if (isCloudinaryUrl(cleanUrl)) {
    return deleteFromCloudinary(cleanUrl);
  }

  // Safely clean up legacy local files stored under server/uploads/ or server/tickets/
  const normalized = cleanUrl.replace(/\\/g, '/').replace(/^\/+/, '');
  const allowedLocalRoots = ['uploads', 'tickets'];
  const matchedRoot = allowedLocalRoots.find((root) => normalized.startsWith(`${root}/`));
  if (matchedRoot) {
    const rootDir = path.resolve(process.cwd(), matchedRoot);
    const resolvedPath = path.resolve(process.cwd(), normalized);
    if (resolvedPath.startsWith(rootDir + path.sep) && fs.existsSync(resolvedPath)) {
      try {
        fs.unlinkSync(resolvedPath);
        return { deletedLocal: true, path: normalized };
      } catch (error) {
        console.error(`[Cleanup] Failed to delete local file ${normalized}:`, error.message);
        return { error: error.message };
      }
    }
  }

  return { skipped: true };
};

export const deleteReplacedAsset = async (previousUrl, nextUrl) => {
  if (!previousUrl || areSameStoredAsset(previousUrl, nextUrl)) {
    return { skipped: true };
  }
  return deleteStoredAsset(previousUrl);
};

export default cloudinary;
