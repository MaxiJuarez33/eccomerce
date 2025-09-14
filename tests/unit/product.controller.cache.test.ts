import { Request, Response } from 'express';
import { getProducts, getCategories } from '../../src/controllers/product-supabase.controller';
import { mockRequest, mockResponse } from '../mocks/express.mock';
import '../jest.setup';

jest.mock('../../src/repositories', () => ({
  productRepository: { findMany: jest.fn() },
  categoryRepository: { findMany: jest.fn() }
}));

jest.mock('../../src/services', () => {
  const actual = jest.requireActual('../../src/services');
  return {
    ...actual,
    CacheService: {
      get: jest.fn(),
      set: jest.fn(),
      generateKey: actual.CacheService.generateKey,
      clearPattern: jest.fn()
    }
  };
});

import { productRepository, categoryRepository } from '../../src/repositories';
import { CacheService } from '../../src/services';

const mockedProductRepo = productRepository as jest.Mocked<typeof productRepository>;
const mockedCategoryRepo = categoryRepository as jest.Mocked<typeof categoryRepository>;
const mockedCache = CacheService as unknown as {
  get: jest.Mock;
  set: jest.Mock;
  generateKey: (...args: any[]) => string;
};

describe('Product Controller Cache Behavior', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    (res as any).locals = {};
    jest.clearAllMocks();
  });

  describe('getProducts cache', () => {
    it('returns cached response on second call', async () => {
      // First call: cache miss -> repository queried -> cache set
      mockedCache.get.mockReturnValueOnce(undefined);
  mockedProductRepo.findMany.mockResolvedValue({ data: [{ id: 1, name: 'A', description: 'd', slug: 'a', price: '1', stock_quantity: 1, image_folder: null, category_id: 1, power: null, sku: 'S', is_active: true, categories: { name: 'Cat' } } as any], total: 1, page: 1, limit: 20 });
      await getProducts(req as Request, res as Response);
      expect(mockedProductRepo.findMany).toHaveBeenCalledTimes(1);
      expect(mockedCache.set).toHaveBeenCalledTimes(1);
      expect((res!.json as jest.Mock).mock.calls[0][0].data[0].name).toBe('A');
  expect((res as any).locals.cacheHit).toBe(false);

      // Second call: cache hit -> repository NOT called
      const cachedPayload = (res!.json as jest.Mock).mock.calls[0][0];
      mockedCache.get.mockReturnValueOnce(cachedPayload);
      const res2 = mockResponse();
      (res2 as any).locals = {};
      await getProducts(req as Request, res2 as Response);
      expect(mockedProductRepo.findMany).toHaveBeenCalledTimes(1); // still 1
      expect((res2.json as jest.Mock).mock.calls[0][0]).toEqual(cachedPayload);
  expect((res2 as any).locals.cacheHit).toBe(true);
    });
  });

  describe('getCategories cache', () => {
    it('uses cache on second call', async () => {
      mockedCache.get
        .mockReturnValueOnce(undefined) // first miss
        .mockReturnValueOnce(['Electronics', 'Clothing']); // second hit

      mockedCategoryRepo.findMany.mockResolvedValue({ data: [{ name: 'Electronics' }, { name: 'Clothing' }], error: null } as any);

      await getCategories(req as Request, res as Response);
      expect(mockedCategoryRepo.findMany).toHaveBeenCalledTimes(1);
  expect((res as any).locals.cacheHit).toBe(false);

      const res2 = mockResponse();
      (res2 as any).locals = {};
      await getCategories(req as Request, res2 as Response);
      expect(mockedCategoryRepo.findMany).toHaveBeenCalledTimes(1); // unchanged
  expect((res2 as any).locals.cacheHit).toBe(true);
      expect((res2.json as jest.Mock).mock.calls[0][0].data).toEqual(['Electronics', 'Clothing']);
    });
  });
});
