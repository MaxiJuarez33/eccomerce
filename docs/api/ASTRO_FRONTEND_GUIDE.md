# Guía de Astro + TypeScript para Consumir la API

Guía práctica para desarrolladores frontend que usan **Astro** con **TypeScript** para consumir la API del backend.

## Tabla de Contenidos

| Sección                               | Descripción                                 |
| ------------------------------------- | ------------------------------------------- |
| [Configuración](#configuración)       | Variables de entorno y configuración básica |
| [Tipos TypeScript](#tipos-typescript) | Interfaces y tipos para la API              |
| [Cliente API](#cliente-api)           | Cliente HTTP reutilizable                   |
| [Autenticación](#autenticación)       | Manejo de login/logout                      |
| [Fetching](#fetching-de-datos)        | Obtención de datos en páginas y componentes |
| [Ejemplos](#ejemplos-prácticos)       | Implementaciones comunes                    |
| [Utilidades](#utilidades)             | Helpers y validaciones                      |

---

## Configuración

### Variables de Entorno

```bash
# .env
PUBLIC_API_URL=https://api.cezetasolar.com/api
```

### Configuración Astro

```ts
// astro.config.mjs
import { defineConfig } from "astro/config";

export default defineConfig({
  vite: {
    define: {
      "import.meta.env.PUBLIC_API_URL": JSON.stringify(
        process.env.PUBLIC_API_URL || "https://api.cezetasolar.com/api"
      ),
    },
  },
});
```

---

## Tipos TypeScript

**`src/types/api.ts`**

```ts
// Respuestas y tipos principales
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: { page?: number; limit?: number; total?: number; pages?: number };
}

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_admin: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  nombre: string;
  descripcion: string;
  short_description: string;
  slug: string;
  stock: number;
  imagen_url: string | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export interface Cart {
  cart: { id: number; user_id: number };
  items: CartItem[];
  total: number;
  item_count: number;
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  product: { id: number; name: string; price: number; image_url?: string };
  subtotal: number;
}

export interface Order {
  id: number;
  user_id: number;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
}

// Enums
export enum OrderStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  PROCESSING = "processing",
  SHIPPED = "shipped",
  DELIVERED = "delivered",
  CANCELLED = "cancelled",
}

// DTOs
export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface AddToCartDto {
  product_id: number;
  quantity: number;
}
```

---

## Cliente API

**`src/lib/api.ts`**

```ts
import type { ApiResponse } from "../types/api";

const API_BASE_URL =
  import.meta.env.PUBLIC_API_URL || "https://api.cezetasolar.com/api";

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("auth_token");
  }

  private async request<T>(
    endpoint: string,
    config: any = {}
  ): Promise<ApiResponse<T>> {
    const { method = "GET", headers = {}, body, token } = config;
    const authToken = token || this.getToken();

    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...headers,
    };

    if (authToken) {
      requestHeaders.Authorization = `Bearer ${authToken}`;
    }

    const requestConfig: RequestInit = {
      method,
      headers: requestHeaders,
    };

    if (body && method !== "GET") {
      requestConfig.body = JSON.stringify(body);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, requestConfig);
    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        response.status,
        data.error || { message: "Request failed" }
      );
    }

    return data;
  }

  async get<T>(endpoint: string, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "GET", token });
  }

  async post<T>(
    endpoint: string,
    body?: any,
    token?: string
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "POST", body, token });
  }

  async put<T>(
    endpoint: string,
    body?: any,
    token?: string
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "PUT", body, token });
  }

  async delete<T>(endpoint: string, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE", token });
  }
}

export class ApiError extends Error {
  public status: number;
  public code?: string;

  constructor(status: number, error: { message: string; code?: string }) {
    super(error.message);
    this.name = "ApiError";
    this.status = status;
    this.code = error.code;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
```

---

## Autenticación

**`src/lib/auth.ts`**

```ts
import { apiClient } from "./api";
import type { User, LoginDto, RegisterDto } from "../types/api";

export class AuthService {
  private static readonly TOKEN_KEY = "auth_token";
  private static readonly USER_KEY = "auth_user";

  static getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(this.TOKEN_KEY);
  }

  static getUser(): User | null {
    if (typeof window === "undefined") return null;
    const userStr = localStorage.getItem(this.USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  static isAuthenticated(): boolean {
    return !!this.getToken();
  }

  static setAuth(token: string, user: User): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  static async login(
    credentials: LoginDto
  ): Promise<{ user: User; token: string }> {
    const response = await apiClient.post<{ user: User; token: string }>(
      "/auth/login",
      credentials
    );
    if (response.success && response.data) {
      this.setAuth(response.data.token, response.data.user);
      return response.data;
    }
    throw new Error("Login failed");
  }

  static async register(
    userData: RegisterDto
  ): Promise<{ user: User; token: string }> {
    const response = await apiClient.post<{ user: User; token: string }>(
      "/auth/register",
      userData
    );
    if (response.success && response.data) {
      this.setAuth(response.data.token, response.data.user);
      return response.data;
    }
    throw new Error("Registration failed");
  }

  static logout(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    window.location.href = "/login";
  }
}
```

---

## Fetching de Datos

### En Páginas Astro

```astro
---
// src/pages/products.astro
import { apiClient } from '../lib/api';
import type { Product } from '../types/api';
import BaseLayout from '../layouts/BaseLayout.astro';

const url = new URL(Astro.request.url);
const page = parseInt(url.searchParams.get('page') || '1');
const search = url.searchParams.get('search') || '';

let products: Product[] = [];
let error: string | null = null;

try {
  const queryString = new URLSearchParams({ page: page.toString() });
  if (search) queryString.set('search', search);

  const response = await apiClient.get<Product[]>(`/products?${queryString}`);
  if (response.success && response.data) {
    products = response.data;
  }
} catch (err) {
  error = 'Error loading products';
  console.error(err);
}
---

<BaseLayout title="Productos">
  <main class="container mx-auto px-4 py-8">
    <h1 class="text-3xl font-bold mb-6">Productos</h1>

    {error ? (
      <div class="alert alert-error">{error}</div>
    ) : (
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        {products.map((product) => (
          <div class="card bg-base-100 shadow-xl">
            {product.imagen_url && (
              <figure>
                <img src={product.imagen_url} alt={product.nombre} class="w-full h-48 object-cover" />
              </figure>
            )}
            <div class="card-body">
              <h2 class="card-title">{product.nombre}</h2>
              <p>{product.short_description}</p>
              <div class="badge">Stock: {product.stock}</div>
              <div class="card-actions justify-end">
                <a href={`/producto/${product.id}`} class="btn btn-primary">Ver</a>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </main>
</BaseLayout>
```

### En Scripts del Cliente

```ts
// Cargar carrito en el cliente
import { apiClient } from "../lib/api";
import { AuthService } from "../lib/auth";

async function loadCart() {
  if (!AuthService.isAuthenticated()) return;

  try {
    const response = await apiClient.get("/cart");
    if (response.success && response.data) {
      renderCart(response.data);
    }
  } catch (error) {
    console.error("Error loading cart:", error);
  }
}
```

---

## Ejemplos Prácticos

### Componente Login

        ```astro

<form id="login-form" class="space-y-4">
  <div>
    <label for="email" class="label">Email</label>
    <input type="email" id="email" class="input input-bordered w-full" required />
  </div>
  <div>
    <label for="password" class="label">Contraseña</label>
    <input type="password" id="password" class="input input-bordered w-full" required />
  </div>
  <button type="submit" class="btn btn-primary w-full">Iniciar Sesión</button>
  <div id="login-error" class="alert alert-error hidden"></div>
</form>

<script>
  import { AuthService } from '../lib/auth';

  const form = document.getElementById('login-form') as HTMLFormElement;
  const errorDiv = document.getElementById('login-error')!;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    
    try {
      await AuthService.login({
        email: formData.get('email') as string,
        password: formData.get('password') as string,
      });
      window.location.href = '/dashboard';
    } catch (error) {
      errorDiv.textContent = error.message;
      errorDiv.classList.remove('hidden');
    }
  });
</script>

````

### Agregar al Carrito
**`src/lib/cart.ts`**
```ts
import { apiClient } from "./api";
import { AuthService } from "./auth";

export class CartService {
  static async addToCart(productId: number, quantity: number = 1): Promise<void> {
    if (!AuthService.isAuthenticated()) {
      throw new Error("Debes iniciar sesión");
    }

    await apiClient.post("/cart/items", {
      product_id: productId,
      quantity,
    });

    this.updateCartCount();
  }

  static async updateCartCount(): Promise<void> {
    if (!AuthService.isAuthenticated()) return;

    try {
      const response = await apiClient.get("/cart");
      if (response.success && response.data) {
        const count = response.data.item_count || 0;
        document.querySelectorAll("[data-cart-count]").forEach((element) => {
          element.textContent = count.toString();
          element.classList.toggle("hidden", count === 0);
        });
      }
    } catch (error) {
      console.error("Error updating cart count:", error);
    }
  }
}
````

---

## Utilidades

### Formateo

**`src/lib/utils.ts`**

```ts
export class FormatUtils {
  static formatPrice(price: number, currency: string = "ARS"): string {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: currency,
    }).format(price);
  }

  static formatDate(dateString: string): string {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("es-AR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  }

  static truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  }

  static formatOrderStatus(status: string): string {
    const statusMap: Record<string, string> = {
      pending: "Pendiente",
      confirmed: "Confirmado",
      processing: "En preparación",
      shipped: "Enviado",
      delivered: "Entregado",
      cancelled: "Cancelado",
    };
    return statusMap[status] || status;
  }
}
```

### Validaciones

**`src/lib/validators.ts`**

```ts
export class Validators {
  static email(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static password(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (password.length < 8) errors.push("Mínimo 8 caracteres");
    if (!/[A-Z]/.test(password)) errors.push("Una mayúscula");
    if (!/[a-z]/.test(password)) errors.push("Una minúscula");
    if (!/\d/.test(password)) errors.push("Un número");
    return { valid: errors.length === 0, errors };
  }

  static phone(phone: string): boolean {
    const phoneRegex = /^(\+54|0)?[1-9]\d{7,10}$/;
    return phoneRegex.test(phone.replace(/\s/g, ""));
  }
}
```

### Manejo de Errores

**`src/lib/error-handler.ts`**

```ts
import { ApiError } from "./api";

export class ErrorHandler {
  static handle(error: unknown, context: string = "Unknown"): void {
    let message = "Ha ocurrido un error inesperado";

    if (error instanceof ApiError) {
      switch (error.code) {
        case "AUTH_REQUIRED":
          message = "Sesión expirada. Inicia sesión nuevamente.";
          this.redirectToLogin();
          break;
        case "VALIDATION_ERROR":
          message = "Verifica los datos ingresados.";
          break;
        case "INSUFFICIENT_STOCK":
          message = "No hay suficiente stock disponible.";
          break;
        default:
          message = error.message;
      }
    }

    console.error(`[${context}] Error:`, error);
    alert(message); // Reemplazar con sistema de toasts
  }

  private static redirectToLogin(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      window.location.href = "/login";
    }
  }
}
```

---

## Mejores Prácticas

### Estados de Carga

```ts
// Mostrar loading state
function showLoading(containerId: string) {
  const container = document.getElementById(containerId)!;
  container.innerHTML =
    '<div class="loading loading-spinner loading-lg"></div>';
}

// Debounce para búsquedas
function debounce<T extends (...args: any[]) => any>(func: T, wait: number) {
  let timeout: NodeJS.Timeout;
  return function (...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}
```

### Cache Simple

```ts
interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

export class SimpleCache {
  private static cache = new Map<string, CacheItem<any>>();

  static set<T>(key: string, data: T, ttl: number = 300000): void {
    this.cache.set(key, { data, timestamp: Date.now(), expiry: ttl });
  }

  static get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item || Date.now() - item.timestamp > item.expiry) {
      this.cache.delete(key);
      return null;
    }
    return item.data;
  }
}
```

---

## Endpoints Principales

| Método | Endpoint          | Descripción          | Auth |
| ------ | ----------------- | -------------------- | ---- |
| POST   | `/auth/login`     | Iniciar sesión       | ❌   |
| POST   | `/auth/register`  | Registrarse          | ❌   |
| GET    | `/auth/me`        | Perfil de usuario    | ✅   |
| GET    | `/products`       | Listar productos     | ❌   |
| GET    | `/products/:id`   | Detalle de producto  | ❌   |
| GET    | `/categories`     | Listar categorías    | ❌   |
| GET    | `/cart`           | Ver carrito          | ✅   |
| POST   | `/cart/items`     | Agregar al carrito   | ✅   |
| PUT    | `/cart/items/:id` | Actualizar cantidad  | ✅   |
| DELETE | `/cart/items/:id` | Eliminar del carrito | ✅   |
| GET    | `/orders`         | Mis órdenes          | ✅   |
| POST   | `/orders`         | Crear orden          | ✅   |

---

Esta guía proporciona una base sólida para trabajar con Astro + TypeScript y consumir la API de manera eficiente y tipo-segura.

---

**URL de producción:** `https://api.cezetasolar.com/api`
