import express from 'express';
import multer from 'multer';
import fs from 'fs';
import { updateUserProfile, getUserProfile, uploadProfilePhoto } from '../controllers/userController.js';
import { verifyToken, authorize } from '../middleware/authMiddleware.js';

const profileUploadDir = 'uploads/profiles';
if (!fs.existsSync(profileUploadDir)) {
  fs.mkdirSync(profileUploadDir, { recursive: true });
}

const profileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, profileUploadDir),
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`;
    cb(null, safeName);
  },
});

const profileUpload = multer({
  storage: profileStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG and WEBP images allowed'), false);
    }
  },
});

const router = express.Router();

router.get('/profile/:userId', verifyToken, authorize('read', 'UserProfile'), getUserProfile);
router.put('/update-profile', verifyToken, authorize('update', 'UserProfile'), updateUserProfile);
router.post(
  '/upload-photo',
  verifyToken,
  authorize('update', 'UserProfile'),
  profileUpload.single('photo'),
  uploadProfilePhoto
);

export default router;
