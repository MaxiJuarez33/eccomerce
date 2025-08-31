// Shipping status management and validation utilities

import { ShippingStatus, ShippingStatusTransitionDTO } from '../dto/shipping.dto';

/**
 * Valid shipping status transitions
 */
const VALID_TRANSITIONS: Record<ShippingStatus, ShippingStatus[]> = {
  pending_payment: ['paid'],
  paid: ['preparing'],
  preparing: ['dispatched'],
  dispatched: ['shipped'],
  shipped: [] // Final state
};

/**
 * Status transitions that require additional data
 */
const TRANSITION_REQUIREMENTS: Record<string, {
  requires_tracking?: boolean;
  requires_address?: boolean;
  requires_dispatch_date?: boolean;
}> = {
  'dispatched->shipped': {
    requires_tracking: true
  },
  'paid->preparing': {
    requires_address: true
  },
  'preparing->dispatched': {
    requires_dispatch_date: true
  }
};

/**
 * Validates if a shipping status transition is allowed
 */
export function validateStatusTransition(
  from: ShippingStatus, 
  to: ShippingStatus
): ShippingStatusTransitionDTO {
  const validNextStates = VALID_TRANSITIONS[from] || [];
  const isValid = validNextStates.includes(to);
  
  const transitionKey = `${from}->${to}`;
  const requirements = TRANSITION_REQUIREMENTS[transitionKey] || {};
  
  return {
    from_status: from,
    to_status: to,
    is_valid: isValid,
    requires_tracking: requirements.requires_tracking || false,
    requires_address: requirements.requires_address || false
  };
}

/**
 * Gets all possible next states for a given shipping status
 */
export function getNextPossibleStates(currentStatus: ShippingStatus): ShippingStatus[] {
  return VALID_TRANSITIONS[currentStatus] || [];
}

/**
 * Checks if a status is a final state (no more transitions)
 */
export function isFinalStatus(status: ShippingStatus): boolean {
  return VALID_TRANSITIONS[status].length === 0;
}

/**
 * Gets human-readable status labels
 */
export function getStatusLabel(status: ShippingStatus): string {
  const labels: Record<ShippingStatus, string> = {
    pending_payment: 'Esperando Pago',
    paid: 'Pagado - Por Preparar',
    preparing: 'Preparando Pedido',
    dispatched: 'Despachado a Andreani',
    shipped: 'Enviado'
  };
  
  return labels[status] || status;
}

/**
 * Gets status color for UI display
 */
export function getStatusColor(status: ShippingStatus): string {
  const colors: Record<ShippingStatus, string> = {
    pending_payment: '#f59e0b', // amber
    paid: '#3b82f6',           // blue
    preparing: '#8b5cf6',      // purple
    dispatched: '#f97316',     // orange
    shipped: '#10b981'         // green
  };
  
  return colors[status] || '#6b7280';
}

/**
 * Gets status icon for UI display
 */
export function getStatusIcon(status: ShippingStatus): string {
  const icons: Record<ShippingStatus, string> = {
    pending_payment: '💳',
    paid: '✅',
    preparing: '📦',
    dispatched: '🚚',
    shipped: '📫'
  };
  
  return icons[status] || '📋';
}

/**
 * Checks if status requires admin attention
 */
export function requiresAdminAction(status: ShippingStatus): boolean {
  // These statuses require manual admin intervention
  return ['paid', 'preparing'].includes(status);
}

/**
 * Gets the next automatic status (if any)
 */
export function getNextAutomaticStatus(currentStatus: ShippingStatus): ShippingStatus | null {
  // Only pending_payment automatically goes to paid when payment is confirmed
  if (currentStatus === 'pending_payment') {
    return 'paid';
  }
  
  return null;
}
