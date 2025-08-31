/**
 * Repository Service - Centralized access to all repositories
 * Provides dependency injection for repositories
 */

import { getDatabase } from '../config/database-new';
import {
  UserRepository,
  ProductRepository,
  CategoryRepository,
  OrderRepository,
  OrderItemRepository,
  CartRepository,
  AddressRepository,
  ContactRepository,
  WishlistRepository
} from '../repositories/entities.repository';

export class RepositoryService {
  private static instance: RepositoryService | null = null;
  
  private _userRepository: UserRepository | null = null;
  private _productRepository: ProductRepository | null = null;
  private _categoryRepository: CategoryRepository | null = null;
  private _orderRepository: OrderRepository | null = null;
  private _orderItemRepository: OrderItemRepository | null = null;
  private _cartRepository: CartRepository | null = null;
  private _addressRepository: AddressRepository | null = null;
  private _contactRepository: ContactRepository | null = null;
  private _wishlistRepository: WishlistRepository | null = null;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): RepositoryService {
    if (!this.instance) {
      this.instance = new RepositoryService();
    }
    return this.instance;
  }

  /**
   * Reset singleton (useful for testing)
   */
  static reset(): void {
    this.instance = null;
  }

  // Repository getters with lazy initialization
  get users(): UserRepository {
    if (!this._userRepository) {
      this._userRepository = new UserRepository(getDatabase());
    }
    return this._userRepository;
  }

  get products(): ProductRepository {
    if (!this._productRepository) {
      this._productRepository = new ProductRepository(getDatabase());
    }
    return this._productRepository;
  }

  get categories(): CategoryRepository {
    if (!this._categoryRepository) {
      this._categoryRepository = new CategoryRepository(getDatabase());
    }
    return this._categoryRepository;
  }

  get orders(): OrderRepository {
    if (!this._orderRepository) {
      this._orderRepository = new OrderRepository(getDatabase());
    }
    return this._orderRepository;
  }

  get orderItems(): OrderItemRepository {
    if (!this._orderItemRepository) {
      this._orderItemRepository = new OrderItemRepository(getDatabase());
    }
    return this._orderItemRepository;
  }

  get cart(): CartRepository {
    if (!this._cartRepository) {
      this._cartRepository = new CartRepository(getDatabase());
    }
    return this._cartRepository;
  }

  get addresses(): AddressRepository {
    if (!this._addressRepository) {
      this._addressRepository = new AddressRepository(getDatabase());
    }
    return this._addressRepository;
  }

  get contacts(): ContactRepository {
    if (!this._contactRepository) {
      this._contactRepository = new ContactRepository(getDatabase());
    }
    return this._contactRepository;
  }

  get wishlists(): WishlistRepository {
    if (!this._wishlistRepository) {
      this._wishlistRepository = new WishlistRepository(getDatabase());
    }
    return this._wishlistRepository;
  }
}

// Export convenience function
export const getRepositories = () => RepositoryService.getInstance();

// Export individual repository getters for convenience
export const getUserRepository = () => getRepositories().users;
export const getProductRepository = () => getRepositories().products;
export const getCategoryRepository = () => getRepositories().categories;
export const getOrderRepository = () => getRepositories().orders;
export const getOrderItemRepository = () => getRepositories().orderItems;
export const getCartRepository = () => getRepositories().cart;
export const getAddressRepository = () => getRepositories().addresses;
export const getContactRepository = () => getRepositories().contacts;
export const getWishlistRepository = () => getRepositories().wishlists;
