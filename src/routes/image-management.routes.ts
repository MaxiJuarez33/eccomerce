import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { 
  getAvailableImageFolders, 
  assignImageFolder, 
  getProductsWithoutImages,
  createProductFolder,
  checkFolderAvailability,
  suggestFolderName,
  unassignImageFolder,
  getProductImageAssignments,
  updateProductImageAssignment,
  deleteAllProductImages
} from '../controllers/image-management.controller';

const router = Router();

// GET /api/images/folders - Obtener carpetas disponibles
router.get('/folders', getAvailableImageFolders);

// GET /api/images/assignments - Obtener todos los productos con sus asignaciones
router.get('/assignments', getProductImageAssignments);

// GET /api/images/products/unassigned - Productos sin imágenes
router.get('/products/unassigned', getProductsWithoutImages);

// POST /api/images/assign/:productId - Asignar carpeta a producto (ADMIN ONLY)
router.post('/assign/:productId', authenticate, requireAdmin, assignImageFolder);

// PUT /api/images/update/:productId - Actualizar asignación de imagen (ADMIN ONLY)
router.put('/update/:productId', authenticate, requireAdmin, updateProductImageAssignment);

// DELETE /api/images/unassign/:productId - Desasignar carpeta de producto (ADMIN ONLY)
router.delete('/unassign/:productId', authenticate, requireAdmin, unassignImageFolder);

// DELETE /api/images/product/:productId - Eliminar todas las imágenes de un producto (ADMIN ONLY)
router.delete('/product/:productId', authenticate, requireAdmin, deleteAllProductImages);

// POST /api/images/folders/create - Crear nueva carpeta de producto (ADMIN ONLY)
router.post('/folders/create', authenticate, requireAdmin, createProductFolder);

// GET /api/images/folders/:folderName/availability - Verificar disponibilidad
router.get('/folders/:folderName/availability', checkFolderAvailability);

// POST /api/images/folders/suggest - Sugerir nombre de carpeta
router.post('/folders/suggest', suggestFolderName);

export default router;
