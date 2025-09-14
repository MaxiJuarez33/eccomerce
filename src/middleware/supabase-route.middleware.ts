// Middleware para detectar y manejar rutas que usan Supabase API directamente
import { Request, Response, NextFunction } from 'express';

import { log } from '../config';

// Lista de rutas que ya están migradas a Supabase API
const SUPABASE_API_ROUTES = [
  '/api/auth/register',
  '/api/auth/login',
  '/api/auth/me',
  '/api/products',
  '/api/products/:id'
];

// Middleware para detectar rutas Supabase
export const supabaseRouteDetector = (req: Request, res: Response, next: NextFunction): void => {
  const isSupabaseRoute = SUPABASE_API_ROUTES.some(route => {
    // Convertir ruta con parámetros a regex
    const regexRoute = route.replace(/:[\w]+/g, '[^/]+');
    const regex = new RegExp(`^${regexRoute}$`);
    return regex.test(req.path);
  });

  // Marcar la request si usa Supabase API
  (req as any).usesSupabaseAPI = isSupabaseRoute;
  
  if (isSupabaseRoute) {
    log.info(`supabase route detected path=${req.path}`);
  }

  next();
};
