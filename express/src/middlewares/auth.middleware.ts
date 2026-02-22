import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { CustomRequest, JwtPayload } from "../types";
import { AppError } from "../utils/errors/AppError";
import { prisma } from "../config/database";

export class AuthMiddleware {
  public authenticate = async (
    req: CustomRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const token = this.extractToken(req);

      if (!token) {
        throw new AppError("No token provided", 401);
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET as string,
      ) as JwtPayload;

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
      });

      if (!user) {
        throw new AppError("User not found", 401);
      }

      if (!user.isActive) {
        throw new AppError("User account is deactivated", 401);
      }

      req.user = user;
      next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        next(new AppError("Invalid token", 401));
      } else if (error instanceof jwt.TokenExpiredError) {
        next(new AppError("Token expired", 401));
      } else {
        next(error);
      }
    }
  };

  public authorize = (...roles: string[]) => {
    return (req: CustomRequest, res: Response, next: NextFunction) => {
      if (!req.user) {
        return next(new AppError("User not authenticated", 401));
      }

      if (!roles.includes(req.user.role)) {
        return next(
          new AppError(
            "You do not have permission to access this resource",
            403,
          ),
        );
      }

      next();
    };
  };

  private extractToken(req: Request): string | null {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      return authHeader.substring(7);
    }

    return null;
  }
}
