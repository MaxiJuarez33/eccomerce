import { IEmailService, EmailServiceConfig, EmailConfigurationError } from './interfaces';
import { ResendEmailService } from './resend.service';

/**
 * Factory para crear instancias de servicios de email
 * Permite cambiar fácilmente entre diferentes proveedores
 */
export class EmailServiceFactory {
  /**
   * Crea una instancia del servicio de email configurado
   */
  static create(config: EmailServiceConfig): IEmailService {
    switch (config.provider) {
      case 'resend':
        return new ResendEmailService(config);
      
      case 'sendgrid':
        // TODO: Implementar SendGridEmailService
        throw new EmailConfigurationError('SendGrid provider not implemented yet', 'sendgrid');
      
      case 'ses':
        // TODO: Implementar AWSEmailService  
        throw new EmailConfigurationError('AWS SES provider not implemented yet', 'ses');
      
      case 'nodemailer':
        // TODO: Implementar NodemailerEmailService
        throw new EmailConfigurationError('Nodemailer provider not implemented yet', 'nodemailer');
      
      default:
        throw new EmailConfigurationError(
          `Unknown email provider: ${config.provider}`,
          config.provider
        );
    }
  }

  /**
   * Crea una instancia del servicio desde variables de entorno
   */
  static createFromEnv(): IEmailService {    const config: EmailServiceConfig = {
      provider: (process.env.EMAIL_PROVIDER as any) || 'resend',
      apiKey: process.env.EMAIL_API_KEY || process.env.RESEND_API_KEY,
      fromEmail: process.env.EMAIL_FROM || 'onboarding@resend.dev',
      fromName: process.env.EMAIL_FROM_NAME || 'Cezeta Solar',
      replyTo: process.env.EMAIL_REPLY_TO,
      environment: (process.env.NODE_ENV as any) || 'development',
      enableLogging: process.env.EMAIL_ENABLE_LOGGING === 'true' || process.env.NODE_ENV === 'development'
    };

    return this.create(config);
  }

  /**
   * Valida la configuración sin crear la instancia
   */
  static async validateConfig(config: EmailServiceConfig): Promise<boolean> {
    try {
      const service = this.create(config);
      return await service.validateConfig();
    } catch (error) {
      return false;
    }
  }

  /**
   * Obtiene los proveedores disponibles
   */
  static getAvailableProviders(): string[] {
    return ['resend', 'sendgrid', 'ses', 'nodemailer'];
  }

  /**
   * Obtiene los proveedores implementados
   */
  static getImplementedProviders(): string[] {
    return ['resend'];
  }
}
