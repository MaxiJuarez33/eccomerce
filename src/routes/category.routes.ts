import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validateDto, validateQuery, validateParams } from '../middleware/validation.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { CreateCategoryDto, UpdateCategoryDto, GetCategoriesQueryDto, CategoryParamsDto } from '../dto/category.dto';
import * as categoryController from '../controllers/category.controller';

const router = Router();

// Middleware para deshabilitar cache en categorías (evitar 304)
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

// Public routes
router.get('/', disableCache, validateQuery(GetCategoriesQueryDto), asyncHandler(categoryController.getCategories));
router.get('/:id', disableCache, validateParams(CategoryParamsDto), asyncHandler(categoryController.getCategoryById));

// Admin routes
router.post('/', authenticate, requireAdmin, validateDto(CreateCategoryDto), asyncHandler(categoryController.createCategory));
router.put('/:id', authenticate, requireAdmin, validateParams(CategoryParamsDto), validateDto(UpdateCategoryDto), asyncHandler(categoryController.updateCategory));
router.delete('/:id', authenticate, requireAdmin, validateParams(CategoryParamsDto), asyncHandler(categoryController.deleteCategory));

export default router;
