import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import { AddToCartDto, UpdateCartItemDto, CartItemParamsDto } from '../../src/dto/cart.dto';
import { RegisterDto, LoginDto } from '../../src/dto/auth.dto';
import { CreateAddressDto, UpdateAddressDto } from '../../src/dto/address.dto';

describe('DTO Validations', () => {
  describe('AddToCartDto', () => {
    it('should validate correct cart data', async () => {
      const dto = new AddToCartDto();
      dto.product_id = 1;
      dto.quantity = 2;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should reject negative product_id', async () => {
      const dto = new AddToCartDto();
      dto.product_id = -1;
      dto.quantity = 1;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].constraints).toHaveProperty('isPositive');
    });

    it('should reject zero quantity', async () => {
      const dto = new AddToCartDto();
      dto.product_id = 1;
      dto.quantity = 0;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].constraints).toHaveProperty('min');
    });

    it('should reject non-integer values', async () => {
      const dto = new AddToCartDto();
      dto.product_id = 1.5;
      dto.quantity = 2.7;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('UpdateCartItemDto', () => {
    it('should validate correct quantity update', async () => {
      const dto = new UpdateCartItemDto();
      dto.quantity = 5;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should reject zero quantity', async () => {
      const dto = new UpdateCartItemDto();
      dto.quantity = 0;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('RegisterDto', () => {
    it('should validate correct registration data', async () => {
      const dto = new RegisterDto();
      dto.email = 'test@example.com';
      dto.password = 'password123';
      dto.first_name = 'John';
      dto.last_name = 'Doe';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should reject invalid email', async () => {
      const dto = new RegisterDto();
      dto.email = 'invalid-email';
      dto.password = 'password123';
      dto.first_name = 'John';
      dto.last_name = 'Doe';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].constraints).toHaveProperty('isEmail');
    });

    it('should reject short password', async () => {
      const dto = new RegisterDto();
      dto.email = 'test@example.com';
      dto.password = '123';
      dto.first_name = 'John';
      dto.last_name = 'Doe';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].constraints).toHaveProperty('minLength');
    });    it('should transform email to lowercase', async () => {
      const plainObject = {
        email: 'TEST@EXAMPLE.COM',
        password: 'password123',
        first_name: 'John',
        last_name: 'Doe'
      };

      // Use plainToClass to apply transformations
      const dto = plainToClass(RegisterDto, plainObject);
      
      // Validate to ensure transformations are applied
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.email).toBe('test@example.com');
    });
  });

  describe('LoginDto', () => {
    it('should validate correct login data', async () => {
      const dto = new LoginDto();
      dto.email = 'test@example.com';
      dto.password = 'password123';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should reject missing email', async () => {
      const dto = new LoginDto();
      dto.password = 'password123';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});
