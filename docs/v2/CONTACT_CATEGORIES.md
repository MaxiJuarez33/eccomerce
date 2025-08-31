# 📞 Categorías de Contacto - Cezeta Solar

## 📋 Índice

1. [Resumen](#resumen)
2. [Categorías Disponibles](#-categorías-disponibles)
   - [1. `general` - Consulta General](#1-general---consulta-general)
   - [2. `cotizacion` - Solicitar Cotización](#2-cotizacion---solicitar-cotización)
   - [3. `informacion` - Información de Productos](#3-informacion---información-de-productos)
   - [4. `soporte` - Soporte Técnico](#4-soporte---soporte-técnico)
   - [5. `instalacion` - Consulta sobre Instalación](#5-instalacion---consulta-sobre-instalación)
   - [6. `distribuidor` - Ser Distribuidor](#6-distribuidor---ser-distribuidor)
3. [Comparación con Versión Anterior](#-comparación-con-versión-anterior)
4. [Implementación Técnica](#-implementación-técnica)
5. [Impacto en Emails](#-impacto-en-emails)
6. [Beneficios del Cambio](#-beneficios-del-cambio)
7. [Notas de Implementación](#-notas-de-implementación)
8. [Próximos Pasos](#-próximos-pasos)

## Resumen

Sistema de categorización de mensajes de contacto actualizado para mejorar la gestión y segmentación de consultas de clientes.

## 📋 Categorías Disponibles

### 1. `general` - Consulta General

- **Descripción**: Consultas generales que no encajan en otras categorías específicas
- **Uso típico**: Preguntas sobre la empresa, ubicación, horarios, etc.
- **Ejemplo**: "¿Dónde están ubicados? ¿Cuáles son sus horarios de atención?"

### 2. `cotizacion` - Solicitar Cotización

- **Descripción**: Solicitudes específicas de presupuestos o cotizaciones
- **Uso típico**: Clientes que quieren precios para proyectos específicos
- **Ejemplo**: "Necesito una cotización para una instalación de 5kW en mi casa"

### 3. `informacion` - Información de Productos

- **Descripción**: Consultas sobre características, especificaciones o disponibilidad de productos
- **Uso típico**: Detalles técnicos, compatibilidad, garantías de productos
- **Ejemplo**: "¿Qué potencia tienen los paneles solares? ¿Incluyen inversor?"

### 4. `soporte` - Soporte Técnico

- **Descripción**: Problemas técnicos, troubleshooting o consultas post-venta
- **Uso típico**: Clientes existentes con problemas en sus instalaciones
- **Ejemplo**: "Mi inversor no está funcionando correctamente"

### 5. `instalacion` - Consulta sobre Instalación

- **Descripción**: Preguntas sobre el proceso de instalación, requisitos, tiempos
- **Uso típico**: Información sobre servicios de instalación y proceso
- **Ejemplo**: "¿Ustedes realizan la instalación? ¿Cuánto demora el proceso?"

### 6. `distribuidor` - Ser Distribuidor

- **Descripción**: Consultas comerciales para convertirse en distribuidor o revendedor
- **Uso típico**: Empresas interesadas en comercializar productos
- **Ejemplo**: "Estoy interesado en ser distribuidor de sus productos en mi zona"

## 📊 Comparación con Versión Anterior

### ❌ Categorías Eliminadas:

- `ventas` → Muy genérico, reemplazado por `cotizacion` e `informacion`
- `garantia` → No solicitado, se maneja en `soporte`
- `otro` → Muy genérico, se usa `general` para casos no específicos

### ✅ Categorías Nuevas:

- `informacion` → Específica para consultas de productos
- `distribuidor` → Para oportunidades comerciales B2B

### 🔄 Categorías Mantenidas:

- `general` → Consultas generales
- `cotizacion` → Solicitudes de presupuesto (antes era parte de `ventas`)
- `soporte` → Soporte técnico
- `instalacion` → Consultas sobre instalación

## 🔧 Implementación Técnica

### Archivo Principal:

```typescript
// src/dto/contact.dto.ts
export const INQUIRY_TYPES = [
  "general", // Consulta general
  "cotizacion", // Solicitar cotización
  "informacion", // Información de productos
  "soporte", // Soporte técnico
  "instalacion", // Consulta sobre instalación
  "distribuidor", // Ser distribuidor
] as const;
```

### Validación:

- **TypeScript**: Tipado estricto con validación automática
- **Backend**: Validación con `class-validator`
- **Frontend**: Lista disponible via API o importación directa

## 📧 Impacto en Emails

### Templates de Email:

- **Asunto**: "Nuevo mensaje de contacto - [Categoría Legible]"
- **Mapeo automático**: `cotizacion` → "Solicitar cotización"
- **Enrutamiento**: Cada categoría puede tener un flujo específico

### Gestión Administrativa:

- **Filtrado**: Los admins pueden filtrar mensajes por categoría
- **Priorización**: Algunas categorías pueden tener mayor prioridad
- **Asignación**: Diferentes equipos pueden manejar diferentes categorías

## 🎯 Beneficios del Cambio

### Para el Cliente:

- **Claridad**: Opciones más específicas y comprensibles
- **Precisión**: Mejor categorización de su consulta
- **Respuesta**: Direccionamiento más efectivo al equipo correcto

### Para el Equipo:

- **Organización**: Mejor segmentación de consultas
- **Eficiencia**: Filtrado y priorización más efectivos
- **Métricas**: Análisis más detallado de tipos de consulta

### Para el Negocio:

- **Oportunidades**: Identificación clara de leads (cotizaciones, distribuidores)
- **Soporte**: Separación clara entre ventas y soporte técnico
- **Escalabilidad**: Sistema más profesional y escalable

## 📝 Notas de Implementación

- **Retrocompatibilidad**: No afecta mensajes existentes
- **Migración**: No requiere migración de datos
- **Validación**: Frontend debe actualizarse para usar las nuevas categorías
- **Testing**: Todas las categorías validadas en desarrollo

## 🚀 Próximos Pasos

1. **Frontend**: Actualizar formularios de contacto
2. **Dashboard**: Implementar filtros por nueva categorización
3. **Métricas**: Crear reportes por tipo de consulta
4. **Automatización**: Flujos específicos por categoría (opcional)

---

**Fecha de implementación**: 22 de junio de 2025  
**Estado**: ✅ Completado y documentado  
**Validación**: ✅ Compilación exitosa sin errores
