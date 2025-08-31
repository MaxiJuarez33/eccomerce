// Email Service - Inyección de dependencias
export * from './interfaces';
export * from './factory';
export * from './resend.service';
export * from './order-email.service';

// Instancia por defecto para uso rápido
import { OrderEmailService } from './order-email.service';

// Singleton para uso global (opcional)
let defaultOrderEmailService: OrderEmailService | null = null;

/**
 * Obtiene la instancia por defecto del servicio de email para órdenes
 */
export function getOrderEmailService(): OrderEmailService {
  if (!defaultOrderEmailService) {
    defaultOrderEmailService = new OrderEmailService();
  }
  return defaultOrderEmailService;
}

/**
 * Configura una instancia personalizada como por defecto
 */
export function setDefaultOrderEmailService(service: OrderEmailService): void {
  defaultOrderEmailService = service;
}
