# 🚀 E-commerce API Template - Setup Guide

This is a complete e-commerce backend API template built with Node.js, TypeScript, Express, and Supabase. Follow this guide to customize it for your business.

## 📋 Quick Setup Checklist

### 1. Environment Configuration

Copy `.env.example` to `.env` and configure these essential variables:

```bash
# Company Branding
COMPANY_NAME="Your Company Name"
COMPANY_EMAIL="contact@yourcompany.com"
COMPANY_PHONE="+1234567890"
COMPANY_HOURS="Monday to Friday 9:00-18:00"
COMPANY_DOMAIN="yourcompany.com"

# Email Configuration
EMAIL_FROM="noreply@yourcompany.com"
EMAIL_FROM_NAME="Your Company Name"
EMAIL_REPLY_TO="contact@yourcompany.com"

# Database (Supabase)
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_API_KEY="your-service-role-key"
SUPABASE_DB_URL="postgresql://postgres:password@your-project.supabase.co:5432/postgres"
```

### 2. Database Setup

1. Create a Supabase project
2. Run the database schema:
   ```bash
   # Execute in Supabase SQL Editor
   # Copy content from: database/supabase-schema-reorganized.sql
   ```
3. Seed with example data (optional):
   ```bash
   # Execute in Supabase SQL Editor
   # Copy content from: database/supabase-seed.sql
   ```

### 3. Email Service Setup

1. Create a [Resend](https://resend.com) account
2. Get your API key
3. Update environment variables:
   ```bash
   RESEND_API_KEY="re_your_api_key"
   EMAIL_PROVIDER="resend"
   ```

### 4. Payment Integration

Configure MercadoPago (or replace with your preferred payment processor):

```bash
MERCADOPAGO_ACCESS_TOKEN="your_access_token"
MERCADOPAGO_PUBLIC_KEY="your_public_key"
```

### 5. Admin User Setup

The template creates a default admin user:

- **Email**: `admin@yourcompany.com` (update in `database/supabase-seed.sql`)
- **Password**: `admin123` (change in production!)

## 🎨 Customization

### Product Categories

Edit `database/supabase-seed.sql` to add your product categories:

```sql
INSERT INTO categories (name, slug, description) VALUES
('Your Category', 'your-category', 'Category description'),
-- Add more categories...
```

### Email Templates

The email templates are fully customizable and use your company branding automatically through environment variables. Templates are located in:

- `src/services/email/resend.service.ts`

Available variables in templates:

- `${this.getCompanyName()}` - Your company name
- `${this.getCompanyEmail()}` - Your company email
- `${this.getCompanyPhone()}` - Your company phone
- `${this.getCompanyHours()}` - Your business hours

### Admin Panel

Update admin panel URLs in:

- `public/admin-tools/admin-legacy.html`
- `public/admin-tools/test-product-stock-management-api.html`

Change the production API URL from `api.yourcompany.com` to your actual domain.

## 🚀 Deployment

### Railway (Recommended)

1. Connect your GitHub repository to Railway
2. Add environment variables in Railway dashboard
3. Deploy automatically

### Other Platforms

The template works with any Node.js hosting platform:

- Vercel
- Netlify Functions
- AWS Lambda
- Digital Ocean
- Heroku

## 📚 Features Included

- ✅ **Authentication**: JWT-based user authentication
- ✅ **Products**: Complete product management with categories and images
- ✅ **Shopping Cart**: Session-based and user-based carts
- ✅ **Orders**: Full order processing workflow
- ✅ **Payments**: MercadoPago integration (easily replaceable)
- ✅ **Email System**: Automated emails with Resend
- ✅ **Admin Panel**: Web-based administration tools
- ✅ **Database**: PostgreSQL with Supabase
- ✅ **Security**: Rate limiting, CORS, input validation
- ✅ **TypeScript**: Full type safety

## 🔧 Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 📖 API Documentation

Complete API documentation is available in:

- `docs/api/API_ENDPOINTS.md`
- `docs/api/README.md`

## 🆘 Support

This is a template project. For customization and development support:

1. Check the documentation in the `docs/` folder
2. Review the example configurations
3. Test using the admin tools in `public/admin-tools/`

## 📄 License

ISC License - feel free to use this template for commercial projects.

---

**🎯 Ready to build your e-commerce platform!**
