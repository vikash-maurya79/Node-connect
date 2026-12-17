import { Router } from 'express';
import { createComment, listPostComments, toggleLikeComment } from '../controllers/commentController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.get('/:postId', listPostComments);
router.post('/:postId', requireAuth, createComment);
router.post('/:commentId/like', requireAuth, toggleLikeComment);

export default router;
