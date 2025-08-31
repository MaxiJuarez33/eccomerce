import { 
  IsString, 
  IsEmail, 
  IsOptional, 
  IsNotEmpty, 
  IsBoolean,
  IsNumberString,
  Length,
  IsIn 
} from 'class-validator';

// Tipos de consulta disponibles
export const INQUIRY_TYPES = [
  'general',           // Consulta general
  'cotizacion',        // Solicitar cotizacion  
  'informacion',       // Informacion de productos
  'soporte',           // Soporte técnico
  'instalacion',       // Consulta sobre instalacion
  'distribuidor'       // Ser distribuidor
] as const;

export type InquiryType = typeof INQUIRY_TYPES[number];

export class ContactMessageParamsDto {
  @IsNumberString({}, { message: 'ID must be a valid number' })
  id: string;
}

export class CreateContactMessageDto {
  @IsString({ message: 'First name must be a string' })
  @IsNotEmpty({ message: 'First name is required' })
  @Length(1, 100, { message: 'First name must be between 1 and 100 characters' })
  first_name: string;

  @IsString({ message: 'Last name must be a string' })
  @IsNotEmpty({ message: 'Last name is required' })
  @Length(1, 100, { message: 'Last name must be between 1 and 100 characters' })
  last_name: string;

  @IsEmail({}, { message: 'Email must be a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @IsOptional()
  @IsString({ message: 'Phone must be a string' })
  @Length(1, 20, { message: 'Phone must be between 1 and 20 characters' })
  phone?: string;

  @IsOptional()
  @IsString({ message: 'Company must be a string' })
  @Length(1, 150, { message: 'Company must be between 1 and 150 characters' })
  company?: string;

  @IsString({ message: 'Inquiry type must be a string' })
  @IsNotEmpty({ message: 'Inquiry type is required' })
  @IsIn(INQUIRY_TYPES, { 
    message: `Inquiry type must be one of: ${INQUIRY_TYPES.join(', ')}` 
  })
  inquiry_type: InquiryType;

  @IsString({ message: 'Message must be a string' })
  @IsNotEmpty({ message: 'Message is required' })
  @Length(10, 2000, { message: 'Message must be between 10 and 2000 characters' })
  message: string;
}

export class UpdateContactMessageDto {
  @IsOptional()
  @IsBoolean({ message: 'is_read must be a boolean' })
  is_read?: boolean;

  @IsOptional()
  @IsString({ message: 'admin_notes must be a string' })
  @Length(0, 1000, { message: 'admin_notes must be between 0 and 1000 characters' })
  admin_notes?: string;
}

export class GetContactMessagesQueryDto {
  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  @IsIn(['true', 'false', 'all'], { 
    message: 'is_read must be "true", "false", or "all"' 
  })
  is_read?: string;

  @IsOptional()
  @IsString()
  @IsIn([...INQUIRY_TYPES, 'all'], { 
    message: `inquiry_type must be one of: ${INQUIRY_TYPES.join(', ')}, all` 
  })
  inquiry_type?: string;
}

export class ReplyContactMessageDto {
  @IsString({ message: 'Reply message must be a string' })
  @IsNotEmpty({ message: 'Reply message is required' })
  @Length(10, 3000, { message: 'Reply message must be between 10 and 3000 characters' })
  reply_message: string;

  @IsOptional()
  @IsString({ message: 'Subject must be a string' })
  @Length(5, 200, { message: 'Subject must be between 5 and 200 characters' })
  subject?: string;

  @IsOptional()
  @IsBoolean({ message: 'mark_as_resolved must be a boolean' })
  mark_as_resolved?: boolean;
}
