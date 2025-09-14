import { Transform, Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsInt, IsPositive } from 'class-validator';

export class CreateAddressDto {
  @IsOptional()
  @IsString({ message: 'Address name must be a string' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @IsString({ message: 'Address line 1 must be a string' })
  @IsNotEmpty({ message: 'Address line 1 is required' })
  @Transform(({ value }) => value?.trim())
  address_line1!: string;

  @IsOptional()
  @IsString({ message: 'Address line 2 must be a string' })
  @Transform(({ value }) => value?.trim())
  address_line2?: string;

  @IsString({ message: 'City must be a string' })
  @IsNotEmpty({ message: 'City is required' })
  @Transform(({ value }) => value?.trim())
  city!: string;

  @IsString({ message: 'State must be a string' })
  @IsNotEmpty({ message: 'State is required' })
  @Transform(({ value }) => value?.trim())
  state!: string;

  @IsString({ message: 'Postal code must be a string' })
  @IsNotEmpty({ message: 'Postal code is required' })
  @Transform(({ value }) => value?.trim())
  postal_code!: string;

  @IsString({ message: 'Country must be a string' })
  @IsNotEmpty({ message: 'Country is required' })
  @Transform(({ value }) => value?.trim())
  country!: string;

  @IsOptional()
  @IsString({ message: 'Phone must be a string' })
  @Transform(({ value }) => value?.trim())
  phone?: string;

  @IsOptional()
  @IsString({ message: 'Special instructions must be a string' })
  @Transform(({ value }) => value?.trim())
  special_instructions?: string;

  @IsOptional()
  @IsBoolean({ message: 'is_default must be a boolean' })
  is_default?: boolean;
}

export class UpdateAddressDto {
  @IsOptional()
  @IsString({ message: 'Address name must be a string' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @IsOptional()
  @IsString({ message: 'Address line 1 must be a string' })
  @Transform(({ value }) => value?.trim())
  address_line1?: string;

  @IsOptional()
  @IsString({ message: 'Address line 2 must be a string' })
  @Transform(({ value }) => value?.trim())
  address_line2?: string;

  @IsOptional()
  @IsString({ message: 'City must be a string' })
  @Transform(({ value }) => value?.trim())
  city?: string;

  @IsOptional()
  @IsString({ message: 'State must be a string' })
  @Transform(({ value }) => value?.trim())
  state?: string;

  @IsOptional()
  @IsString({ message: 'Postal code must be a string' })
  @Transform(({ value }) => value?.trim())
  postal_code?: string;

  @IsOptional()
  @IsString({ message: 'Country must be a string' })
  @Transform(({ value }) => value?.trim())
  country?: string;

  @IsOptional()
  @IsString({ message: 'Phone must be a string' })
  @Transform(({ value }) => value?.trim())
  phone?: string;

  @IsOptional()
  @IsString({ message: 'Special instructions must be a string' })
  @Transform(({ value }) => value?.trim())
  special_instructions?: string;

  @IsOptional()
  @IsBoolean({ message: 'is_default must be a boolean' })
  is_default?: boolean;
}

export class AddressParamsDto {
  @Type(() => Number)
  @IsInt({ message: 'Address ID must be an integer' })
  @IsPositive({ message: 'Address ID must be positive' })
  id!: number;
}