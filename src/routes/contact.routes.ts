import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { 
  CreateContactMessageDto, 
  UpdateContactMessageDto,
  GetContactMessagesQueryDto,
  ContactMessageParamsDto,
  ReplyContactMessageDto
} from '../dto/contact.dto';
import * as contactController from '../controllers/contact.controller';

const router = Router();

// Endpoint público para enviar mensajes de contacto
router.post(
  '/',
  validateDto(CreateContactMessageDto),
  asyncHandler(contactController.createContactMessage)
);

// Endpoint público para obtener tipos de consulta
router.get(
  '/inquiry-types',
  asyncHandler(contactController.getInquiryTypes)
);

// Endpoints admin para gestionar mensajes (ADMIN ONLY)
router.get(
  '/admin/messages',
  authenticate,
  requireAdmin,
  asyncHandler(contactController.getContactMessages)
);

router.get(
  '/admin/messages/:id',
  authenticate,
  requireAdmin,
  validateParams(ContactMessageParamsDto),
  asyncHandler(contactController.getContactMessageById)
);

router.put(
  '/admin/messages/:id',
  authenticate,
  requireAdmin,
  validateParams(ContactMessageParamsDto),
  validateDto(UpdateContactMessageDto),
  asyncHandler(contactController.updateContactMessage)
);

router.post(
  '/admin/messages/:id/reply',
  authenticate,
  requireAdmin,
  validateParams(ContactMessageParamsDto),
  validateDto(ReplyContactMessageDto),
  asyncHandler(contactController.replyToContactMessage)
);

export default router;
