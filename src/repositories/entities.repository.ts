/**
 * Specific Repositories for E-commerce Entities
 * Built on top of the generic repository pattern
 */

import { IDatabase, QueryFilter } from '../interfaces/database.interface';

import { GenericRepository } from './generic.repository';

// Type definitions for main entities
export interface User {
  id: string;
  email: string;
  password?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  role: 'user' | 'admin';
  created_at: string;
  updated_at?: string;
  metadata?: any;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  category_id: string;
  image_url?: string;
  stock: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Order {
  id: string;
  user_id: string;
  total_amount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  shipping_address: any;
  created_at: string;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  updated_at?: string;
}

export interface Address {
  id: string;
  user_id: string;
  type: 'shipping' | 'billing';
  street: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  is_default: boolean;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  category: string;
  message: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'closed';
  admin_reply?: string;
  created_at: string;
  updated_at?: string;
}

export interface Wishlist {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

// Repository Classes
export class UserRepository extends GenericRepository<User> {
  constructor(db: IDatabase) {
    super(db, 'users');
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.findOneByField('email', email);
  }

  async findAdmins(): Promise<User[]> {
    const filters: QueryFilter[] = [{ column: 'role', operator: 'eq', value: 'admin' }];
    return this.findBy(filters);
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.update(userId, { updated_at: new Date().toISOString() });
  }
}

export class ProductRepository extends GenericRepository<Product> {
  constructor(db: IDatabase) {
    super(db, 'products');
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    const filters: QueryFilter[] = [
      { column: 'category_id', operator: 'eq', value: categoryId },
      { column: 'is_active', operator: 'eq', value: true }
    ];
    return this.findBy(filters);
  }

  async findActive(): Promise<Product[]> {
    const filters: QueryFilter[] = [{ column: 'is_active', operator: 'eq', value: true }];
    return this.findBy(filters);
  }

  async searchByName(searchTerm: string): Promise<Product[]> {
    const filters: QueryFilter[] = [
      { column: 'name', operator: 'ilike', value: `%${searchTerm}%` },
      { column: 'is_active', operator: 'eq', value: true }
    ];
    return this.findBy(filters);
  }

  async updateStock(productId: string, newStock: number): Promise<Product | null> {
    return this.update(productId, { stock: newStock });
  }

  async findLowStock(threshold: number = 10): Promise<Product[]> {
    const filters: QueryFilter[] = [
      { column: 'stock', operator: 'lte', value: threshold },
      { column: 'is_active', operator: 'eq', value: true }
    ];
    return this.findBy(filters);
  }
}

export class CategoryRepository extends GenericRepository<Category> {
  constructor(db: IDatabase) {
    super(db, 'categories');
  }

  async findActive(): Promise<Category[]> {
    const filters: QueryFilter[] = [{ column: 'is_active', operator: 'eq', value: true }];
    return this.findBy(filters);
  }

  async findByName(name: string): Promise<Category | null> {
    return this.findOneByField('name', name);
  }
}

export class OrderRepository extends GenericRepository<Order> {
  constructor(db: IDatabase) {
    super(db, 'orders');
  }

  async findByUser(userId: string): Promise<Order[]> {
    const filters: QueryFilter[] = [{ column: 'user_id', operator: 'eq', value: userId }];
    return this.findBy(filters);
  }

  async findByStatus(status: Order['status']): Promise<Order[]> {
    const filters: QueryFilter[] = [{ column: 'status', operator: 'eq', value: status }];
    return this.findBy(filters);
  }

  async findPending(): Promise<Order[]> {
    return this.findByStatus('pending');
  }

  async updateStatus(orderId: string, status: Order['status']): Promise<Order | null> {
    return this.update(orderId, { status, updated_at: new Date().toISOString() });
  }

  async findRecentOrders(limit: number = 10): Promise<Order[]> {
    return this.findAll(undefined, { limit, orderBy: 'created_at DESC' });
  }
}

export class OrderItemRepository extends GenericRepository<OrderItem> {
  constructor(db: IDatabase) {
    super(db, 'order_items');
  }

  async findByOrder(orderId: string): Promise<OrderItem[]> {
    const filters: QueryFilter[] = [{ column: 'order_id', operator: 'eq', value: orderId }];
    return this.findBy(filters);
  }

  async findByProduct(productId: string): Promise<OrderItem[]> {
    const filters: QueryFilter[] = [{ column: 'product_id', operator: 'eq', value: productId }];
    return this.findBy(filters);
  }
}

export class CartRepository extends GenericRepository<CartItem> {
  constructor(db: IDatabase) {
    super(db, 'cart_items');
  }

  async findByUser(userId: string): Promise<CartItem[]> {
    const filters: QueryFilter[] = [{ column: 'user_id', operator: 'eq', value: userId }];
    return this.findBy(filters);
  }

  async findUserProduct(userId: string, productId: string): Promise<CartItem | null> {
    const filters: QueryFilter[] = [
      { column: 'user_id', operator: 'eq', value: userId },
      { column: 'product_id', operator: 'eq', value: productId }
    ];
    const results = await this.findBy(filters);
    return results.length > 0 ? results[0] : null;
  }

  async clearUserCart(userId: string): Promise<boolean> {
    const userItems = await this.findByUser(userId);
    const ids = userItems.map(item => item.id);
    return this.bulkDelete(ids);
  }

  async updateQuantity(cartItemId: string, quantity: number): Promise<CartItem | null> {
    return this.update(cartItemId, { quantity, updated_at: new Date().toISOString() });
  }
}

export class AddressRepository extends GenericRepository<Address> {
  constructor(db: IDatabase) {
    super(db, 'addresses');
  }

  async findByUser(userId: string): Promise<Address[]> {
    const filters: QueryFilter[] = [{ column: 'user_id', operator: 'eq', value: userId }];
    return this.findBy(filters);
  }

  async findUserDefault(userId: string, type?: Address['type']): Promise<Address | null> {
    const filters: QueryFilter[] = [
      { column: 'user_id', operator: 'eq', value: userId },
      { column: 'is_default', operator: 'eq', value: true }
    ];
    
    if (type) {
      filters.push({ column: 'type', operator: 'eq', value: type });
    }
    
    const results = await this.findBy(filters);
    return results.length > 0 ? results[0] : null;
  }

  async setAsDefault(addressId: string, userId: string, type: Address['type']): Promise<void> {
    // First, unset all default addresses of this type for the user
    const userAddresses = await this.findByUser(userId);
    const sameTypeAddresses = userAddresses.filter(addr => addr.type === type);
    
    for (const addr of sameTypeAddresses) {
      await this.update(addr.id, { is_default: false });
    }
    
    // Set the new default
    await this.update(addressId, { is_default: true });
  }
}

export class ContactRepository extends GenericRepository<Contact> {
  constructor(db: IDatabase) {
    super(db, 'contacts');
  }

  async findByStatus(status: Contact['status']): Promise<Contact[]> {
    const filters: QueryFilter[] = [{ column: 'status', operator: 'eq', value: status }];
    return this.findBy(filters);
  }

  async findByCategory(category: string): Promise<Contact[]> {
    const filters: QueryFilter[] = [{ column: 'category', operator: 'eq', value: category }];
    return this.findBy(filters);
  }

  async updateStatus(contactId: string, status: Contact['status'], adminReply?: string): Promise<Contact | null> {
    const updateData: Partial<Contact> = { 
      status, 
      updated_at: new Date().toISOString() 
    };
    
    if (adminReply) {
      updateData.admin_reply = adminReply;
    }
    
    return this.update(contactId, updateData);
  }

  async findPending(): Promise<Contact[]> {
    return this.findByStatus('pending');
  }
}

export class WishlistRepository extends GenericRepository<Wishlist> {
  constructor(db: IDatabase) {
    super(db, 'wishlists');
  }

  async findByUser(userId: string): Promise<Wishlist[]> {
    const filters: QueryFilter[] = [{ column: 'user_id', operator: 'eq', value: userId }];
    return this.findBy(filters);
  }

  async findUserProduct(userId: string, productId: string): Promise<Wishlist | null> {
    const filters: QueryFilter[] = [
      { column: 'user_id', operator: 'eq', value: userId },
      { column: 'product_id', operator: 'eq', value: productId }
    ];
    const results = await this.findBy(filters);
    return results.length > 0 ? results[0] : null;
  }

  async removeUserProduct(userId: string, productId: string): Promise<boolean> {
    const item = await this.findUserProduct(userId, productId);
    if (item) {
      return this.delete(item.id);
    }
    return false;
  }
}
