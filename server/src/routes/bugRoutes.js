import { Router } from 'express';
import {
  createBug,
  deleteBug,
  getBug,
  listBugs,
  listSimilarBugs,
  updateBug,
} from '../controllers/bugController.js';

const router = Router();

router.post('/', createBug);
router.get('/', listBugs);
// Must come before '/:id', or "similar" would be read as a bug id.
router.get('/similar', listSimilarBugs);
router.get('/:id', getBug);
router.put('/:id', updateBug);
router.delete('/:id', deleteBug);

export default router;
