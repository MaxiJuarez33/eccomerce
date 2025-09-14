import { Type, Transform } from 'class-transformer';
import { 
  IsString, 
  IsOptional, 
  IsNumberString, 
  IsIn, 
  IsDateString,
  IsEmail,
  IsInt,
  Min,
  MinLength,
  MaxLength,
  IsBoolean
} from 'class-validator';
import { OrderBase } from '../types/domain';

// Estados válidos de órdenes
export const ORDER_STATUSES = [
  'pending',
  'confirmed', 
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
] as const;

export type OrderStatusType = typeof ORDER_STATUSES[number];

export class GetAllOrdersQueryDto {
  @IsOptional()
  @IsNumberString({}, { message: 'Page must be a number' })
  page?: string;
  @IsOptional()
  @IsNumberString({}, { message: 'Limit must be a number' })
  @Transform(({ value }: { value: any }) => {
    const num = parseInt(value);
    if (num > 100) return '100'; // Max 100 orders per page
    return value;
  })
  limit?: string;

  @IsOptional()
  @IsString()
  @IsIn(ORDER_STATUSES, { message: 'Invalid order status' })
  status?: OrderStatusType;

  @IsOptional()
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  endDate?: string;

  @IsOptional()
  @IsString()
  userEmail?: string;

  @IsOptional()
  @IsNumberString({}, { message: 'User ID must be a number' })
  userId?: string;

  @IsOptional()
  @IsString()
  orderNumber?: string;

  @IsOptional()
  @IsNumberString({}, { message: 'Min amount must be a number' })
  minAmount?: string;
  @IsOptional()
  @IsNumberString({}, { message: 'Max amount must be a number' })
  maxAmount?: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  @IsIn(['created_at', 'total_amount', 'status', 'user_id'], { message: 'Invalid sort field' })
  sortBy?: string;

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'], { message: 'Sort order must be asc or desc' })
  sortOrder?: 'asc' | 'desc';
}

export class UpdateOrderStatusDto {
  @IsString({ message: 'Status is required' })
  @IsIn(ORDER_STATUSES, { message: 'Invalid order status' })
  status!: OrderStatusType;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}

export class OrderSearchDto {
  @IsOptional()
  @IsString()
  query?: string; // General search term

  @IsOptional()
  @IsString()
  orderNumber?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Invalid email format' })
  userEmail?: string;

  @IsOptional()
  @IsString()
  userName?: string;

  @IsOptional()
  @IsString()
  productName?: string;

  @IsOptional()
  @IsString()
  @IsIn(ORDER_STATUSES, { message: 'Invalid order status' })
  status?: OrderStatusType;

  @IsOptional()
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  endDate?: string;

  @IsOptional()
  @IsNumberString({}, { message: 'Page must be a number' })
  page?: string;

  @IsOptional()
  @IsNumberString({}, { message: 'Limit must be a number' })
  limit?: string;
}

export class OrderStatsQueryDto {
  @IsOptional()
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  endDate?: string;

  @IsOptional()
  @IsString()
  @IsIn(['day', 'week', 'month', 'year'], { message: 'Invalid period' })
  period?: 'day' | 'week' | 'month' | 'year';
}

export class AdminOrderParamsDto {
  @Type(() => Number)
  @IsInt({ message: 'Order ID must be an integer' })
  @Min(1, { message: 'Order ID must be positive' })
  id!: number;
}

export class BulkOrderStatusUpdateDto {  @IsString({ each: true })
  @Transform(({ value }: { value: any }) => Array.isArray(value) ? value : [value])
  orderIds!: string[];

  @IsString({ message: 'Status is required' })
  @IsIn(ORDER_STATUSES, { message: 'Invalid order status' })
  status!: OrderStatusType;

  @IsOptional()
  @IsString()
  notes?: string;
}

// DTO para gestión completa de una orden
export class FullOrderUpdateDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES, { message: 'Invalid order status' })
  status?: OrderStatusType;

  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Shipping address cannot be empty' })
  shipping_address?: string;

  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Billing address cannot be empty' })
  billing_address?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  internal_notes?: string;

  @IsOptional()
  @IsString()
  tracking_number?: string;

  @IsOptional()
  @IsString()
  shipping_method?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid estimated delivery date' })
  estimated_delivery?: string;

  @IsOptional()
  @IsString()
  reason?: string; // Razón del cambio
}

// DTO para cancelación de orden con mensaje al cliente
export class CancelOrderDto {
  @IsString()
  @MinLength(10, { message: 'Cancellation reason must be at least 10 characters' })
  @MaxLength(500, { message: 'Cancellation reason cannot exceed 500 characters' })
  reason: string;

  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'Customer message must be at least 10 characters' })
  @MaxLength(1000, { message: 'Customer message cannot exceed 1000 characters' })
  customer_message?: string;

  @IsOptional()
  @IsBoolean()
  send_notification?: boolean; // Si enviar notificación por email

  @IsOptional()
  @IsBoolean()
  process_refund?: boolean; // Si procesar reembolso automáticamente
}

// Response para operaciones de cancelación
export interface CancelOrderResponse {
  success: true;
  message: string;
  order: {
    id: number | string;
    status: string;
    cancelled_at: string;
    cancellation_reason: string;
  };
  notifications?: {
    email_sent: boolean;
    refund_processed: boolean;
  };
}

// Validation groups for different scenarios
export const ORDER_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: []
} as const;

// Helper function to validate status transitions
export function isValidStatusTransition(from: OrderStatusType, to: OrderStatusType): boolean {
  const validTransitions = ORDER_STATUS_TRANSITIONS[from] as readonly OrderStatusType[];
  return validTransitions.includes(to);
}

// Response interfaces
export interface OrderListResponseMetaFilters {
  status?: string;
  startDate?: string;
  endDate?: string;
  userEmail?: string;
  minAmount?: string;
  maxAmount?: string;
  paymentMethod?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface OrderListResponse {
  success: true;
  data: OrderBase[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    filters: OrderListResponseMetaFilters;
  };
  message?: string;
}

export interface OrderStatsResponse {
  totalOrders: number;
  statusCounts: Record<OrderStatusType, number>;
  revenueStats: {
    total: number;
    average: number;
    period: string;
  };
  dateRange: {
    from: string;
    to: string;
  };
}

// Unified statistics response used by controller (wrapped by buildSingleResponse in controller)
export interface OrderStatisticsResponseData {
  ordersByStatus: Record<string, number>;
  todayStats: {
    ordersCount: number;
    totalSales: number;
    pendingOrders: number;
  };
  averageOrderValue: number;
  topProducts: Array<{ product: { id: string | number; name: string; image_folder?: string | null }; totalQuantity: number }>;
  generatedAt: string; // ISO timestamp
}

export interface OrderStatisticsSingleResponse {
  success: true;
  data: OrderStatisticsResponseData;
  message?: string;
}

export interface OrderSearchResponse {
  success: true;
  data: OrderBase[];
  meta: {
    total: number;
    query: string;
    searchFields: string[];
  };
  message?: string;
}
