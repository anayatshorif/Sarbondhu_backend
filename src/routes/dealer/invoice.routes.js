import { Router } from 'express';
import * as invoiceController from '../../controllers/invoice.controller.js';
import { validate } from '../../middleware/validate.js';
import { createInvoiceRules, listInvoicesRules } from '../../validators/invoice.validator.js';

const router = Router();

router
  .route('/')
  .get(listInvoicesRules, validate, invoiceController.listInvoices)
  .post(createInvoiceRules, validate, invoiceController.createInvoice);

export default router;
