import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { AddToWishlistDto, WishlistItemParamsDto } from '../dto/wishlist.dto';
import { getWishlist, addToWishlist, removeFromWishlist, clearWishlist } from '../controllers/wishlist.controller';

const router = Router();

// All wishlist routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(getWishlist));
router.post('/items', validateDto(AddToWishlistDto), asyncHandler(addToWishlist));
router.delete('/items/:id', validateParams(WishlistItemParamsDto), asyncHandler(removeFromWishlist));
router.delete('/', asyncHandler(clearWishlist));

export default router;
