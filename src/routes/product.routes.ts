import { Router } from 'express';
import { authenticate, requireAdmin, optionalAuth, validateDto, validateQuery, validateParams, asyncHandler } from '../middleware';
import { CreateProductDto, UpdateProductDto, GetProductsQueryDto, ProductParamsDto } from '../dto/product.dto';
import * as productController from '../controllers/product-supabase.controller';

const router = Router();

/**
 * @openapi
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: List products with pagination & filters
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Product page
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Product' }
 *                 page: { type: integer }
 *                 total: { type: integer }
 * /products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get product by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Product
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Product' }
 *       404: { description: Not found }
 *   put:
 *     tags: [Products]
 *     summary: Update product (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Updated }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 *   delete:
 *     tags: [Products]
 *     summary: Delete product (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Deleted }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 *   post:
 *     tags: [Products]
 *     summary: Create product (admin)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/Product' }
 *     responses:
 *       201: { description: Created }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden }
 */

// Middleware para deshabilitar cache en productos (evitar 304)
const disableCache = (req: any, res: any, next: any) => {
  res.set({
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  });
  // Remover ETag después de que se genere
  res.removeHeader('ETag');
  next();
};

// Public routes (using Supabase directly)
router.get('/', disableCache, validateQuery(GetProductsQueryDto), asyncHandler(productController.getProducts));
router.get('/:id', disableCache, validateParams(ProductParamsDto), asyncHandler(productController.getProductById));

// Admin routes (still using original controller for CRUD operations)
router.post('/', authenticate, requireAdmin, validateDto(CreateProductDto), asyncHandler(productController.createProduct));
router.put('/:id', authenticate, requireAdmin, validateParams(ProductParamsDto), validateDto(UpdateProductDto), asyncHandler(productController.updateProduct));
router.delete('/:id', authenticate, requireAdmin, validateParams(ProductParamsDto), asyncHandler(productController.deleteProduct));

export default router;