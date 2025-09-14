import Transport from 'winston-transport';

import { EmailServiceConfig } from '../services/email/interfaces';
import { ResendEmailService } from '../services/email/resend.service';

interface EmailTransportOptions extends Transport.TransportStreamOptions {
  emailConfig: EmailServiceConfig;
  to: string;
  from?: string;
  subject?: string;
  levels?: string[];
  throttleMs?: number;
}

interface LogInfo {
  level: string;
  message: string;
  timestamp?: string;
  requestId?: string;
  userId?: string;
  operation?: string;
  error?: any;
  [key: string]: any;
}

/**
 * Custom Winston Transport for sending critical logs via email using Resend
 * Only sends emails for specified levels (default: error, fatal)
 * Includes throttling to prevent email spam
 */
export class EmailTransport extends Transport {
  private emailService: ResendEmailService;
  private config: EmailTransportOptions;
  private lastEmailSent: Map<string, number> = new Map();

  constructor(options: EmailTransportOptions) {
    super(options);
    
    this.config = {
      levels: ['error', 'fatal'],
      throttleMs: 5 * 60 * 1000, // 5 minutes by default
      subject: '🚨 Critical Error Alert - Cezeta Backend',
      ...options
    };

    this.emailService = new ResendEmailService(options.emailConfig);
  }

  log(info: LogInfo, callback: () => void): void {
    setImmediate(() => {
      this.emit('logged', info);
    });

    // Check if this level should trigger an email
    if (!this.config.levels?.includes(info.level)) {
      callback();
      return;
    }

    // Throttling: check if we sent an email recently for this type of error
    const throttleKey = this.getThrottleKey(info);
    const now = Date.now();
    const lastSent = this.lastEmailSent.get(throttleKey);
    
    if (lastSent && (now - lastSent) < (this.config.throttleMs || 0)) {
      callback();
      return;
    }

    // Send email asynchronously
    this.sendEmailAlert(info)
      .then(() => {
        this.lastEmailSent.set(throttleKey, now);
      })
      .catch(error => {
        // Emit error but don't fail the logging
        this.emit('error', new Error(`Failed to send email alert: ${error.message}`));
      });

    callback();
  }

  private getThrottleKey(info: LogInfo): string {
    // Create a key based on level and error type/message to group similar errors
    const errorType = info.error?.name || info.error?.constructor?.name || 'unknown';
    const messageHash = this.simpleHash(info.message);
    return `${info.level}-${errorType}-${messageHash}`;
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
  }

  private async sendEmailAlert(info: LogInfo): Promise<void> {
    try {
      const emailHtml = this.formatLogAsHtml(info);
      const emailText = this.formatLogAsText(info);

      await this.emailService.sendEmail({
        to: this.config.to,
        from: this.config.from,
        subject: `${this.config.subject} - ${info.level.toUpperCase()}`,
        html: emailHtml,
        text: emailText
      });

    } catch (error) {
      throw new Error(`Email transport failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private formatLogAsHtml(info: LogInfo): string {
    const timestamp = info.timestamp || new Date().toISOString();
    const level = info.level.toUpperCase();
    const levelColor = this.getLevelColor(info.level);

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Critical Error Alert</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
        .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
        .header { background: ${levelColor}; color: white; padding: 20px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { padding: 30px; }
        .field { margin-bottom: 15px; }
        .field-label { font-weight: bold; color: #333; margin-bottom: 5px; }
        .field-value { background: #f8f9fa; padding: 10px; border-radius: 4px; border-left: 3px solid ${levelColor}; font-family: 'Courier New', monospace; }
        .error-details { background: #fff5f5; border: 1px solid #fed7d7; border-radius: 4px; padding: 15px; margin-top: 10px; }
        .stack-trace { background: #1a1a1a; color: #f0f0f0; padding: 15px; border-radius: 4px; font-family: 'Courier New', monospace; font-size: 12px; overflow-x: auto; white-space: pre-wrap; }
        .metadata { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-top: 20px; }
        .metadata-item { background: #f8f9fa; padding: 10px; border-radius: 4px; }
        .footer { background: #f8f9fa; padding: 15px; text-align: center; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🚨 ${level} Alert</h1>
          <p>Cezeta Backend - Critical Error Detected</p>
        </div>
        
        <div class="content">
          <div class="field">
            <div class="field-label">Timestamp:</div>
            <div class="field-value">${timestamp}</div>
          </div>
          
          <div class="field">
            <div class="field-label">Level:</div>
            <div class="field-value" style="color: ${levelColor}; font-weight: bold;">${level}</div>
          </div>
          
          <div class="field">
            <div class="field-label">Message:</div>
            <div class="field-value">${this.escapeHtml(info.message)}</div>
          </div>

          ${info.requestId ? `
          <div class="field">
            <div class="field-label">Request ID:</div>
            <div class="field-value">${info.requestId}</div>
          </div>
          ` : ''}

          ${info.userId ? `
          <div class="field">
            <div class="field-label">User ID:</div>
            <div class="field-value">${info.userId}</div>
          </div>
          ` : ''}

          ${info.operation ? `
          <div class="field">
            <div class="field-label">Operation:</div>
            <div class="field-value">${info.operation}</div>
          </div>
          ` : ''}

          ${info.error ? `
          <div class="error-details">
            <div class="field-label">Error Details:</div>
            <div class="field-value">
              <strong>Type:</strong> ${info.error.name || 'Unknown'}<br>
              <strong>Message:</strong> ${this.escapeHtml(info.error.message || 'No message')}<br>
              ${info.error.code ? `<strong>Code:</strong> ${info.error.code}<br>` : ''}
              ${info.error.status ? `<strong>Status:</strong> ${info.error.status}<br>` : ''}
            </div>
            ${info.error.stack ? `
            <div class="field-label" style="margin-top: 15px;">Stack Trace:</div>
            <div class="stack-trace">${this.escapeHtml(info.error.stack)}</div>
            ` : ''}
          </div>
          ` : ''}

          <div class="metadata">
            ${Object.entries(info)
              .filter(([key]) => !['level', 'message', 'timestamp', 'requestId', 'userId', 'operation', 'error'].includes(key))
              .map(([key, value]) => `
                <div class="metadata-item">
                  <div class="field-label">${key}:</div>
                  <div style="margin-top: 5px; font-family: 'Courier New', monospace; font-size: 12px;">
                    ${this.escapeHtml(typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value))}
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
        
        <div class="footer">
          <p>This is an automated alert from Cezeta Backend Winston Logger</p>
          <p>Server Time: ${new Date().toLocaleString()}</p>
        </div>
      </div>
    </body>
    </html>
    `;
  }

  private formatLogAsText(info: LogInfo): string {
    const timestamp = info.timestamp || new Date().toISOString();
    const level = info.level.toUpperCase();
    
    let text = `
🚨 CRITICAL ERROR ALERT - CEZETA BACKEND
=========================================

Timestamp: ${timestamp}
Level: ${level}
Message: ${info.message}
`;

    if (info.requestId) text += `Request ID: ${info.requestId}\n`;
    if (info.userId) text += `User ID: ${info.userId}\n`;
    if (info.operation) text += `Operation: ${info.operation}\n`;

    if (info.error) {
      text += `
Error Details:
  Type: ${info.error.name || 'Unknown'}
  Message: ${info.error.message || 'No message'}`;
      
      if (info.error.code) text += `\n  Code: ${info.error.code}`;
      if (info.error.status) text += `\n  Status: ${info.error.status}`;
      
      if (info.error.stack) {
        text += `\n\nStack Trace:\n${info.error.stack}`;
      }
    }

    // Add other metadata
    const otherFields = Object.entries(info)
      .filter(([key]) => !['level', 'message', 'timestamp', 'requestId', 'userId', 'operation', 'error'].includes(key));
    
    if (otherFields.length > 0) {
      text += '\n\nAdditional Data:\n';
      otherFields.forEach(([key, value]) => {
        text += `  ${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}\n`;
      });
    }

    text += `\n\nServer Time: ${new Date().toLocaleString()}`;
    text += '\n\nThis is an automated alert from Cezeta Backend Winston Logger.';

    return text;
  }

  private escapeHtml(text: string): string {
    const div = { innerHTML: '' } as any;
    div.textContent = text;
    return div.innerHTML || text.replace(/[<>&"']/g, (char: string) => {
      const escapeMap: { [key: string]: string } = {
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;'
      };
      return escapeMap[char] || char;
    });
  }

  private getLevelColor(level: string): string {
    const colors: { [key: string]: string } = {
      fatal: '#8B0000',    // Dark red
      error: '#DC2626',    // Red
      warn: '#F59E0B',     // Amber
      info: '#3B82F6',     // Blue
      debug: '#6B7280'     // Gray
    };
    return colors[level] || '#6B7280';
  }
}
