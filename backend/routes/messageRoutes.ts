import { Router } from 'express';
import { getRoomMessages, postRoomMessage, uploadChatImage } from '../controllers/messageController';
import { requireAuth } from '../middleware/authMiddleware';
import { uploadImage } from '../middleware/uploadMiddleware';

const router = Router();

router.get('/:roomId', requireAuth, getRoomMessages);
router.post('/:roomId/upload', requireAuth, uploadImage.single('image'), uploadChatImage);
router.post('/:roomId', requireAuth, uploadImage.single('image'), postRoomMessage);

export default router;
