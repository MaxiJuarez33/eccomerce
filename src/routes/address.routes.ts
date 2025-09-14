import { Router } from 'express';

import * as addressController from '../controllers/address.controller';
import { CreateAddressDto, UpdateAddressDto, AddressParamsDto } from '../dto/address.dto';
import { authenticate } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';

const router = Router();

/**
 * @openapi
 * /addresses:
 *   get:
 *     tags: [Addresses]
 *     summary: List user addresses
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Addresses
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Address' }
 *   post:
 *     tags: [Addresses]
 *     summary: Create address
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/Address' }
 *     responses:
 *       201: { description: Created }
 * /addresses/{id}:
 *   get:
 *     tags: [Addresses]
 *     summary: Get address by ID
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Address
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Address' }
 *       404: { description: Not found }
 *   put:
 *     tags: [Addresses]
 *     summary: Update address
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Addresses]
 *     summary: Delete address
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Deleted }
 */

// All address routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(addressController.getAddresses));
router.get('/:id', validateParams(AddressParamsDto), asyncHandler(addressController.getAddressById));
router.post('/', validateDto(CreateAddressDto), asyncHandler(addressController.createAddress));
router.put('/:id', validateParams(AddressParamsDto), validateDto(UpdateAddressDto), asyncHandler(addressController.updateAddress));
router.delete('/:id', validateParams(AddressParamsDto), asyncHandler(addressController.deleteAddress));

export default router;