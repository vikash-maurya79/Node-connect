import { Router } from 'express';
import {
  getUserProfile,
  listInterviewees,
  listInterviewers,
  updateMyProfile,
  uploadAvatar,
  uploadUserResume,
} from '../controllers/userController';
import { requireAuth } from '../middleware/authMiddleware';
import { uploadImage, uploadResume } from '../middleware/uploadMiddleware';

const router = Router();

router.get('/interviewees', requireAuth, listInterviewees);
router.get('/interviewers', requireAuth, listInterviewers);
router.put('/profile', requireAuth, updateMyProfile);
router.post('/upload-avatar', requireAuth, uploadImage.single('avatar'), uploadAvatar);
router.post('/upload-resume', requireAuth, uploadResume.single('resume'), uploadUserResume);
router.get('/:id', requireAuth, getUserProfile);

export default router;
