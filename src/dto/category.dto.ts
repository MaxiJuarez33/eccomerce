import { Transform, Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsInt, IsPositive, Min, Max } from 'class-validator';

export class CreateCategoryDto {
  @IsString({ message: 'Category name must be a string' })
  @IsNotEmpty({ message: 'Category name is required' })
  @Transform(({ value }) => value?.trim())
  name!: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Parent category ID must be an integer' })
  @IsPositive({ message: 'Parent category ID must be positive' })
  parent_id?: number;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString({ message: 'Category name must be a string' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Parent category ID must be an integer' })
  @IsPositive({ message: 'Parent category ID must be positive' })
  parent_id?: number;
}

export class GetCategoriesQueryDto {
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
  @IsInt({ message: 'Parent category ID must be an integer' })
  @IsPositive({ message: 'Parent category ID must be positive' })
  parent_id?: number;
}

export class CategoryParamsDto {
  @Type(() => Number)
  @IsInt({ message: 'Category ID must be an integer' })
  @IsPositive({ message: 'Category ID must be positive' })
  id!: number;
}
