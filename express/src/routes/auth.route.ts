import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { ValidationMiddleware } from '../middlewares/validation.middleware';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} from '../validators/auth.validator';

const router = Router();
const authController = new AuthController();
const authMiddleware = new AuthMiddleware();
const validationMiddleware = new ValidationMiddleware();

router.post(
  '/register',
  validationMiddleware.validate(registerSchema),
  authController.register
);

router.post(
  '/login',
  validationMiddleware.validate(loginSchema),
  authController.login
);

router.post(
  '/refresh-token',
  validationMiddleware.validate(refreshTokenSchema),
  authController.refreshToken
);

router.get(
  '/profile',
  authMiddleware.authenticate,
  authController.getProfile
);

export default router;