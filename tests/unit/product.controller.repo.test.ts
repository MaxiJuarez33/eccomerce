import { Request, Response } from 'express';
import { getProducts, getProductById, createProduct, updateProduct, deleteProduct, getCategories } from '../../src/controllers/product-supabase.controller';
import { mockRequest, mockResponse } from '../mocks/express.mock';
import '../jest.setup';

jest.mock('../../src/repositories', () => ({
  productRepository: {
    findMany: jest.fn(),
    findById: jest.fn(),
    createProduct: jest.fn(),
    updateProduct: jest.fn(),
    softDeleteProduct: jest.fn()
  },
  categoryRepository: { findMany: jest.fn() }
}));

import { productRepository, categoryRepository } from '../../src/repositories';
const mockedProductRepo = productRepository as jest.Mocked<typeof productRepository>;
const mockedCategoryRepo = categoryRepository as jest.Mocked<typeof categoryRepository>;

describe('Product Controller (repository based, clean)', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;

  const repoRow = {
    id: '1',
    name: 'Test Product',
    description: 'Long description for preview shortening logic lorem ipsum dolor sit amet consectetur adipiscing elit sed do.',
    slug: 'test-product',
    price: '29.99',
    stock_quantity: 10,
    sku: 'TEST001',
    category_id: 1,
    image_folder: 'folder1',
    power: '100W',
    is_active: true,
    categories: { name: 'Electronics' }
  } as any;

  const productBase = {
    id: '1',
    name: 'Test Product',
    description: 'Short Desc',
    slug: 'test-product',
    price: 29.99,
    stock_quantity: 10,
    sku: 'TEST001',
    category_id: 1,
    image_folder: 'folder1',
    power: '100W',
    is_active: true
  };

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    (res as any).locals = {}; // ensure locals object for metrics/cache flags
    jest.clearAllMocks();
  });

  describe('getProducts', () => {
    it('returns paginated products (defaults)', async () => {
      mockedProductRepo.findMany.mockResolvedValue({ data: [repoRow], total: 1, page: 1, limit: 20 });
      await getProducts(req as Request, res as Response);
      expect(mockedProductRepo.findMany).toHaveBeenCalledWith({ category: undefined, search: undefined, page: 1, limit: 20 });
      const body = (res.json as jest.Mock).mock.calls[0][0];
      expect(body.success).toBe(true);
      expect(body.meta).toEqual({ total: 1, page: 1, limit: 20, pages: 1 });
      expect(body.data[0]).toMatchObject({ id: '1', name: 'Test Product' });
    });
  });

  describe('getProductById', () => {
    beforeEach(() => { req!.params = { id: '1' }; });
    it('returns product', async () => {
      (mockedProductRepo.findById as any).mockResolvedValue({ data: productBase, error: null });
      await getProductById(req as Request, res as Response);
      expect(mockedProductRepo.findById).toHaveBeenCalledWith('1');
      expect(res!.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
    });
  });

  describe('getCategories', () => {
    it('returns distinct names set', async () => {
      mockedCategoryRepo.findMany.mockResolvedValue({ data: [{ name: 'electronics' }, { name: 'clothing' }, { name: 'electronics' }], error: null } as any);
      await getCategories(req as Request, res as Response);
      expect(res!.json).toHaveBeenCalledWith({ success: true, data: ['electronics', 'clothing'] });
    });
  });

  describe('createProduct', () => {
    const dto = { name: 'New Product', description: 'New', price: 10, stock_quantity: 1, sku: 'NEW001', category_id: 1, is_active: true };
    beforeEach(() => { req!.body = dto; });
    it('creates and returns 201', async () => {
      mockedProductRepo.createProduct.mockResolvedValue({ ...productBase, id: '2', slug: 'new-product' } as any);
      await createProduct(req as Request, res as Response);
      expect(mockedProductRepo.createProduct).toHaveBeenCalledWith(dto);
      expect(res!.status).toHaveBeenCalledWith(201);
    });
  });

  describe('updateProduct', () => {
    const updateDto = { name: 'Updated', price: 20, stock_quantity: 5 };
    beforeEach(() => { req!.params = { id: '1' }; req!.body = updateDto; });
    it('updates and returns 200', async () => {
      mockedProductRepo.updateProduct.mockResolvedValue({ ...productBase, ...updateDto });
      await updateProduct(req as Request, res as Response);
      expect(mockedProductRepo.updateProduct).toHaveBeenCalledWith('1', updateDto);
      expect(res!.status).toHaveBeenCalledWith(200);
    });
  });

  describe('deleteProduct', () => {
    beforeEach(() => { req!.params = { id: '1' }; });
    it('soft deletes and returns 200', async () => {
      mockedProductRepo.softDeleteProduct.mockResolvedValue({ id: '1', name: 'Test Product' });
      await deleteProduct(req as Request, res as Response);
      expect(mockedProductRepo.softDeleteProduct).toHaveBeenCalledWith('1');
      expect(res!.status).toHaveBeenCalledWith(200);
    });
  });
});
