import { plainToClass } from 'class-transformer';
import { validate, ValidationError, getMetadataStorage } from 'class-validator';
import { Request, Response, NextFunction } from 'express';

import { log } from '../config';

import { createError } from './error.middleware';
import { ErrorCode } from '../types/error-codes';

// Helper function to get a list of required fields from a DTO
function getRequiredFields(instance: any): string[] {
  const requiredFields: string[] = [];
  for (const key in instance) {
    const metadata = getMetadataStorage().getTargetValidationMetadatas(
      instance.constructor,
      instance.constructor.name,
      false,
      false
    );
    
    metadata.forEach(meta => {
      if (
        meta.propertyName === key && 
        (meta.constraints?.includes('isNotEmpty') || meta.type === 'isNotEmpty')
      ) {
        requiredFields.push(key);
      }
    });
  }
  return requiredFields;
}

// Helper function to format validation errors
function formatValidationErrors(errors: ValidationError[]): any[] {
  return errors.map((error: ValidationError) => {
    const constraints = error.constraints;
    return {
      property: error.property,
      value: error.value,
      messages: constraints ? Object.values(constraints) : ['Validation failed']
    };
  });
}

// Helper function to create a friendly message about missing fields
function getMissingFieldsMessage(errors: ValidationError[]): string {
  const missingFields = errors
    .filter(error => {
      const constraints = error.constraints || {};
      return Object.values(constraints).some(msg => 
        msg.includes('required') || msg.includes('empty'));
    })
    .map(error => error.property);

  if (missingFields.length > 0) {
    return `Missing required fields: ${missingFields.join(', ')}`;
  }
  return 'Validation failed for the provided data';
}

// Validation middleware for DTOs
export function validateDto<T extends object>(dtoClass: new () => T) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Get a list of all required fields for this DTO
      const requiredFields = getRequiredFields(new dtoClass());
        // Check if body exists and is not empty
      if (!req.body || Object.keys(req.body).length === 0) {
        // Return a 400 Bad Request with clear information about required fields
        res.status(400).json({
          success: false,
          error: {
            message: 'Request body is required but was not provided',
            code: 'MISSING_REQUEST_BODY',
            statusCode: 400,
            timestamp: new Date().toISOString(),
            details: {
              description: 'You must provide a JSON request body with the following required fields',
              requiredFields: requiredFields,
              example: requiredFields.length > 0 ? `{ ${requiredFields.map(f => `"${f}": "value"`).join(', ')} }` : 'Request specific documentation for field requirements'
            }
          }
        });
        return;
      }

      // Transform plain object to class instance with enableImplicitConversion to handle type conversion
      const dto = plainToClass(dtoClass, req.body, { enableImplicitConversion: true });
      
      // Validate the DTO
      const errors = await validate(dto, { 
        forbidUnknownValues: true,
        whitelist: true,
        forbidNonWhitelisted: true
      });
        if (errors.length > 0) {
        // Format validation errors
        const formattedErrors = formatValidationErrors(errors);
        const missingFieldsMessage = getMissingFieldsMessage(errors);
        
        // Identify missing vs invalid fields
        const missingFields = errors
          .filter(error => {
            const constraints = error.constraints || {};
            return Object.values(constraints).some(msg => 
              msg.includes('should not be empty') || msg.includes('required'));
          })
          .map(error => error.property);

        const invalidFields = errors
          .filter(error => {
            const constraints = error.constraints || {};
            return !Object.values(constraints).some(msg => 
              msg.includes('should not be empty') || msg.includes('required'));
          })
          .map(error => ({
            field: error.property,
            value: error.value,
            reasons: Object.values(error.constraints || {})
          }));

        // Send a 400 Bad Request with detailed validation errors
        res.status(400).json({
          success: false,
          error: {
            message: missingFieldsMessage,
            code: 'VALIDATION_ERROR',
            statusCode: 400,
            timestamp: new Date().toISOString(),
            details: { 
              validationErrors: formattedErrors,
              ...(missingFields.length > 0 && { missingFields }),
              ...(invalidFields.length > 0 && { invalidFields }),
              requiredFields: requiredFields
            }
          }
        });
        return;
      }
      
      // Attach validated DTO to request
      req.body = dto;
      next();
    } catch (error) {
      next(error);
    }
  };
}

// Validation middleware for query parameters
export function validateQuery<T extends object>(dtoClass: new () => T) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Transform plain object to class instance with enableImplicitConversion
      const dto = plainToClass(dtoClass, req.query, { enableImplicitConversion: true });
      
      // Validate the DTO
      const errors = await validate(dto, {
        forbidUnknownValues: false, // Allow unknown values in query params
        whitelist: true
      });        if (errors.length > 0) {
        // Format validation errors
        const formattedErrors = formatValidationErrors(errors);
        const missingFieldsMessage = getMissingFieldsMessage(errors);
        
        throw createError.badRequest(
          `Query parameter validation failed: ${missingFieldsMessage}`,
          ErrorCode.QUERY_VALIDATION_ERROR, 
          { 
            validationErrors: formattedErrors,
            providedParams: Object.keys(req.query),
            timestamp: new Date().toISOString()
          }
        );
      }
      
      // En lugar de reemplazar req.query, adjuntamos los valores validados al objeto req
      // Esto es más seguro que tratar de reemplazar req.query que es de solo lectura
      (req as any).validatedQuery = dto;
      next();
    } catch (error) {
      next(error);
    }
  };
}

// Validation middleware for path parameters
export function validateParams<T extends object>(dtoClass: new () => T) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Debug parameter values
  log.info('validation params original', { params: req.params });
      
      // Transform plain object to class instance with enableImplicitConversion to handle type conversion (e.g., string to number)
      const dto = plainToClass(dtoClass, req.params, { enableImplicitConversion: true });
      
  log.info('validation params transformed', { params: dto });
      
      // Validate the DTO
      const errors = await validate(dto, {
        forbidUnknownValues: false, // Allow additional params
        whitelist: true,
      });
        if (errors.length > 0) {
        // Format validation errors
        const formattedErrors = formatValidationErrors(errors);
        const errorMessage = 'Invalid URL parameter(s): ' + 
          formattedErrors.map(e => `${e.property} (${e.messages.join(', ')})`).join('; ');
        
        throw createError.badRequest(
          errorMessage,
          ErrorCode.PARAM_VALIDATION_ERROR, 
          { 
            validationErrors: formattedErrors,
            providedParams: Object.keys(req.params),
            timestamp: new Date().toISOString()
          }
        );
      }
      
      // Attach validated params to request
      req.params = {...req.params, ...dto as any};
      next();
    } catch (error) {
      next(error);
    }
  };
}