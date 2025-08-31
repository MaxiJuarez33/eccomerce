# Configuration Files

This directory contains essential configuration files for the application.

## Files

### database.ts

- Configures the PostgreSQL database connection
- Creates and exports a connection pool used throughout the application
- Reads database configuration from environment variables

### jwt.ts

- Handles JWT (JSON Web Token) generation and verification
- Provides functions for token creation and validation
- Exports token configuration like expiration times

### mercadopago.ts

- Configures MercadoPago payment gateway integration
- Provides functions for creating payment preferences
- Handles retrieving payment and merchant order information from MercadoPago API

## Environment Variables

The application uses the following environment variables. Make sure to set them in your `.env` file:

```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password

# JWT Configuration
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE=7d

# MercadoPago Configuration
MERCADOPAGO_ACCESS_TOKEN=your_mercadopago_access_token
FRONTEND_URL=http://localhost:4321
BACKEND_URL=http://localhost:3000
```

For detailed examples of environment configuration, see the example files in the `docs` directory.
