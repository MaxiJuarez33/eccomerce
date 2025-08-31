import { Router } from 'express';
import { authenticate } from '../middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { AddToCartDto, UpdateCartItemDto, CartItemParamsDto } from '../dto/cart.dto';
import { getCart, addToCart, updateCartItem, removeFromCart, clearCart } from '../controllers/cart.controller';

const router = Router();

/**
 * @openapi
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Get current user's cart with items
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Cart structure
 *   delete:
 *     tags: [Cart]
 *     summary: Clear cart
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       204: { description: Cleared }
 * /cart/items:
 *   post:
 *     tags: [Cart]
 *     summary: Add product to cart
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product_id: { type: string }
 *               quantity: { type: integer, minimum: 1 }
 *     responses:
 *       201: { description: Added }
 * /cart/items/{id}:
 *   put:
 *     tags: [Cart]
 *     summary: Update cart item quantity
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantity: { type: integer, minimum: 1 }
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Cart]
 *     summary: Remove cart item
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Removed }
 */

// All cart routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(getCart));
router.post('/items', validateDto(AddToCartDto), asyncHandler(addToCart));
router.put('/items/:id', validateParams(CartItemParamsDto), validateDto(UpdateCartItemDto), asyncHandler(updateCartItem));
router.delete('/items/:id', validateParams(CartItemParamsDto), asyncHandler(removeFromCart));
router.delete('/', asyncHandler(clearCart));

export default router;