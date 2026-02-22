import { Request, Response, NextFunction } from "express";
import { ZodTypeAny, ZodError } from "zod";
import { AppError } from "../utils/errors/AppError";

export class ValidationMiddleware {
  public validate = (schema: ZodTypeAny) => {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        await schema.parseAsync({
          body: req.body,
          query: req.query,
          params: req.params,
        });
        next();
      } catch (error) {
        if (error instanceof ZodError) {
          const errors = error.issues.map((e) => ({
            path: e.path.join("."),
            message: e.message,
          }));

          next(new AppError(JSON.stringify(errors), 400));
        } else {
          next(error);
        }
      }
    };
  };
}