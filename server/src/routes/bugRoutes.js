import { Router } from 'express';
import {
  createBug,
  deleteBug,
  getBug,
  listBugs,
  updateBug,
} from '../controllers/bugController.js';

const router = Router();

router.post('/', createBug);
router.get('/', listBugs);
router.get('/:id', getBug);
router.put('/:id', updateBug);
router.delete('/:id', deleteBug);

export default router;
