import { Request, Response } from 'express';

import { log } from '../config';
import { supabase } from '../config/supabase';
import { createError } from '../middleware/error.middleware';

// Obtener carpetas de imágenes disponibles (dinámico, basado en BD)
export const getAvailableImageFolders = async (req: Request, res: Response): Promise<void> => {
  try {
    // Usar la consulta optimizada para obtener estadísticas de carpetas
    const { data: folderStats, error } = await supabase
      .rpc('get_image_folder_stats');

    if (error) {
      log.error('Error calling get_image_folder_stats RPC', { error });
      throw createError.internal('Error fetching image folder statistics');
    }

    // Si la función RPC no está disponible, usaremos consulta manual
    if (!folderStats || folderStats.length === 0) {
  log.warn('RPC function not available, using manual queries');
      
      // Consulta manual como respaldo
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('image_folder')
        .not('image_folder', 'is', null)
        .not('image_folder', 'eq', '');

      if (productsError) {
        throw createError.internal('Error fetching products with image folders');
      }

      // Procesar carpetas únicas
      const folderMap = new Map<string, { productCount: number }>();
      
      for (const product of products) {
        if (product.image_folder) {
          // Extraer nombre de carpeta (remover prefijo "images/" si existe)
          const folderName = product.image_folder.replace(/^images\//, '');
          const current = folderMap.get(folderName);
          folderMap.set(folderName, {
            productCount: (current?.productCount || 0) + 1
          });
        }
      }

      // Obtener conteos de imágenes para cada carpeta
      const foldersWithCounts = [];
      
      for (const [folderName, stats] of folderMap.entries()) {
        // Consultar imágenes reales (buscando en image_url)
        const { data: images, error: imagesError } = await supabase
          .from('product_images')
          .select('id')
          .like('image_url', `%/${folderName}/%`);

        if (imagesError) {
          log.warn('Could not fetch images for folder', { folderName, error: imagesError });
        }

        const imageCount = images ? images.length : 0;

        foldersWithCounts.push({
          name: folderName,
          imageCount,
          hasMainImage: imageCount > 0,
          productCount: stats.productCount
        });
      }      // Ordenar por nombre
      foldersWithCounts.sort((a, b) => a.name.localeCompare(b.name));

      res.json({
        success: true,
        data: foldersWithCounts,
        metadata: {
          totalFolders: foldersWithCounts.length,
          totalProductsWithImages: products.length,
          source: 'manual_query'
        }
      });
      return;
    }

    // Procesar datos de la función RPC
    const processedFolders = folderStats.map((folder: any) => ({
      name: folder.folder_name,
      imageCount: folder.image_count || 0,
      hasMainImage: (folder.image_count || 0) > 0,
      productCount: folder.product_count || 0
    }));

    res.json({
      success: true,
      data: processedFolders,
      metadata: {
        totalFolders: processedFolders.length,
        totalProductsWithImages: processedFolders.reduce((sum: number, f: any) => sum + f.productCount, 0),
        source: 'rpc_function'
      }
    });
  } catch (error) {
    log.error('Error getting image folders', { error });
    throw createError.internal('Error fetching image folders');
  }
};

// Asignar carpeta de imagen a producto (sin verificar sistema de archivos)
export const assignImageFolder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    const { imageFolder, image_format = 'jpeg' } = req.body;
    
    if (!imageFolder) {
      throw createError.badRequest('Image folder is required');
    }
    
    // Validar formato de imagen
    const validFormats = ['jpeg', 'jpg', 'png', 'webp'];
    if (!validFormats.includes(image_format.toLowerCase())) {
      throw createError.badRequest('Invalid image format. Supported formats: jpeg, jpg, png, webp');
    }
    
    // Verificar que el producto existe
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name')
      .eq('id', productId)
      .single();
    
    if (productError || !product) {
      throw createError.notFound('Product not found');
    }    // Actualizar producto (sin verificar carpeta física)
    // Guardar image_folder con formato images/{carpeta}
    const fullImageFolderPath = `images/${imageFolder}`;
    const { error: updateError } = await supabase
      .from('products')
      .update({ image_folder: fullImageFolderPath })
      .eq('id', productId);
    
    if (updateError) {
      throw createError.internal('Error updating product');
    }    res.json({
      success: true,
      message: `Image folder assigned to product ${product.name}`,
      data: {
        productId: product.id,
        productName: product.name,
        imageFolder: imageFolder,
        imageFormat: image_format,
        imageUrl: `/images/${imageFolder}/${imageFolder}_01.${image_format}`
      }
    });
  } catch (error) {
    log.error('Error assigning image folder', { error, productId: req.params.productId });
    throw error;
  }
};

// Obtener productos sin imágenes asignadas
export const getProductsWithoutImages = async (req: Request, res: Response): Promise<void> => {
  try {
    const { data: products, error } = await supabase
      .from('products')
      .select('id, name, sku, description')
      .is('image_folder', null)
      .eq('is_active', true)
      .order('name');
    
    if (error) {
      throw createError.internal('Error fetching products');
    }
    
    res.json({
      success: true,
      data: products || []
    });
  } catch (error) {
    log.error('Error getting products without images', { error });
    throw error;
  }
};

// Crear nueva carpeta de producto (para coordinación con frontend)
export const createProductFolder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId, folderName, imageCount = 1, image_format = 'jpeg' } = req.body;
    
    if (!folderName) {
      throw createError.badRequest('Folder name is required');
    }
    
    // Validar formato de imagen
    const validFormats = ['jpeg', 'jpg', 'png', 'webp'];
    if (!validFormats.includes(image_format.toLowerCase())) {
      throw createError.badRequest('Invalid image format. Supported formats: jpeg, jpg, png, webp');
    }
    
    // Verificar que el producto existe
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name, image_folder')
      .eq('id', productId)
      .single();
    
    if (productError || !product) {
      throw createError.notFound('Product not found');
    }
    
    // Verificar que la carpeta no esté en uso
    const { data: existingProduct, error: folderError } = await supabase
      .from('products')
      .select('id, name')
      .eq('image_folder', folderName)
      .neq('id', productId)
      .single();
    
    if (!folderError && existingProduct) {
      throw createError.conflict(`Folder ${folderName} is already assigned to product: ${existingProduct.name}`);
    }      // Asignar la carpeta al producto
    // Guardar image_folder con formato images/{carpeta}
    const fullImageFolderPath = `images/${folderName}`;
    const { error: updateError } = await supabase
      .from('products')
      .update({ image_folder: fullImageFolderPath })
      .eq('id', productId);
    
    if (updateError) {
      throw createError.internal('Error assigning folder to product');
    }    // Crear las filas en product_images con las URLs de las imágenes
    const imageUrls = Array.from({length: imageCount}, (_, i) => ({
      product_id: parseInt(productId),
      image_url: `/images/${folderName}/${folderName}_${String(i + 1).padStart(2, '0')}.${image_format}`,
      is_primary: i === 0,
      sort_order: i,
      alt_text: null
    }));

    // Eliminar imágenes existentes del producto para evitar duplicados
    const { error: deleteError } = await supabase
      .from('product_images')
      .delete()
      .eq('product_id', parseInt(productId));

    if (deleteError) {
    log.warn('Could not delete existing images before insert', { productId, error: deleteError });
    }

    // Insertar las nuevas imágenes
    const { error: insertError } = await supabase
      .from('product_images')
      .insert(imageUrls)
      .select();

    if (insertError) {
      log.error('Supabase insert error creating product_images', { error: insertError });
      throw createError.internal(`Error creating product image records: ${insertError.message}`);
    }
      res.json({
      success: true,
      message: `Folder ${folderName} assigned to product ${product.name} with ${imageCount} images`,
      data: {
        productId: product.id,
        productName: product.name,
        folderName: folderName,
        imageFormat: image_format,
        imageUrl: `/images/${folderName}/${folderName}_01.${image_format}`,
        imagesCreated: imageCount,
        expectedImages: Array.from({length: imageCount}, (_, i) => 
          `/images/${folderName}/${folderName}_${String(i + 1).padStart(2, '0')}.${image_format}`
        )
      }
    });
  } catch (error) {
    log.error('Error creating product folder', { error });
    throw error;
  }
};

// Verificar si una carpeta está disponible
export const checkFolderAvailability = async (req: Request, res: Response): Promise<void> => {
  try {
    const { folderName } = req.params;
    
    // Verificar en base de datos
    const { data: existingProduct, error } = await supabase
      .from('products')
      .select('id, name')
      .eq('image_folder', folderName)
      .single();
    
    const isAvailable = error && error.code === 'PGRST116'; // No rows found
    
    res.json({
      success: true,
      data: {
        folderName,
        isAvailable,
        assignedTo: isAvailable ? null : {
          productId: existingProduct?.id,
          productName: existingProduct?.name
        }
      }
    });
  } catch (error) {
    log.error('Error checking folder availability', { error, folderName: req.params.folderName });
    throw createError.internal('Error checking folder availability');
  }
};

// Sugerir nombre de carpeta para un producto
export const suggestFolderName = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productName, sku } = req.body;
    
    let baseName = '';
    
    // Priorizar SKU si existe
    if (sku) {
      baseName = sku.toLowerCase().replace(/[^a-z0-9]/g, '');
    } else {
      // Extraer patrón LX del nombre
      const lxMatch = productName.match(/LX\s*(\d+)/i);
      if (lxMatch) {
        baseName = `lx${lxMatch[1]}`;
        
        // Agregar sufijos comunes
        if (productName.toLowerCase().includes('4g')) baseName += '_4g';
        else if (productName.toLowerCase().includes('wifi')) baseName += '_wifi';
        
        const powerMatch = productName.match(/(\d+)W/i);
        if (powerMatch && !baseName.includes('_')) {
          baseName += `_${powerMatch[1]}w`;
        }
      } else {        // Fallback: usar palabras clave del nombre
        baseName = productName
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(' ')
          .filter((word: string) => word.length > 2)
          .slice(0, 2)
          .join('_');
      }
    }
    
    // Verificar disponibilidad y generar alternativas si es necesario
    let finalName = baseName;
    let counter = 1;
    
    for (;;) {
      const { data: existing } = await supabase
        .from('products')
        .select('id')
        .eq('image_folder', finalName)
        .single();
      
      if (!existing) break; // Nombre disponible
      
      finalName = `${baseName}_${counter}`;
      counter++;
      
      if (counter > 10) { // safety guard
        log.warn('Folder name suggestion loop exceeded 10 attempts', { baseName });
        break;
      }
    }
      res.json({
      success: true,
      data: {
        suggested: finalName,
        alternatives: [
          `${baseName}_v2`,
          `${baseName}_new`,
          `${baseName}_${new Date().getFullYear()}`
        ]
      }
    });
  } catch (error) {
    log.error('Error suggesting folder name', { error });
    throw createError.internal('Error suggesting folder name');
  }
};

// Desasignar carpeta de imagen de un producto
export const unassignImageFolder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    
    // Verificar que el producto existe
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name, image_folder')
      .eq('id', productId)
      .single();
    
    if (productError || !product) {
      throw createError.notFound('Product not found');
    }
    
    if (!product.image_folder) {
      throw createError.badRequest('Product does not have an assigned image folder');
    }
    
    const previousFolder = product.image_folder;
    
    // Desasignar la carpeta del producto
    const { error: updateError } = await supabase
      .from('products')
      .update({ image_folder: null })
      .eq('id', productId);
    
    if (updateError) {
      throw createError.internal('Error unassigning image folder');
    }
    
    res.json({
      success: true,
      message: `Image folder unassigned from product ${product.name}`,
      data: {
        productId: product.id,
        productName: product.name,
        previousFolder: previousFolder,
        currentFolder: null
      }
    });
  } catch (error) {
    log.error('Error unassigning image folder', { error, productId: req.params.productId });
    throw error;
  }
};

// Obtener todos los productos con sus asignaciones de imágenes
export const getProductImageAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { data: products, error } = await supabase
      .from('products')
      .select('id, name, sku, description, image_folder, is_active')
      .eq('is_active', true)
      .order('name');
    
    if (error) {
      throw createError.internal('Error fetching products');
    }
    
    const assignments = products?.map(product => ({
      ...product,
      hasImage: !!product.image_folder,
      imageUrl: product.image_folder ? `/images/${product.image_folder}/${product.image_folder}_01.jpeg` : null
    })) || [];
    
    const stats = {
      total: assignments.length,
      withImages: assignments.filter(p => p.hasImage).length,
      withoutImages: assignments.filter(p => !p.hasImage).length
    };
    
    res.json({
      success: true,
      data: {
        assignments,
        stats
      }
    });
  } catch (error) {
    log.error('Error getting product image assignments', { error });
    throw error;
  }
};

// Actualizar asignación de imagen de un producto (cambiar carpeta)
export const updateProductImageAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    const { newImageFolder, image_format = 'jpeg' } = req.body;
    
    if (!newImageFolder) {
      throw createError.badRequest('New image folder is required');
    }
    
    // Validar formato de imagen
    const validFormats = ['jpeg', 'jpg', 'png', 'webp'];
    if (!validFormats.includes(image_format.toLowerCase())) {
      throw createError.badRequest('Invalid image format. Supported formats: jpeg, jpg, png, webp');
    }
    
    // Verificar que el producto existe
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name, image_folder')
      .eq('id', productId)
      .single();
    
    if (productError || !product) {
      throw createError.notFound('Product not found');
    }
    
    // Verificar que la nueva carpeta no esté en uso por otro producto
    const { data: existingProduct, error: folderError } = await supabase
      .from('products')
      .select('id, name')
      .eq('image_folder', newImageFolder)
      .neq('id', productId)
      .single();
    
    if (!folderError && existingProduct) {
      throw createError.conflict(`Folder ${newImageFolder} is already assigned to product: ${existingProduct.name}`);
    }
    
    const previousFolder = product.image_folder;
      // Actualizar la carpeta del producto
    // Guardar image_folder con formato images/{carpeta}
    const fullNewImageFolderPath = `images/${newImageFolder}`;
    const { error: updateError } = await supabase
      .from('products')
      .update({ image_folder: fullNewImageFolderPath })
      .eq('id', productId);
    
    if (updateError) {
      throw createError.internal('Error updating image folder');
    }
      res.json({
      success: true,
      message: `Image folder updated for product ${product.name}`,
      data: {
        productId: product.id,
        productName: product.name,
        previousFolder: previousFolder,
        newFolder: newImageFolder,
        imageFormat: image_format,
        imageUrl: `/images/${newImageFolder}/${newImageFolder}_01.${image_format}`
      }
    });
  } catch (error) {
    log.error('Error updating product image assignment', { error, productId: req.params.productId });
    throw error;
  }
};

// Eliminar todas las imágenes de un producto
export const deleteAllProductImages = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    
    // Verificar que el producto existe
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, name, image_folder')
      .eq('id', productId)
      .single();
    
    if (productError || !product) {
      throw createError.notFound('Product not found');
    }
    
    // Contar cuántas imágenes tiene actualmente
    const { count, error: countError } = await supabase
      .from('product_images')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', productId);
    
    if (countError) {
      throw createError.internal('Error counting product images');
    }
    
    // Eliminar todas las imágenes del producto
    const { error: deleteError } = await supabase
      .from('product_images')
      .delete()
      .eq('product_id', productId);
    
    if (deleteError) {
      throw createError.internal('Error deleting product images');
    }
    
    // Opcional: También limpiar el image_folder del producto
    const { error: updateError } = await supabase
      .from('products')
      .update({ image_folder: null })
      .eq('id', productId);
    
    if (updateError) {
      log.warn('Could not clear image_folder after deleting images', { productId, error: updateError });
    }
    
    res.json({
      success: true,
      message: `All images deleted for product ${product.name}`,
      data: {
        productId: product.id,
        productName: product.name,
        imagesDeleted: count || 0,
        previousImageFolder: product.image_folder
      }
    });
  } catch (error) {
    log.error('Error deleting all product images', { error, productId: req.params.productId });
    throw error;
  }
};

// Versión optimizada del endpoint usando SQL directo (para usar en producción si es necesario)
// export const getAvailableImageFoldersOptimized = async (req: Request, res: Response): Promise<void> => {
//   try {
//     const { data: folderData, error } = await supabase.rpc('get_image_folder_summary', {});
//     
//     if (error) {
//       throw createError.internal('Error fetching image folders from database');
//     }
//
//     res.json({
//       success: true,
//       data: folderData.map(folder => ({
//         name: folder.folder_name,
//         imageCount: folder.image_count,
//         hasMainImage: folder.has_main_image,
//         productCount: folder.product_count
//       })),
