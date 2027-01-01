import express from 'express';
import multer from 'multer';
import { verifyToken } from '../middleware/authMiddleware.js';
import {
  CLOUDINARY_FOLDER_KEYS,
  isCloudinaryConfigured,
  uploadMulterFileToCloudinary,
  uploadImageValueToCloudinary,
  extractCloudinaryPublicId,
} from '../utils/cloudinary.js';

const router = express.Router();

const USER_UPLOADABLE_FOLDERS = new Set([
  'user-avatar',
  'club-logo',
  'club-banner',
  'club-post',
  'event-poster',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG and WEBP images allowed'), false);
    }
  },
});

router.post(
  '/',
  verifyToken,
  (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      return upload.single('file')(req, res, (err) => {
        if (err) {
          return res.status(400).json({ success: false, message: err.message });
        }
        return next();
      });
    }
    return next();
  },
  async (req, res) => {
    try {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          success: false,
          message: 'Cloudinary is not configured on the server.',
        });
      }

      const folderKey = String(req.body?.folder || '').trim().toLowerCase();
      if (!USER_UPLOADABLE_FOLDERS.has(folderKey)) {
        return res.status(400).json({
          success: false,
          message: `Invalid upload folder. Allowed values: ${Array.from(USER_UPLOADABLE_FOLDERS).join(', ')}`,
        });
      }

      const targetFolder = CLOUDINARY_FOLDER_KEYS[folderKey];

      let url = null;
      if (req.file) {
        url = await uploadMulterFileToCloudinary(req.file, targetFolder);
      } else if (req.body?.image) {
        const rawImage = String(req.body.image).trim();
        if (!rawImage) {
          return res.status(400).json({ success: false, message: 'Image data is required.' });
        }
        if (rawImage.startsWith('data:image/')) {
          url = await uploadImageValueToCloudinary(rawImage, targetFolder);
        } else {
          return res.status(400).json({
            success: false,
            message: 'Only local image files or image data URIs can be uploaded here.',
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Please provide an image file or base64 image data.',
        });
      }

      return res.status(200).json({
        success: true,
        url,
        public_id: extractCloudinaryPublicId(url),
        folder: targetFolder,
      });
    } catch (error) {
      console.error('Cloudinary Upload Error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to upload image to Cloudinary.',
      });
    }
  }
);

export default router;
