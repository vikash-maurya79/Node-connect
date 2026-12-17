import { Router } from 'express';
import {
  createCommunityPost,
  deleteCommunityPost,
  getCompanyDirectory,
  listCommunityPosts,
  toggleLikePost,
} from '../controllers/communityController';
import { requireAuth } from '../middleware/authMiddleware';
import { uploadImage } from '../middleware/uploadMiddleware';

const router = Router();

router.get('/', listCommunityPosts);
router.get('/companies', getCompanyDirectory);
router.post('/', requireAuth, uploadImage.single('image'), createCommunityPost);
router.post('/:id/like', requireAuth, toggleLikePost);
router.delete('/:id', requireAuth, deleteCommunityPost);

export default router;
