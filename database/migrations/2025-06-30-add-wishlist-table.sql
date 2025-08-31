-- ================================================================================
-- 📝 MIGRACIÓN: Agregar tabla de wishlist
-- ================================================================================
-- Fecha: 2025-06-30
-- Propósito: Crear tabla para manejar lista de deseos de usuarios
-- ================================================================================

-- 💖 Tabla de wishlist (lista de deseos)
CREATE TABLE IF NOT EXISTS wishlist (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Asegurar que un usuario no pueda agregar el mismo producto dos veces
  UNIQUE(user_id, product_id)
);

-- 🔒 RLS (Row Level Security) para wishlist
-- Los usuarios solo pueden ver/manejar su propia wishlist
ALTER TABLE wishlist ENABLE ROW LEVEL SECURITY;

-- Política: Los usuarios solo pueden ver/manejar sus propios items de wishlist
CREATE POLICY "Users can manage own wishlist" ON wishlist
  FOR ALL USING (auth.uid()::text = user_id::text);

-- 🕒 Trigger para updated_at automático
CREATE TRIGGER update_wishlist_modtime 
  BEFORE UPDATE ON wishlist 
  FOR EACH ROW 
  EXECUTE FUNCTION update_modified_column();

-- 📝 Comentarios para documentación
COMMENT ON TABLE wishlist IS 'Lista de deseos de usuarios - productos guardados para comprar después';
COMMENT ON COLUMN wishlist.user_id IS 'ID del usuario propietario de la wishlist';
COMMENT ON COLUMN wishlist.product_id IS 'ID del producto agregado a la wishlist';
