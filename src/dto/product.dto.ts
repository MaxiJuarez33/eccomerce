import { Transform, Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsNumber, IsOptional, IsBoolean, IsPositive, Min, Max, IsInt } from 'class-validator';

export class CreateProductDto {
  @IsString({ message: 'Product name must be a string' })
  @IsNotEmpty({ message: 'Product name is required' })
  @Transform(({ value }) => value?.trim())
  name!: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Price must be a valid number with up to 2 decimal places' })
  @IsPositive({ message: 'Price must be a positive number' })
  price!: number;

  @Type(() => Number)
  @IsInt({ message: 'Stock quantity must be an integer' })
  @Min(0, { message: 'Stock quantity cannot be negative' })
  stock_quantity!: number;

  @IsOptional()
  @IsString({ message: 'SKU must be a string' })
  @Transform(({ value }) => value?.trim()?.toUpperCase())
  sku?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Category ID must be an integer' })
  @IsPositive({ message: 'Category ID must be positive' })
  category_id?: number;
  @IsOptional()
  @IsBoolean({ message: 'is_active must be a boolean' })
  is_active?: boolean;

  @IsOptional()
  @IsString({ message: 'Power must be a string' })
  @Transform(({ value }) => value?.trim())
  power?: string;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString({ message: 'Product name must be a string' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Price must be a valid number with up to 2 decimal places' })
  @IsPositive({ message: 'Price must be a positive number' })
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Stock quantity must be an integer' })
  @Min(0, { message: 'Stock quantity cannot be negative' })
  stock_quantity?: number;

  @IsOptional()
  @IsString({ message: 'SKU must be a string' })
  @Transform(({ value }) => value?.trim()?.toUpperCase())
  sku?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Category ID must be an integer' })
  @IsPositive({ message: 'Category ID must be positive' })
  category_id?: number;
  @IsOptional()
  @IsBoolean({ message: 'is_active must be a boolean' })
  is_active?: boolean;

  @IsOptional()
  @IsString({ message: 'Power must be a string' })
  @Transform(({ value }) => value?.trim())
  power?: string;
}

export class GetProductsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit cannot exceed 100' })
  limit?: number;

  @IsOptional()
  @IsString({ message: 'Search must be a string' })
  @Transform(({ value }) => value?.trim())
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Category ID must be an integer' })
  @IsPositive({ message: 'Category ID must be positive' })
  category?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Minimum price must be a number' })
  @Min(0, { message: 'Minimum price cannot be negative' })
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Maximum price must be a number' })
  @Min(0, { message: 'Maximum price cannot be negative' })
  maxPrice?: number;

  @IsOptional()
  @IsString({ message: 'Sort field must be a string' })
  sort?: 'name' | 'price' | 'created_at' = 'created_at';

  @IsOptional()
  @IsString({ message: 'Order must be a string' })
  order?: 'asc' | 'desc' = 'desc';
}

export class ProductParamsDto {
  @Type(() => Number)
  @IsInt({ message: 'Product ID must be an integer' })
  @IsPositive({ message: 'Product ID must be positive' })
  id!: number;
}