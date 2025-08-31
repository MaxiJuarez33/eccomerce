import { IsNumber, IsPositive } from 'class-validator';
import { Transform } from 'class-transformer';

export class AddToWishlistDto {
  @IsNumber({}, { message: 'Product ID must be a number' })
  @IsPositive({ message: 'Product ID must be positive' })
  @Transform(({ value }) => parseInt(value))
  product_id!: number;
}

export class WishlistItemParamsDto {
  @IsNumber({}, { message: 'ID must be a number' })
  @IsPositive({ message: 'ID must be positive' })
  @Transform(({ value }) => parseInt(value))
  id!: number;
}
