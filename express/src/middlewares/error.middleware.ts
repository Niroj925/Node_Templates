import { Request, Response, NextFunction } from "express";
// Prisma error classes are not exported directly. Use type-only import for error handling.
// Error classes are available via Prisma namespace
const { Prisma } = require("@prisma/client");
import { ZodError } from "zod";
import { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { AppError } from "../utils/errors/AppError";
// import { logger } from '../utils/logger.js';

export class ErrorHandlerMiddleware {
  private static instance: ErrorHandlerMiddleware;

  public static getInstance(): ErrorHandlerMiddleware {
    if (!ErrorHandlerMiddleware.instance) {
      ErrorHandlerMiddleware.instance = new ErrorHandlerMiddleware();
    }
    return ErrorHandlerMiddleware.instance;
  }

  public handleError = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    // Log the error
    this.logError(err, req);

    // Handle different error types
    if (err instanceof AppError) {
      this.sendErrorResponse(
        res,
        err.statusCode,
        err.message,
        err.errorCode,
        err.details,
      );
      return;
    }

    if (err instanceof ZodError) {
      const formattedErrors = this.formatZodError(err);
      this.sendErrorResponse(
        res,
        400,
        "Validation failed",
        "VALIDATION_ERROR",
        formattedErrors,
      );
      return;
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = this.handlePrismaError(err);
      this.sendErrorResponse(
        res,
        prismaError.statusCode,
        prismaError.message,
        "DATABASE_ERROR",
        prismaError.details,
      );
      return;
    }

    if (err instanceof Prisma.PrismaClientValidationError) {
      this.sendErrorResponse(
        res,
        400,
        "Database validation error",
        "DATABASE_VALIDATION_ERROR",
      );
      return;
    }

    if (err instanceof JsonWebTokenError) {
      this.sendErrorResponse(res, 401, "Invalid token", "INVALID_TOKEN");
      return;
    }

    if (err instanceof TokenExpiredError) {
      this.sendErrorResponse(res, 401, "Token expired", "TOKEN_EXPIRED");
      return;
    }

    if (err.name === "MulterError") {
      this.handleMulterError(err, res);
      return;
    }

    // Handle unknown errors
    this.handleUnknownError(err, res);
  };

  private logError(err: Error, req: Request): void {
    const errorLog = {
      message: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
      ip: req.ip,
      userId: (req as any).user?.id || "anonymous",
      timestamp: new Date().toISOString(),
    };

    if (err instanceof AppError && err.isOperational) {
      //   logger.warn('Operational error:', errorLog);
      console.warn("Operational error:", errorLog);
    } else {
      //   logger.error('Unexpected error:', errorLog);
      console.error("Unexpected error:", errorLog);
    }
  }

  //   private formatZodError(error: ZodError): any[] {
  //     return error.errors.map((e: any) => ({
  //       path: e.path.join("."),
  //       message: e.message,
  //       code: e.code,
  //     }));
  //   }

  private formatZodError(error: ZodError): any[] {
    return error.issues.map((e) => ({
      path: e.path.join("."),
      message: e.message,
      code: e.code,
    }));
  }

  private handlePrismaError(error: typeof Prisma.PrismaClientKnownRequestError): {
    statusCode: number;
    message: string;
    details?: any;
  } {
    switch (error.code) {
      case "P2002":
        return {
          statusCode: 409,
          message: `Duplicate field value: ${error.meta?.target}`,
          details: { field: error.meta?.target },
        };
      case "P2014":
        return {
          statusCode: 400,
          message: `Invalid ID: ${error.meta?.target}`,
          details: { field: error.meta?.target },
        };
      case "P2003":
        return {
          statusCode: 400,
          message: "Foreign key constraint failed",
          details: error.meta,
        };
      case "P2025":
        return {
          statusCode: 404,
          message: "Record not found",
          details: error.meta,
        };
      default:
        return {
          statusCode: 500,
          message: "Database error occurred",
          details: { code: error.code },
        };
    }
  }

  private handleMulterError(err: any, res: Response): void {
    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        this.sendErrorResponse(res, 400, "File too large", "FILE_TOO_LARGE");
        break;
      case "LIMIT_FILE_COUNT":
        this.sendErrorResponse(res, 400, "Too many files", "TOO_MANY_FILES");
        break;
      case "LIMIT_UNEXPECTED_FILE":
        this.sendErrorResponse(
          res,
          400,
          "Unexpected file field",
          "UNEXPECTED_FILE",
        );
        break;
      default:
        this.sendErrorResponse(res, 400, err.message, "UPLOAD_ERROR");
    }
  }

  private handleUnknownError(err: Error, res: Response): void {
    // In production, don't leak error details
    if (process.env.NODE_ENV === "production") {
      this.sendErrorResponse(
        res,
        500,
        "Something went wrong",
        "INTERNAL_SERVER_ERROR",
      );
    } else {
      this.sendErrorResponse(res, 500, err.message, "INTERNAL_SERVER_ERROR", {
        stack: err.stack,
      });
    }
  }

  private sendErrorResponse(
    res: Response,
    statusCode: number,
    message: string,
    errorCode?: string,
    details?: any,
  ): void {
    const response: any = {
      status: "error",
      message,
      timestamp: new Date().toISOString(),
      path: res.req?.originalUrl,
    };

    if (errorCode) {
      response.errorCode = errorCode;
    }

    if (details && process.env.NODE_ENV !== "production") {
      response.details = details;
    }

    res.status(statusCode).json(response);
  }
}
