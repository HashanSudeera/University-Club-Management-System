import express from 'express';
import multer from 'multer';
import { updateUserProfile, getUserProfile, uploadProfilePhoto } from '../controllers/userController.js';
import { verifyToken, authorize } from '../middleware/authMiddleware.js';

const profileUpload = multer({
  storage: multer.memoryStorage(),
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
