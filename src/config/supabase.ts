import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

// Verificar que las variables de entorno necesarias estén definidas
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_API_KEY) {
  throw new Error('Las variables de entorno SUPABASE_URL y SUPABASE_API_KEY deben estar definidas');
}

// Crear cliente de Supabase
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_API_KEY
);

// Función para probar la conexión a Supabase
export async function testSupabaseConnection(): Promise<boolean> {
  try {
    // Intentar una consulta simple para verificar la conexión
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('❌ Error al conectar con Supabase:', error);
      return false;
    }
    
    console.log('✅ Conexión a Supabase establecida con éxito');
    return true;
  } catch (error) {
    console.error('❌ Error al conectar con Supabase:', error);
    return false;
  }
}

export default supabase;
