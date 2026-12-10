import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { listIdeas, getIdea, createIdea, updateIdea, deleteIdea, voteIdea, ideaInsights, myDashboard } from '../controllers/ideaController.js';

const router = Router();

router.use(authenticate); // every idea route needs a logged-in user

router.get('/', listIdeas);
router.post('/', createIdea);
router.get('/dashboard/me', myDashboard);
router.get('/:id', getIdea);
router.put('/:id', updateIdea);
router.delete('/:id', deleteIdea);
router.post('/:id/vote', voteIdea);
router.get('/:id/insights', ideaInsights);

export default router;
