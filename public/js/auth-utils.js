/**
 * 🔐 Utilidades de Autenticación - Cezeta Solar
 * Maneja el auto-logout cuando la cuenta ya no existe
 */

class AuthManager {
    constructor() {
        this.token = null;
        this.checkInterval = null;
        this.API_BASE = window.location.hostname === 'localhost' 
            ? 'http://localhost:3000/api' 
            : '/api';
    }

    /**
     * Inicializar el gestor de autenticación
     */
    init() {
        this.token = localStorage.getItem('authToken') || localStorage.getItem('adminToken');
        
        if (this.token) {
            this.startTokenValidation();
        }
    }

    /**
     * Guardar token y comenzar validaciones
     */
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
        this.startTokenValidation();
    }

    /**
     * Limpiar sesión completamente
     */
    clearSession() {
        this.token = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('adminToken');
        this.stopTokenValidation();
        
        // Redirigir al login si estamos en una página protegida
        if (window.location.pathname.includes('admin') || 
            window.location.pathname.includes('dashboard')) {
            window.location.href = '/login.html';
        }
    }

    /**
     * Verificar si el token sigue siendo válido
     */
    async validateToken() {
        if (!this.token) return false;

        try {
            const response = await fetch(`${this.API_BASE}/auth/me`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.status === 401) {
                // Token inválido o usuario no existe
                console.log('🚨 Token inválido o usuario eliminado - Auto logout');
                this.handleAutoLogout('TOKEN_INVALID');
                return false;
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            return data.success;

        } catch (error) {
            console.error('❌ Error validando token:', error);
            
            // Si es un error de red, no hacer logout automático
            if (error.message.includes('Failed to fetch') || 
                error.message.includes('Network')) {
                console.log('⚠️ Error de red - No se hace logout automático');
                return true; // Asumir que el token sigue válido
            }
            
            return false;
        }
    }

    /**
     * Manejar logout automático
     */
    handleAutoLogout(reason = 'UNKNOWN') {
        console.log(`🔓 Auto-logout ejecutado. Razón: ${reason}`);
        
        // Mostrar notificación al usuario
        this.showLogoutNotification(reason);
        
        // Limpiar sesión después de un breve delay para mostrar el mensaje
        setTimeout(() => {
            this.clearSession();
        }, 2000);
    }

    /**
     * Mostrar notificación de logout
     */
    showLogoutNotification(reason) {
        const messages = {
            'TOKEN_INVALID': 'Tu sesión ha expirado o tu cuenta ya no existe. Serás redirigido al login.',
            'USER_NOT_FOUND': 'Tu cuenta ha sido eliminada. Serás redirigido al login.',
            'UNKNOWN': 'Tu sesión ya no es válida. Serás redirigido al login.'
        };

        const message = messages[reason] || messages['UNKNOWN'];
        
        // Crear notificación visual
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #f44336;
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            max-width: 400px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Remover después de 5 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
    }

    /**
     * Iniciar validación periódica del token
     */
    startTokenValidation() {
        // Validar inmediatamente
        this.validateToken();
        
        // Validar cada 5 minutos
        this.checkInterval = setInterval(() => {
            this.validateToken();
        }, 5 * 60 * 1000); // 5 minutos
    }

    /**
     * Detener validación periódica
     */
    stopTokenValidation() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    }

    /**
     * Hacer petición autenticada con manejo automático de errores
     */
    async authenticatedFetch(url, options = {}) {
        if (!this.token) {
            throw new Error('No hay token de autenticación');
        }

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`,
            ...options.headers
        };

        try {
            const response = await fetch(url, {
                ...options,
                headers
            });

            // Manejar errores de autenticación
            if (response.status === 401) {
                this.handleAutoLogout('TOKEN_INVALID');
                throw new Error('Token inválido - usuario deslogueado automáticamente');
            }

            return response;

        } catch (error) {
            // Re-lanzar el error para que el código que llama pueda manejarlo
            throw error;
        }
    }
}

// Crear instancia global
window.authManager = new AuthManager();

// Auto-inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    window.authManager.init();
});

// Exportar para uso en módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthManager;
}
