import { Request, Response } from 'express';
import { 
  getProducts, 
  getProductById, 
  getCategories, 
  createProduct, 
  updateProduct, 
  deleteProduct 
} from '../../src/controllers/product-supabase.controller';
import { supabase } from '../../src/config/supabase';
import { mockRequest, mockResponse } from '../mocks/express.mock';
import '../jest.setup';

// Mock dependencies
jest.mock('../../src/config/supabase');

const mockedSupabase = supabase as jest.Mocked<typeof supabase>;

describe('Product Controller', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;

  const testProduct = {
    id: '1',
    name: 'Test Product',
    description: 'Test Description',
    slug: 'test-product',
    price: 29.99,
    stock_quantity: 10,
    sku: 'TEST001',
    category_id: '1',
    categoria: 'electronics',
    is_active: true,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
    product_images: [
      { id: '1', image_url: 'https://example.com/image1.jpg', is_primary: true },
      { id: '2', image_url: 'https://example.com/image2.jpg', is_primary: false }
    ]
  };

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    jest.clearAllMocks();
  });

  describe('getProducts', () => {
    it('should get products successfully with default pagination', async () => {
      const mockProducts = [testProduct];
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: mockProducts,
          error: null,
          count: 1
        })
      };

      mockedSupabase.from.mockReturnValue(mockQuery as any);

      // Mock count query
      mockedSupabase.from.mockReturnValueOnce(mockQuery as any)
        .mockReturnValueOnce({
          select: jest.fn().mockResolvedValue({
            count: 1,
            error: null
          })
        } as any);

      await getProducts(req as Request, res as Response);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: [{
          id: testProduct.id,
          nombre: testProduct.name,
          descripcion: testProduct.description,
          short_description: testProduct.description,
          slug: testProduct.slug,
          stock: testProduct.stock_quantity,
          imagen_url: 'https://example.com/image1.jpg'
        }],
        meta: {
          total: 1,
          page: 1,
          limit: 20,
          pages: 1
        }
      });
    });

    it('should filter products by category', async () => {
      req.query = { category: 'electronics' };

      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: [testProduct],
          error: null
        })
      };

      mockedSupabase.from.mockReturnValue(mockQuery as any);

      // Mock count query
      mockedSupabase.from.mockReturnValueOnce(mockQuery as any)
        .mockReturnValueOnce({
          select: jest.fn().mockResolvedValue({
            count: 1,
            error: null
          })
        } as any);

      await getProducts(req as Request, res as Response);

      expect(mockQuery.eq).toHaveBeenCalledWith('categoria', 'electronics');
    });

    it('should search products by name and description', async () => {
      req.query = { search: 'test' };

      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: [testProduct],
          error: null
        })
      };

      mockedSupabase.from.mockReturnValue(mockQuery as any);
      
      // Mock count query
      mockedSupabase.from.mockReturnValueOnce(mockQuery as any)
        .mockReturnValueOnce({
          select: jest.fn().mockResolvedValue({
            count: 1,
            error: null
          })
        } as any);

      await getProducts(req as Request, res as Response);

      expect(mockQuery.or).toHaveBeenCalledWith('name.ilike.%test%,description.ilike.%test%,categoria.ilike.%test%');
    });

    it('should handle pagination parameters', async () => {
      req.query = { page: '2', limit: '10' };

      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: [],
          error: null
        })
      };

      mockedSupabase.from.mockReturnValue(mockQuery as any);
      
      // Mock count query
      mockedSupabase.from.mockReturnValueOnce(mockQuery as any)
        .mockReturnValueOnce({
          select: jest.fn().mockResolvedValue({
            count: 25,
            error: null
          })
        } as any);

      await getProducts(req as Request, res as Response);

      expect(mockQuery.range).toHaveBeenCalledWith(10, 19); // page 2, limit 10: offset 10-19
    });

    it('should handle database error', async () => {
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' }
        })
      };

      mockedSupabase.from.mockReturnValue(mockQuery as any);

      await expect(getProducts(req as Request, res as Response))
        .rejects.toThrow('Error fetching products');
    });
  });

  describe('getProductById', () => {
    beforeEach(() => {
      req.params = { id: '1' };
    });

    it('should get product by ID successfully', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testProduct,
              error: null
            })
          })
        })
      } as any);

      await getProductById(req as Request, res as Response);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: testProduct
      });
    });

    it('should throw error if product not found', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(getProductById(req as Request, res as Response))
        .rejects.toThrow('Product not found');
    });
  });

  describe('getCategories', () => {
    it('should get unique categories successfully', async () => {
      const mockCategories = [
        { categoria: 'electronics' },
        { categoria: 'clothing' },
        { categoria: 'electronics' } // duplicate
      ];

      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          not: jest.fn().mockResolvedValue({
            data: mockCategories,
            error: null
          })
        })
      } as any);

      await getCategories(req as Request, res as Response);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: ['electronics', 'clothing']
      });
    });

    it('should handle database error', async () => {
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          not: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' }
          })
        })
      } as any);

      await expect(getCategories(req as Request, res as Response))
        .rejects.toThrow('Error fetching categories');
    });
  });

  describe('createProduct', () => {
    const createProductData = {
      name: 'New Product',
      description: 'New Description',
      price: 39.99,
      stock_quantity: 15,
      sku: 'NEW001',
      category_id: '2',
      is_active: true
    };

    beforeEach(() => {
      req.body = createProductData;
    });

    it('should create product successfully', async () => {
      const createdProduct = { ...testProduct, ...createProductData, id: '2' };

      // Mock SKU check (not exists)
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      // Mock slug check (not exists)
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      // Mock product creation
      mockedSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: createdProduct,
              error: null
            })
          })
        })
      } as any);

      await createProduct(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Product created successfully',
        data: createdProduct
      });
    });

    it('should return error if SKU already exists', async () => {
      // Mock SKU check (exists)
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: '1' },
              error: null
            })
          })
        })
      } as any);

      await expect(createProduct(req as Request, res as Response))
        .rejects.toThrow('Product with this SKU already exists');
    });

    it('should generate unique slug if slug exists', async () => {
      // Mock SKU check (not exists)
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      // Mock slug check (first exists, second doesn't)
      mockedSupabase.from
        .mockReturnValueOnce({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: { id: '1' },
                error: null
              })
            })
          })
        } as any)
        .mockReturnValueOnce({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { code: 'PGRST116' }
              })
            })
          })
        } as any);

      // Mock product creation
      const insertMock = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: { ...createProductData, slug: 'new-product-1' },
            error: null
          })
        })
      });

      mockedSupabase.from.mockReturnValueOnce({
        insert: insertMock
      } as any);

      await createProduct(req as Request, res as Response);

      expect(insertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: 'new-product-1'
        })
      );
    });

    it('should handle creation error', async () => {
      // Mock SKU check (not exists)
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      // Mock slug check (not exists)
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      // Mock creation error
      mockedSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Creation failed' }
            })
          })
        })
      } as any);

      await expect(createProduct(req as Request, res as Response))
        .rejects.toThrow('Error creating product: Creation failed');
    });
  });

  describe('updateProduct', () => {
    const updateData = {
      name: 'Updated Product',
      price: 49.99,
      stock_quantity: 20
    };

    beforeEach(() => {
      req.params = { id: '1' };
      req.body = updateData;
    });

    it('should update product successfully', async () => {
      const updatedProduct = { ...testProduct, ...updateData };

      // Mock product exists check
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testProduct,
              error: null
            })
          })
        })
      } as any);

      // Mock slug uniqueness check
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            neq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { code: 'PGRST116' }
              })
            })
          })
        })
      } as any);

      // Mock update
      mockedSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: updatedProduct,
                error: null
              })
            })
          })
        })
      } as any);

      await updateProduct(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Product updated successfully',
        data: updatedProduct
      });
    });

    it('should throw error if product not found', async () => {
      // Mock product not found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(updateProduct(req as Request, res as Response))
        .rejects.toThrow('Product not found');
    });

    it('should handle SKU conflict', async () => {
      const updateWithSku = { ...updateData, sku: 'EXISTING001' };
      req.body = updateWithSku;

      // Mock product exists
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: testProduct,
              error: null
            })
          })
        })
      } as any);

      // Mock SKU conflict
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            neq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: { id: '2' },
                error: null
              })
            })
          })
        })
      } as any);

      await expect(updateProduct(req as Request, res as Response))
        .rejects.toThrow('Product with this SKU already exists');
    });
  });

  describe('deleteProduct', () => {
    beforeEach(() => {
      req.params = { id: '1' };
    });

    it('should delete product successfully (soft delete)', async () => {
      // Mock product exists
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: '1', name: 'Test Product' },
              error: null
            })
          })
        })
      } as any);

      // Mock soft delete
      mockedSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: { id: '1', name: 'Test Product' },
                error: null
              })
            })
          })
        })
      } as any);

      await deleteProduct(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Product deleted successfully',
        data: {
          id: '1',
          name: 'Test Product'
        }
      });
    });

    it('should throw error if product not found', async () => {
      // Mock product not found
      mockedSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      } as any);

      await expect(deleteProduct(req as Request, res as Response))
        .rejects.toThrow('Product not found');
    });

    it('should handle delete error', async () => {
      // Mock product exists
      mockedSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: '1', name: 'Test Product' },
              error: null
            })
          })
        })
      } as any);

      // Mock delete error
      mockedSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { message: 'Delete failed' }
              })
            })
          })
        })
      } as any);

      await expect(deleteProduct(req as Request, res as Response))
        .rejects.toThrow('Error deleting product');
    });
  });
});
