import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { AddToCartDto, UpdateCartItemDto, CartItemParamsDto } from '../dto/cart.dto';
import { getCart, addToCart, updateCartItem, removeFromCart, clearCart } from '../controllers/cart.controller';

const router = Router();

// All cart routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(getCart));
router.post('/items', validateDto(AddToCartDto), asyncHandler(addToCart));
router.put('/items/:id', validateParams(CartItemParamsDto), validateDto(UpdateCartItemDto), asyncHandler(updateCartItem));
router.delete('/items/:id', validateParams(CartItemParamsDto), asyncHandler(removeFromCart));
router.delete('/', asyncHandler(clearCart));

export default router;