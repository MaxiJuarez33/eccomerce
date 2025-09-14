import { Request, Response } from 'express';

import { log } from '../config/logger';
import { supabase } from '../config/supabase';
import { 
  CreateContactMessageDto, 
  UpdateContactMessageDto,
  GetContactMessagesQueryDto,
  INQUIRY_TYPES 
} from '../dto/contact.dto';
import { AuthenticatedRequest } from '../middleware';
import { createError } from '../middleware/error.middleware';
import { getOrderEmailService, ContactEmailData, ContactReplyEmailData } from '../services/email';
import { ApiResponse } from '../types';
import { ErrorCode } from '../types/error-codes';

// Crear mensaje de contacto (público - sin autenticación)
export const createContactMessage = async (req: Request, res: Response): Promise<void> => {
  log.info('Creating contact message', { module: 'contact', bodyKeys: Object.keys(req.body || {}) });
  
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      company,
      inquiry_type,
      message
    }: CreateContactMessageDto = req.body;

    // Insertar mensaje en la base de datos
    const { data: contactMessage, error } = await supabase
      .from('contact_messages')
      .insert({
        first_name,
        last_name,
        email,
        phone: phone || null,
        company: company || null,
        inquiry_type,
        message,
        is_read: false
      })
      .select()
      .single();
    if (error) {
      log.error('Error creating contact message', { module: 'contact', error });
      throw createError.internal('Error creating contact message');
    }
    log.success('Contact message created successfully', { module: 'contact', id: contactMessage.id });
    const contactEmailData: ContactEmailData = {
      messageId: contactMessage.id.toString(),
      firstName: first_name,
      lastName: last_name,
      email,
      phone: phone || undefined,
      company: company || undefined,
      inquiryType: inquiry_type,
      message,
      submittedAt: new Date(contactMessage.created_at).toLocaleDateString('es-AR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Argentina/Buenos_Aires'
      })
    };

    // Envío de emails (no bloquear la respuesta al usuario)
    const emailService = getOrderEmailService();
    
    // Enviar notificación al equipo de ventas (crítico)
    emailService.sendContactNotificationEmail(contactEmailData)
      .then(result => {
        if (result.success) {
          log.email('Contact notification email sent to sales team', { module: 'contact', id: contactMessage.id });
        } else {
          log.error('Failed to send contact notification email', { module: 'contact', id: contactMessage.id, error: result.error });
        }
      })
      .catch(error => {
        log.error('Error sending contact notification email', { module: 'contact', id: contactMessage.id, error });
      });

    // Enviar confirmación al cliente (opcional, no crítico)
    emailService.sendContactConfirmationEmail(email, contactEmailData)
      .then(result => {
        if (result.success) {
          log.email('Contact confirmation email sent to customer', { module: 'contact', id: contactMessage.id });
        } else {
          log.error('Failed to send contact confirmation email', { module: 'contact', id: contactMessage.id, error: result.error });
        }
      })
      .catch(error => {
        log.error('Error sending contact confirmation email', { module: 'contact', id: contactMessage.id, error });
      });

    const response: ApiResponse = {
      success: true,
      data: {
        id: contactMessage.id,
        message: 'Su mensaje ha sido enviado correctamente. Nos pondremos en contacto con usted pronto.',
        emailNotifications: {
          salesTeamNotified: true,
          customerConfirmationSent: true
        }
      },
      message: 'Contact message sent successfully'
    };

    res.status(201).json(response);
  } catch (error) {
    log.error('Error in createContactMessage', error as any);
    throw error;
  }
};

// Obtener mensajes de contacto (solo admins)
export const getContactMessages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }
  // Verificar que sea admin
  if (!req.user.isAdmin) {
    throw createError.forbidden('Access denied. Admin role required.', ErrorCode.ADMIN_REQUIRED);
  }

  log.info('Getting contact messages', { module: 'contact', query: req.query });
  
  try {
    const { 
      page = '1', 
      limit = '20', 
      is_read = 'all',
      inquiry_type = 'all'
    }: GetContactMessagesQueryDto = req.query as any;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 20;
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('contact_messages')
      .select('*');

    // Filtrar por estado de lectura
    if (is_read !== 'all') {
      query = query.eq('is_read', is_read === 'true');
    }

    // Filtrar por tipo de consulta
    if (inquiry_type !== 'all') {
      query = query.eq('inquiry_type', inquiry_type);
    }

    // Aplicar paginación y ordenamiento
    const { data: messages, error } = await query
      .range(offset, offset + limitNum - 1)
      .order('created_at', { ascending: false });

    if (error) {
      log.error('Error fetching contact messages', { module: 'contact', error });
      throw createError.internal('Error fetching contact messages');
    }

    // Obtener count total
    let countQuery = supabase
      .from('contact_messages')
      .select('*', { count: 'exact', head: true });
    
    if (is_read !== 'all') {
      countQuery = countQuery.eq('is_read', is_read === 'true');
    }
    
    if (inquiry_type !== 'all') {
      countQuery = countQuery.eq('inquiry_type', inquiry_type);
    }

    const { count: totalCount, error: countError } = await countQuery;

    if (countError) {
      log.warn('Could not get total count', { module: 'contact', error: countError });
    }
    const response: ApiResponse = {
      success: true,
      data: messages || [],
      meta: {
        total: totalCount || 0,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil((totalCount || 0) / limitNum)
      }
    };

    res.status(200).json(response);
  } catch (error) {
    log.error('Error in getContactMessages', error as any);
    throw error;
  }
};

// Obtener mensaje específico (solo admins)
export const getContactMessageById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Access denied. Admin role required.', ErrorCode.ADMIN_REQUIRED);
  }

  const { id } = req.params;
  
  try {
    log.info('Getting contact message by id', { module: 'contact', id });

    const { data: message, error } = await supabase
      .from('contact_messages')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !message) {
      throw createError.notFound('Contact message not found');
    }

    const response: ApiResponse = {
      success: true,
      data: message
    };

    res.status(200).json(response);
  } catch (error) {
    log.error('Error in getContactMessageById', { module: 'contact', id, error });
    throw error;
  }
};

// Marcar mensaje como leído/no leído (solo admins)
export const updateContactMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Access denied. Admin role required.', ErrorCode.ADMIN_REQUIRED);
  }

  const { id } = req.params;
  const { is_read, admin_notes }: UpdateContactMessageDto = req.body;
  
  try {
    log.info('Updating contact message', { module: 'contact', id });

    // Preparar objeto de actualización solo con campos definidos
    const updateData: any = {
      updated_at: new Date().toISOString()
    };

    if (is_read !== undefined) {
      updateData.is_read = is_read;
    }

    if (admin_notes !== undefined) {
      updateData.admin_notes = admin_notes;
    }

    const { data: message, error } = await supabase
      .from('contact_messages')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !message) {
      throw createError.notFound('Contact message not found');
    }

    const response: ApiResponse = {
      success: true,
      data: message,
      message: `Message updated successfully`
    };

    res.status(200).json(response);
  } catch (error) {
    log.error('Error in updateContactMessage', { module: 'contact', id, error });
    throw error;
  }
};

// Obtener tipos de consulta disponibles (público)
export const getInquiryTypes = async (req: Request, res: Response): Promise<void> => {
  const response: ApiResponse = {
    success: true,
    data: INQUIRY_TYPES.map(type => ({
      value: type,
      label: type.charAt(0).toUpperCase() + type.slice(1)
    }))
  };

  res.status(200).json(response);
};

// Responder a una consulta de contacto (solo admins)
export const replyToContactMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw createError.unauthorized('User not authenticated', ErrorCode.AUTH_REQUIRED);
  }

  if (!req.user.isAdmin) {
    throw createError.forbidden('Access denied. Admin role required.', ErrorCode.ADMIN_REQUIRED);
  }

  const { id } = req.params;
  const { reply_message, subject, mark_as_resolved } = req.body;

  try {
    log.info('Admin replying to contact message', { module: 'contact', id, admin: req.user.email });

    // Obtener el mensaje original
    const { data: originalMessage, error: fetchError } = await supabase
      .from('contact_messages')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !originalMessage) {
      throw createError.notFound('Contact message not found');
    }

    // Actualizar el mensaje con la respuesta
    const updateData: any = {
      admin_reply: reply_message,
      admin_reply_sent_at: new Date().toISOString(),
      replied_by_admin_id: req.user.id,
      updated_at: new Date().toISOString()
    };

    if (mark_as_resolved !== undefined) {
      updateData.is_resolved = mark_as_resolved;
      updateData.is_read = true; // Auto-marcar como leído cuando se resuelve
    }

    const { data: updatedMessage, error: updateError } = await supabase
      .from('contact_messages')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      log.error('Error updating contact message with reply', { module: 'contact', id, error: updateError });
      throw createError.internal('Error saving admin reply');
    }
    // Obtener datos completos del admin
    const { data: adminUser, error: adminError } = await supabase
      .from('users')
      .select('id, email, first_name, last_name')
      .eq('id', req.user.id)
      .single();

    if (adminError || !adminUser) {
      log.warn('Could not get admin user data', { module: 'contact', adminId: req.user.id, error: adminError });
    }

    // Preparar datos para el email de respuesta
    const contactReplyData: ContactReplyEmailData = {
      messageId: id,
      firstName: originalMessage.first_name,
      lastName: originalMessage.last_name,
      email: originalMessage.email,
      originalMessage: originalMessage.message,
      adminReply: reply_message,
      adminName: adminUser ? `${adminUser.first_name} ${adminUser.last_name}` : req.user.email,
      adminEmail: req.user.email,
      inquiryType: originalMessage.inquiry_type,      submittedAt: new Date(originalMessage.created_at).toLocaleDateString('es-AR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Argentina/Buenos_Aires'
      }),
      repliedAt: new Date(updatedMessage.admin_reply_sent_at).toLocaleDateString('es-AR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Argentina/Buenos_Aires'
      }),
      companyName: 'Cezeta Solar',
      supportEmail: 'ventas@cezetasolar.com',
      companyLogo: process.env.COMPANY_LOGO_URL || '/images/logo.png'
    };

    // Agregar subject personalizado si se proporcionó
    if (subject) {
      (contactReplyData as any).subject = subject;
    }

    // Enviar email de respuesta (no bloquear la respuesta al admin)
    const emailService = getOrderEmailService();
    emailService.sendContactReplyEmail(contactReplyData)
      .then(result => {
        if (result.success) {
          log.email('Admin reply email sent', { module: 'contact', to: originalMessage.email, id });
        } else {
          log.error('Failed to send admin reply email', { module: 'contact', id, error: result.error });
        }
      })
      .catch(error => {
        log.error('Error sending admin reply email', { module: 'contact', id, error });
      });

    log.success('Admin reply saved and email triggered', { module: 'contact', id });

    const response: ApiResponse = {
      success: true,
      data: {
        id: updatedMessage.id,
        admin_reply: updatedMessage.admin_reply,
        admin_reply_sent_at: updatedMessage.admin_reply_sent_at,
        is_resolved: updatedMessage.is_resolved,
        emailSent: true
      },
      message: 'Reply sent successfully'
    };

    res.status(200).json(response);
  } catch (error) {
    log.error('Error in replyToContactMessage', { module: 'contact', id, error });
    throw error;
  }
}
