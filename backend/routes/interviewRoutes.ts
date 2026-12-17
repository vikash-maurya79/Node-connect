import { Router } from 'express';
import {
  createInterview,
  deleteInterview,
  getInterviewByRoom,
  listInterviews,
  respondToInterview,
  updateInterviewStatus,
} from '../controllers/interviewController';
import { requireAuth, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.get('/', requireAuth, listInterviews);
router.get('/room/:roomId', requireAuth, getInterviewByRoom);
router.post('/', requireAuth, requireRole('interviewer'), createInterview);
router.patch('/:id/respond', requireAuth, requireRole('interviewee'), respondToInterview);
router.patch('/:id/status', requireAuth, requireRole('interviewer'), updateInterviewStatus);
router.delete('/:id', requireAuth, requireRole('interviewer'), deleteInterview);

export default router;
