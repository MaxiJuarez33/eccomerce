import { Request, Response } from 'express';
import { createProduct, updateProduct, deleteProduct } from '../../src/controllers/product-supabase.controller';
import { mockRequest, mockResponse } from '../mocks/express.mock';
import '../jest.setup';

jest.mock('../../src/repositories', () => ({
  productRepository: {
    createProduct: jest.fn(),
    updateProduct: jest.fn(),
    softDeleteProduct: jest.fn()
  }
}));

jest.mock('../../src/services', () => {
  const actual = jest.requireActual('../../src/services');
  return {
    ...actual,
    CacheService: {
      clearPattern: jest.fn()
    }
  };
});

import { productRepository } from '../../src/repositories';
const mockedRepo = productRepository as jest.Mocked<typeof productRepository>;

describe('Product Controller Error Paths', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    (res as any).locals = {};
    jest.clearAllMocks();
  });

  it('createProduct propagates repository error', async () => {
    req!.body = { name: 'X' } as any; // minimal
    mockedRepo.createProduct.mockRejectedValue(new Error('DB fail'));
    await expect(createProduct(req as Request, res as Response)).rejects.toThrow('DB fail');
  });

  it('updateProduct propagates repository error', async () => {
    req!.params = { id: '1' } as any;
    req!.body = { name: 'Y' } as any;
    mockedRepo.updateProduct.mockRejectedValue(new Error('Update fail'));
    await expect(updateProduct(req as Request, res as Response)).rejects.toThrow('Update fail');
  });

  it('deleteProduct propagates repository error', async () => {
    req!.params = { id: '2' } as any;
    mockedRepo.softDeleteProduct.mockRejectedValue(new Error('Delete fail'));
    await expect(deleteProduct(req as Request, res as Response)).rejects.toThrow('Delete fail');
  });
});
