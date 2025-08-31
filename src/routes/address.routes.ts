import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { CreateAddressDto, UpdateAddressDto, AddressParamsDto } from '../dto/address.dto';
import * as addressController from '../controllers/address.controller';

const router = Router();

// All address routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(addressController.getAddresses));
router.get('/:id', validateParams(AddressParamsDto), asyncHandler(addressController.getAddressById));
router.post('/', validateDto(CreateAddressDto), asyncHandler(addressController.createAddress));
router.put('/:id', validateParams(AddressParamsDto), validateDto(UpdateAddressDto), asyncHandler(addressController.updateAddress));
router.delete('/:id', validateParams(AddressParamsDto), asyncHandler(addressController.deleteAddress));

export default router;