import { IsNumber, IsOptional, IsString, IsPositive, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePaymentIntentDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  amount!: number;

  @IsOptional()
  @IsString({ message: 'Currency must be a string' })
  @IsIn(['usd', 'eur', 'gbp', 'ars'], { message: 'Invalid currency' })
  currency?: string;

  @IsOptional()
  metadata?: Record<string, string>;
}

export class CreatePaymentIntentFromOrderDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Order ID must be a number' })
  @IsPositive({ message: 'Order ID must be positive' })
  order_id!: number;
}

export class RefundPaymentDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  amount?: number;

  @IsOptional()
  @IsString({ message: 'Reason must be a string' })
  @IsIn(['duplicate', 'fraudulent', 'requested_by_customer'], {
    message: 'Invalid refund reason'
  })
  reason?: string;
}