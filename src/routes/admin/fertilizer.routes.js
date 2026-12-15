import { Router } from 'express';
import * as fertilizerController from '../../controllers/fertilizer.controller.js';
import { validate } from '../../middleware/validate.js';
import { uploadSingleImage } from '../../middleware/upload.js';
import {
  createFertilizerRules,
  updateFertilizerRules,
  fertilizerIdRules,
  listFertilizersRules,
  adjustCentralStockRules
} from '../../validators/fertilizer.validator.js';

const router = Router();

router
  .route('/')
  .get(listFertilizersRules, validate, fertilizerController.listFertilizers)
  .post(createFertilizerRules, validate, fertilizerController.createFertilizer);

router
  .route('/:id')
  .get(fertilizerIdRules, validate, fertilizerController.getFertilizerById)
  .patch(updateFertilizerRules, validate, fertilizerController.updateFertilizer)
  .delete(fertilizerIdRules, validate, fertilizerController.deactivateFertilizer);

router.post(
  '/:id/central-stock',
  adjustCentralStockRules,
  validate,
  fertilizerController.adjustCentralStock
);

router.post(
  '/:id/image',
  fertilizerIdRules,
  validate,
  uploadSingleImage('image'),
  fertilizerController.uploadFertilizerImage
);

router.delete(
  '/:id/image',
  fertilizerIdRules,
  validate,
  fertilizerController.deleteFertilizerImage
);

export default router;
