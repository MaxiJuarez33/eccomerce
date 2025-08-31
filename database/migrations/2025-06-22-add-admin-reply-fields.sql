-- Migración: Agregar campos para respuestas de admin a mensajes de contacto
-- Fecha: 2025-06-22
-- Descripción: Agrega campos para que los administradores puedan responder a las consultas de contacto

-- Agregar campos para respuestas
ALTER TABLE contact_messages 
ADD COLUMN IF NOT EXISTS is_resolved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS admin_reply TEXT,
ADD COLUMN IF NOT EXISTS admin_reply_sent_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS replied_by_admin_id BIGINT REFERENCES users(id);

-- Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_contact_messages_resolved ON contact_messages(is_resolved);
CREATE INDEX IF NOT EXISTS idx_contact_messages_replied_by ON contact_messages(replied_by_admin_id);

-- Índices adicionales para optimizar endpoints de contacto
CREATE INDEX IF NOT EXISTS idx_contact_messages_inquiry_type ON contact_messages(inquiry_type);
CREATE INDEX IF NOT EXISTS idx_contact_messages_admin_reply_sent ON contact_messages(admin_reply_sent_at);
CREATE INDEX IF NOT EXISTS idx_contact_messages_composite_admin ON contact_messages(is_read, inquiry_type, created_at);

-- Comentarios para documentación
COMMENT ON COLUMN contact_messages.is_resolved IS 'Indica si la consulta ha sido resuelta completamente';
COMMENT ON COLUMN contact_messages.admin_reply IS 'Respuesta del administrador al cliente';
COMMENT ON COLUMN contact_messages.admin_reply_sent_at IS 'Fecha y hora cuando se envió la respuesta';
COMMENT ON COLUMN contact_messages.replied_by_admin_id IS 'ID del administrador que respondió';
