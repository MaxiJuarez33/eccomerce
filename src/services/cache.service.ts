import NodeCache from 'node-cache';

// Configuración de cache con diferentes TTL por tipo de dato
const cache = new NodeCache({
  stdTTL: 300, // 5 minutos por defecto
  checkperiod: 60, // Verificar cada minuto por items expirados
  useClones: false // Mejor performance
});

// Tiempos de cache específicos (en segundos)
export const CACHE_TIMES = {
  PRODUCTS: 600,        // 10 minutos - productos cambian poco
  CATEGORIES: 1800,     // 30 minutos - categorías casi nunca cambian
  PRODUCT_IMAGES: 900,  // 15 minutos - imágenes cambian poco
  CART: 300,           // 5 minutos - carritos cambian frecuentemente
  USER_DATA: 180,      // 3 minutos - datos de usuario
  SEARCH_RESULTS: 600  // 10 minutos - resultados de búsqueda
};

export class CacheService {
  // Obtener datos del cache
  static get<T>(key: string): T | undefined {
    return cache.get<T>(key);
  }

  // Guardar datos en cache con TTL específico
  static set(key: string, value: any, ttl?: number): boolean {
    return cache.set(key, value, ttl || CACHE_TIMES.PRODUCTS);
  }

  // Eliminar del cache
  static del(key: string): number {
    return cache.del(key);
  }

  // Limpiar cache por patrón (ej: "products_*")
  static clearPattern(pattern: string): void {
    const keys = cache.keys().filter(key => key.includes(pattern));
    cache.del(keys);
  }

  // Generar clave de cache consistente
  static generateKey(prefix: string, ...params: (string | number)[]): string {
    return `${prefix}_${params.join('_')}`;
  }

  // Obtener estadísticas del cache
  static getStats() {
    return {
      keys: cache.keys().length,
      stats: cache.getStats()
    };
  }

  // Wrapper para cachear función automáticamente
  static async cacheFunction<T>(
    key: string,
    fn: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    // Intentar obtener del cache
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return cached;
    }

    // Si no está en cache, ejecutar función y guardar resultado
    const result = await fn();
    this.set(key, result, ttl);
    return result;
  }
}

// Middleware para limpiar cache cuando se modifiquen datos
export const invalidateCache = {
  products: () => CacheService.clearPattern('products'),
  categories: () => CacheService.clearPattern('categories'), 
  productImages: (productId?: number) => {
    if (productId) {
      CacheService.clearPattern(`product_images_${productId}`);
    } else {
      CacheService.clearPattern('product_images');
    }
  }
};
