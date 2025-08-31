# Database Dependency Injection Implementation Guide

## Overview

This document explains the database dependency injection system implemented to make the e-commerce API generic and compatible with multiple PostgreSQL providers (not just Supabase).

## Architecture

### 1. Database Abstraction Layer

The system uses a layered architecture:

- **Interface Layer**: Defines database operations contracts
- **Implementation Layer**: Specific database provider implementations
- **Factory Layer**: Creates appropriate database instances
- **Repository Layer**: High-level business operations
- **Service Layer**: Centralized repository access

### 2. Key Components

#### Database Interfaces (`src/interfaces/database.interface.ts`)

- `IDatabase`: Core database operations (CRUD, queries)
- `IAuthDatabase`: Authentication-specific operations
- `IStorageDatabase`: File storage operations
- `DatabaseConfig`: Configuration structure

#### Database Implementations

- `SupabaseDatabase` (`src/database/supabase.database.ts`): Supabase provider
- `PostgreSQLDatabase` (`src/database/postgresql.database.ts`): Direct PostgreSQL provider

#### Factory Pattern (`src/database/database.factory.ts`)

Creates database instances based on configuration:

```typescript
const config = DatabaseFactory.getConfigFromEnv();
const database = await DatabaseFactory.createDatabase(config);
```

#### Repository Pattern (`src/repositories/`)

- `GenericRepository`: Base repository with common operations
- Entity-specific repositories: `UserRepository`, `ProductRepository`, etc.

#### Service Layer (`src/services/repository.service.ts`)

Centralized access to all repositories with dependency injection.

## Configuration

### Environment Variables

Add to `.env`:

```bash
# Database provider: 'supabase', 'postgresql', 'prisma'
DATABASE_PROVIDER=supabase

# Supabase Configuration (when DATABASE_PROVIDER=supabase)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_API_KEY=your_supabase_service_role_key

# PostgreSQL Direct Configuration (when DATABASE_PROVIDER=postgresql)
DATABASE_URL=postgresql://user:password@host:port/database
# OR individual parameters:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce_db
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false
```

### Initialization

In `server.ts`:

```typescript
import { initializeDatabases, closeDatabases } from "./config/database-new";

async function startServer() {
  await initializeDatabases();
  // ... start server
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  await closeDatabases();
  process.exit(0);
});
```

## Usage Examples

### 1. Using Repositories in Controllers

**Old way (direct Supabase):**

```typescript
import { supabase } from "../config/supabase";

export const getProducts = async (req: Request, res: Response) => {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_active", true);
  // ...
};
```

**New way (Repository Pattern):**

```typescript
import { getProductRepository } from "../services/repository.service";

export const getProducts = async (req: Request, res: Response) => {
  const productRepo = getProductRepository();
  const filters = [{ column: "is_active", operator: "eq", value: true }];
  const products = await productRepo.findBy(filters);
  // ...
};
```

### 2. Advanced Repository Operations

```typescript
const productRepo = getProductRepository();

// Pagination
const result = await productRepo.paginate(1, 20, filters);

// Search
const products = await productRepo.searchByName("laptop");

// Low stock
const lowStock = await productRepo.findLowStock(10);

// Custom operations
const activeProducts = await productRepo.findActive();
const categoryProducts = await productRepo.findByCategory("cat-123");
```

### 3. Direct Database Access

```typescript
import { getDatabase } from "../config/database-new";

const db = getDatabase();

// Raw SQL query
const result = await db.query("SELECT * FROM products WHERE price > $1", [100]);

// Structured query
const products = await db.select("products", {
  filters: [{ column: "price", operator: "gt", value: 100 }],
  limit: 10,
});
```

## Migration Strategy

### Phase 1: Setup Infrastructure ✅

- [x] Create database interfaces
- [x] Implement Supabase adapter
- [x] Implement PostgreSQL adapter
- [x] Create factory pattern
- [x] Create repository layer
- [x] Update configuration system

### Phase 2: Migrate Controllers (In Progress)

- [ ] Create example controller (`product-repository.controller.ts`)
- [ ] Update route configurations
- [ ] Test with existing Supabase setup
- [ ] Gradually migrate other controllers

### Phase 3: Complete Migration

- [ ] Update all controllers to use repositories
- [ ] Remove direct Supabase imports
- [ ] Update tests
- [ ] Documentation updates

## Database Provider Support

### Supabase (Fully Supported)

- ✅ CRUD operations
- ✅ Authentication
- ✅ File storage
- ✅ Row Level Security
- ✅ Real-time subscriptions (via original client)

### PostgreSQL Direct (Basic Support)

- ✅ CRUD operations
- ✅ Basic authentication (bcrypt)
- ❌ File storage (not supported)
- ❌ Row Level Security (manual implementation)
- ❌ Real-time subscriptions

### Future Providers

- 🔄 Prisma ORM
- 🔄 TypeORM
- 🔄 Drizzle ORM

## Benefits

1. **Database Agnostic**: Can switch between PostgreSQL providers easily
2. **Type Safety**: Full TypeScript support with proper interfaces
3. **Consistency**: Unified API across different database providers
4. **Testability**: Easy to mock database operations
5. **Scalability**: Repository pattern supports complex business logic
6. **Maintainability**: Clear separation of concerns

## Current Status

- ✅ Infrastructure complete
- ✅ Supabase adapter working
- ✅ PostgreSQL adapter basic implementation
- ⏳ Controller migration in progress
- ⏳ Full backward compatibility maintained

## Next Steps

1. Complete `product-repository.controller.ts` example
2. Test migration with existing Supabase setup
3. Create migration script for bulk controller updates
4. Update documentation and examples
5. Add comprehensive tests

## Notes

- Maintains backward compatibility with existing Supabase code
- Environment variable `DATABASE_PROVIDER` controls which database to use
- Legacy `supabase` import still works for gradual migration
- Repository pattern provides additional business logic capabilities
- Error handling is standardized across all providers
