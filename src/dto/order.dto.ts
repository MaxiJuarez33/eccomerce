import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive, IsString, IsIn, IsNumber, Min } from 'class-validator';

export class CreateOrderDto {
  @Type(() => Number)
  @IsInt({ message: 'Shipping address ID must be an integer' })
  @IsPositive({ message: 'Shipping address ID must be positive' })
  shipping_address_id!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Billing address ID must be an integer' })
  @IsPositive({ message: 'Billing address ID must be positive' })
  billing_address_id?: number;

  @IsOptional()
  @IsString({ message: 'Payment method must be a string' })
  @IsIn(['credit_card', 'debit_card', 'mercadopago', 'cash'], {
    message: 'Invalid payment method'
  })
  payment_method?: string;  // Shipping threshold: minimum amount for free shipping (optional, defaults to 50000 ARS)
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Shipping threshold must be a number' })
  @Min(0, { message: 'Shipping threshold must be non-negative' })
  shipping_threshold?: number;

  // Shipping cost: cost calculated by shipping provider (optional, defaults to 0)
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Shipping cost must be a number' })
  @Min(0, { message: 'Shipping cost must be non-negative' })
  shipping_cost?: number;

  // Shipping amount: final shipping cost charged to customer (calculated automatically)
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Shipping amount must be a number' })
  @Min(0, { message: 'Shipping amount must be non-negative' })
  shipping_amount?: number;

  @IsOptional()
  @IsString({ message: 'Notes must be a string' })
  notes?: string;
}

export class OrderParamsDto {
  @Type(() => Number)
  @IsInt({ message: 'Order ID must be an integer' })
  @IsPositive({ message: 'Order ID must be positive' })
  id!: number;
}

export class UpdateOrderStatusDto {
  @IsString({ message: 'Status must be a string' })
  @IsIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'], {
    message: 'Invalid order status'
  })
  status!: string;
}

export class UpdateOrderShippingDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Shipping threshold must be a number' })
  @Min(0, { message: 'Shipping threshold must be non-negative' })
  shipping_threshold?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Shipping cost must be a number' })
  @Min(0, { message: 'Shipping cost must be non-negative' })
  shipping_cost?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Shipping amount must be a number' })
  @Min(0, { message: 'Shipping amount must be non-negative' })
  shipping_amount?: number;
}