/**
 * Example: How to use the new Database Dependency Injection System
 * 
 * This example shows how to:
 * 1. Initialize databases with different providers
 * 2. Use the repository pattern for business logic
 * 3. Switch between providers without changing business logic
 */

import { DatabaseFactory } from '../database/database.factory';
import { ProductRepository } from '../repositories/entities.repository';
import { CreateProductDto } from '../dto/product.dto';

/**
 * Example 1: Using Supabase provider
 */
async function exampleWithSupabase() {
  console.log('\n=== Example 1: Using Supabase ===');
  
  // Set environment variables for Supabase
  process.env.DATABASE_PROVIDER = 'supabase';
  process.env.SUPABASE_URL = 'your-supabase-url';
  process.env.SUPABASE_ANON_KEY = 'your-supabase-anon-key';
  
  try {
    // Get configuration and create database instance
    const config = DatabaseFactory.getDatabaseConfig();
    const database = await DatabaseFactory.createDatabase(config);
    
    // Create repository instance
    const productRepo = new ProductRepository(database);
    
    // Use repository methods
    const products = await productRepo.findAll();
    console.log(`Found ${products.length} products with Supabase`);
    
    // Disconnect when done
    await DatabaseFactory.disconnectAll();
    
  } catch (error) {
    console.error('Supabase example error:', error);
  }
}

/**
 * Example 2: Using PostgreSQL provider
 */
async function exampleWithPostgreSQL() {
  console.log('\n=== Example 2: Using PostgreSQL ===');
  
  // Set environment variables for PostgreSQL
  process.env.DATABASE_PROVIDER = 'postgresql';
  process.env.DATABASE_HOST = 'localhost';
  process.env.DATABASE_PORT = '5432';
  process.env.DATABASE_NAME = 'ecommerce';
  process.env.DATABASE_USER = 'postgres';
  process.env.DATABASE_PASSWORD = 'password';
  
  try {
    // Get configuration and create database instance
    const config = DatabaseFactory.getDatabaseConfig();
    const database = await DatabaseFactory.createDatabase(config);
    
    // Create repository instance (same interface!)
    const productRepo = new ProductRepository(database);
    
    // Use repository methods (same code!)
    const products = await productRepo.findAll();
    console.log(`Found ${products.length} products with PostgreSQL`);
    
    // Example: Create a new product
    const newProduct = {
      name: 'Example Product',
      description: 'A test product created via repository pattern',
      price: 99.99,
      category_id: '1',
      stock_quantity: 10,
      is_active: true
    };
    
    const created = await productRepo.create(newProduct);
    console.log('Product created successfully:', created.id);
    
    // Disconnect when done
    await DatabaseFactory.disconnectAll();
    
  } catch (error) {
    console.error('PostgreSQL example error:', error);
  }
}

/**
 * Example 3: Direct database operations
 */
async function exampleDirectOperations() {
  console.log('\n=== Example 3: Direct Database Operations ===');
  
  try {
    const config = DatabaseFactory.getDatabaseConfig();
    const database = await DatabaseFactory.createDatabase(config);
    
    // Direct database queries
    const categories = await database.select('categories', {
      select: 'id, name, description',
      limit: 5
    });
    
    console.log('Categories:', categories.data);
    
    // With filters
    const activeProducts = await database.select('products', {
      select: 'id, name, price',
      filters: [
        { column: 'is_active', operator: 'eq', value: true }
      ],
      orderBy: [{ column: 'created_at', ascending: false }],
      limit: 10
    });
    
    console.log(`Found ${activeProducts.data?.length || 0} active products`);
    
  } catch (error) {
    console.error('Direct operations example error:', error);
  }
}

/**
 * Example 4: Authentication operations
 */
async function exampleAuthOperations() {
  console.log('\n=== Example 4: Authentication Operations ===');
  
  try {
    const config = DatabaseFactory.getDatabaseConfig();
    const authDb = await DatabaseFactory.createAuthDatabase(config);
    
    // Only works with providers that support auth (like Supabase)
    if (config.provider === 'supabase') {
      // Example auth operations
      const signUpResult = await authDb.signUp('test@example.com', 'password123');
      console.log('Sign up result:', signUpResult.error ? 'Failed' : 'Success');
      
      const signInResult = await authDb.signIn('test@example.com', 'password123');
      console.log('Sign in result:', signInResult.error ? 'Failed' : 'Success');
    } else {
      console.log('Auth operations only available with Supabase provider');
    }
    
  } catch (error) {
    console.error('Auth operations example error:', error);
  }
}

/**
 * Example 5: Storage operations
 */
async function exampleStorageOperations() {
  console.log('\n=== Example 5: Storage Operations ===');
  
  try {
    const config = DatabaseFactory.getDatabaseConfig();
    
    // Storage is currently only supported with Supabase
    if (config.provider === 'supabase') {
      const storageDb = await DatabaseFactory.createStorageDatabase(config);
      
      // List buckets
      const buckets = await storageDb.listBuckets();
      console.log('Available buckets:', buckets.data?.map(b => b.name));
      
      // Generate public URL for a file
      const publicUrl = storageDb.getPublicUrl('products', 'sample-image.jpg');
      console.log('Public URL:', publicUrl);
      
    } else {
      console.log('Storage operations only available with Supabase provider');
    }
    
  } catch (error) {
    console.error('Storage operations example error:', error);
  }
}

/**
 * Run all examples
 */
async function runAllExamples() {
  console.log('🚀 Database Dependency Injection Examples');
  console.log('==========================================');
  
  // Note: These examples require proper environment configuration
  // Uncomment the examples you want to test:
  
  // await exampleWithSupabase();
  // await exampleWithPostgreSQL();
  // await exampleDirectOperations();
  // await exampleAuthOperations();
  // await exampleStorageOperations();
  
  console.log('\n✅ Examples completed!');
  console.log('\nTo run these examples:');
  console.log('1. Set up your environment variables (.env file)');
  console.log('2. Uncomment the example functions you want to test');
  console.log('3. Run: npx tsx src/examples/database-usage-example.ts');
}

// Export for use in other files
export {
  exampleWithSupabase,
  exampleWithPostgreSQL,
  exampleDirectOperations,
  exampleAuthOperations,
  exampleStorageOperations,
  runAllExamples
};

// Run examples if this file is executed directly
if (require.main === module) {
  runAllExamples().catch(console.error);
}
