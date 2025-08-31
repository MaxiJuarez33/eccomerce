# 🗄️ Documentación del Script de Base de Datos - E-commerce Template

## 📋 Resumen

Este documento explica el script de base de datos reorganizado para e-commerce genérico, detallando cada componente y su propósito.

## 🔧 UUID-OSSP Extension - ¿Para qué sirve?

### ¿Qué es UUID-OSSP?

**UUID-OSSP** es una extensión de PostgreSQL que proporciona funciones para generar **UUIDs (Universally Unique Identifiers)**.

### ¿Por qué la incluimos?

Aunque actualmente usamos `BIGSERIAL` para IDs principales, UUID-OSSP es útil para:

1. **🔐 Tokens de sesión únicos**

   ```sql
   -- Ejemplo: Generar token de sesión de carrito
   UPDATE carts SET session_id = uuid_generate_v4() WHERE user_id IS NULL;
   ```

2. **💳 Referencias externas de pago**

   ```sql
   -- Ejemplo: ID único para transacciones MercadoPago
   INSERT INTO payments (payment_id, ...) VALUES (uuid_generate_v4(), ...);
   ```

3. **🔗 Claves API y webhooks**

   ```sql
   -- Ejemplo: Generar clave única para webhook
   SELECT uuid_generate_v4() as webhook_key;
   ```

4. **📧 Tracking de emails**
   ```sql
   -- Ejemplo: ID único para seguimiento de emails
   SELECT uuid_generate_v4() as email_tracking_id;
   ```

### Funciones principales disponibles:

- `uuid_generate_v1()` - Basado en tiempo y MAC address
- `uuid_generate_v4()` - Completamente aleatorio (más usado)
- `uuid_nil()` - UUID nulo (00000000-0000-0000-0000-000000000000)

## 📊 Estructura del Script Reorganizado

### PASO 1: Extensiones y Funciones Utilitarias

- ✅ **UUID-OSSP**: Para generar identificadores únicos
- ✅ **update_modified_column()**: Función trigger para timestamps automáticos

### PASO 2: Usuarios y Autenticación

- ✅ **users**: Tabla principal de usuarios
- ✅ **addresses**: Direcciones de envío y facturación
- ✅ **RLS**: Políticas de seguridad a nivel de fila

### PASO 3: Catálogo de Productos

- ✅ **categories**: Categorías jerárquicas
- ✅ **products**: Catálogo principal
- ✅ **product_images**: Gestión de imágenes múltiples

### PASO 4: Carrito de Compras

- ✅ **carts**: Carritos para usuarios y sesiones
- ✅ **cart_items**: Items del carrito
- ✅ **RLS**: Seguridad para carritos anónimos

### PASO 5: Órdenes y Pedidos

- ✅ **orders**: Gestión completa de pedidos
- ✅ **order_items**: Items específicos con precios históricos
- ✅ **Shipping**: Campos de umbral y costo de envío

### PASO 6: Sistema de Pagos

- ✅ **payments**: Transacciones con múltiples proveedores
- ✅ **RLS**: Seguridad de pagos

### PASO 7: Sistema de Contacto

- ✅ **contact_messages**: Mensajes de clientes potenciales
- ✅ **Admin notes**: Notas internas

### PASO 8: Triggers Automáticos

- ✅ **updated_at**: Timestamps automáticos en todas las tablas

### PASO 9: Índices de Optimización

- ✅ **Performance**: Índices para consultas frecuentes
- ✅ **Búsquedas**: Optimización de filtros y ordenamiento

### PASO 10: Documentación

- ✅ **Comentarios**: Documentación en el schema
- ✅ **Metadatos**: Propósito de campos específicos

## 🆕 Nuevas Características Agregadas

### 1. **Campos de Shipping en Órdenes**

```sql
shipping_threshold DECIMAL(10, 2) DEFAULT 0, -- Umbral para envío gratis
shipping_cost DECIMAL(10, 2) DEFAULT 0,      -- Costo de envío aplicado
```

### 2. **Campos de Cancelación**

```sql
cancellation_reason TEXT,               -- Razón interna de cancelación
customer_message TEXT,                  -- Mensaje al cliente
cancelled_at TIMESTAMPTZ,               -- Fecha de cancelación
```

### 3. **Campos de Tracking**

```sql
tracking_number VARCHAR(255),           -- Número de seguimiento
estimated_delivery DATE,                -- Fecha estimada de entrega
```

### 4. **Sistema de Contacto Completo**

```sql
inquiry_type VARCHAR(50),               -- Tipo de consulta
admin_notes TEXT,                       -- Notas del administrador
is_read BOOLEAN DEFAULT false,          -- Estado de lectura
```

### 5. **Optimizaciones de Performance**

- Índices específicos para fechas
- Índices compuestos para filtros frecuentes
- Índices para el sistema de contacto

## 🔄 Migración desde el Schema Anterior

### Diferencias principales:

1. **Organización**: Script dividido en pasos lógicos
2. **Documentación**: Comentarios explicativos en cada sección
3. **Campos nuevos**: Shipping y cancelación en órdenes
4. **Tabla nueva**: contact_messages
5. **Índices mejorados**: Optimización de consultas
6. **RLS mejorado**: Políticas de seguridad más específicas

### Comandos de migración:

Si ya tienes el schema anterior, estos comandos aplicarán las nuevas características:

```sql
-- Agregar campos de shipping a órdenes existentes
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS shipping_threshold DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS shipping_cost DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(255),
ADD COLUMN IF NOT EXISTS estimated_delivery DATE,
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
ADD COLUMN IF NOT EXISTS customer_message TEXT,
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

-- Crear tabla de contacto si no existe
CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGSERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  company VARCHAR(255),
  inquiry_type VARCHAR(50) NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agregar índices de optimización
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_contact_messages_email ON contact_messages(email);
CREATE INDEX IF NOT EXISTS idx_contact_messages_read ON contact_messages(is_read);
```

## 🚀 Próximos Pasos

1. **Ejecutar el script**: Usar `supabase-schema-reorganized.sql`
2. **Verificar tablas**: Confirmar que todas se crearon correctamente
3. **Probar RLS**: Verificar políticas de seguridad
4. **Datos de prueba**: Insertar datos para testing
5. **Backend**: Actualizar conexión y tipos de datos
6. **Frontend**: Adaptar interfaces a los nuevos campos

## 🔍 Beneficios del Script Reorganizado

- ✅ **Claridad**: Cada paso tiene propósito específico
- ✅ **Mantenibilidad**: Fácil de entender y modificar
- ✅ **Documentación**: Comentarios explicativos
- ✅ **Escalabilidad**: Preparado para futuras funcionalidades
- ✅ **Performance**: Índices optimizados desde el inicio
- ✅ **Seguridad**: RLS configurado correctamente
