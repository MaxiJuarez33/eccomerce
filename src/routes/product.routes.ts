import { Router } from 'express';
import { authenticate, requireAdmin, optionalAuth } from '../middleware/auth.middleware';
import { validateDto, validateQuery, validateParams } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { CreateProductDto, UpdateProductDto, GetProductsQueryDto, ProductParamsDto } from '../dto/product.dto';
import * as productController from '../controllers/product-supabase.controller';

const router = Router();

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