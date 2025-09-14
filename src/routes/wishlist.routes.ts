import { Router } from 'express';

import { getWishlist, addToWishlist, removeFromWishlist, clearWishlist } from '../controllers/wishlist.controller';
import { AddToWishlistDto, WishlistItemParamsDto } from '../dto/wishlist.dto';
import { authenticate } from '../middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateDto, validateParams } from '../middleware/validation.middleware';

const router = Router();

/**
 * @openapi
 * /wishlist:
 *   get:
 *     tags: [Wishlist]
 *     summary: Get wishlist items
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Wishlist array
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WishlistResponse' }
 *   delete:
 *     tags: [Wishlist]
 *     summary: Clear wishlist
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Cleared
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WishlistResponse' }
 * /wishlist/items:
 *   post:
 *     tags: [Wishlist]
 *     summary: Add product to wishlist
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product_id: { type: string }
 *     responses:
 *       201:
 *         description: Added
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WishlistResponse' }
 * /wishlist/items/{id}:
 *   delete:
 *     tags: [Wishlist]
 *     summary: Remove wishlist item
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Removed
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WishlistResponse' }
 */

// All wishlist routes require authentication
router.use(authenticate);

router.get('/', asyncHandler(getWishlist));
router.post('/items', validateDto(AddToWishlistDto), asyncHandler(addToWishlist));
router.delete('/items/:id', validateParams(WishlistItemParamsDto), asyncHandler(removeFromWishlist));
router.delete('/', asyncHandler(clearWishlist));

export default router;
