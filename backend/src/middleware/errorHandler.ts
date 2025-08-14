import { Request, Response, NextFunction } from "express";
import { ValidationError, DatabaseError, UniqueConstraintError } from "sequelize";
import AppError from "../errors/AppError";
import { logger } from "../utils/logger";

interface CustomError extends Error {
  statusCode?: number;
  code?: string;
  parent?: any;
  fields?: any;
  value?: any;
  validatorKey?: string;
  validatorName?: string;
  validatorArgs?: any[];
}

// Estendendo os tipos do Sequelize para incluir as propriedades necessárias
interface ExtendedValidationError extends ValidationError {
  model?: {
    name?: string;
  };
}

interface ExtendedUniqueConstraintError extends UniqueConstraintError {
  model?: {
    name?: string;
  };
}

// Interface para acessar propriedades específicas do parent do DatabaseError
interface DatabaseErrorParent extends Error {
  code?: string;
  detail?: string;
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
): Response => {
  // Log do erro com contexto
  logger.error({
    message: "Error occurred",
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get("User-Agent"),
    timestamp: new Date().toISOString()
  });

  // Tratamento de erros do Sequelize
  if (err instanceof ValidationError) {
    const validationError = err as ExtendedValidationError;
    const validationErrors = err.errors.map(error => ({
      field: error.path,
      message: error.message,
      value: error.value
    }));

    logger.warn({
      message: "Validation error",
      errors: validationErrors,
      model: validationError.model?.name
    });

    return res.status(400).json({
      error: "Validation error",
      details: validationErrors
    });
  }

  if (err instanceof UniqueConstraintError) {
    const uniqueConstraintError = err as ExtendedUniqueConstraintError;
    const constraintErrors = err.errors.map(error => ({
      field: error.path,
      message: error.message,
      value: error.value
    }));

    logger.warn({
      message: "Unique constraint violation",
      errors: constraintErrors,
      model: uniqueConstraintError.model?.name
    });

    return res.status(409).json({
      error: "Duplicate entry",
      details: constraintErrors
    });
  }

  if (err instanceof DatabaseError) {
    const databaseErrorParent = err.parent as DatabaseErrorParent;
    logger.error({
      message: "Database error",
      error: err.message,
      code: databaseErrorParent?.code,
      detail: databaseErrorParent?.detail
    });

    return res.status(500).json({
      error: "Database error",
      message: "An error occurred while accessing the database"
    });
  }

  // Tratamento de AppError customizado
  if (err instanceof AppError) {
    if (err.statusCode === 403) {
      logger.warn({
        message: "Authorization error",
        error: err.message,
        statusCode: err.statusCode
      });
    } else {
      logger.error({
        message: "Application error",
        error: err.message,
        statusCode: err.statusCode
      });
    }
    
    return res.status(err.statusCode).json({ 
      error: err.message 
    });
  }

  // Erro genérico
  logger.error({
    message: "Unhandled error",
    error: err.message,
    stack: err.stack
  });

  return res.status(500).json({
    error: "Internal server error",
    message: process.env.NODE_ENV === "production" 
      ? "An unexpected error occurred" 
      : err.message
  });
}; 