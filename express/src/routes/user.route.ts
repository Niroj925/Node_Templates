import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { ValidationMiddleware } from '../middlewares/validation.middleware';
import { updateUserSchema, userIdSchema } from '../validators/user.validation';

const router = Router();
const userController = new UserController();
const authMiddleware = new AuthMiddleware();
const validationMiddleware = new ValidationMiddleware();

router.get(
  '/',
  authMiddleware.authenticate,
  authMiddleware.authorize('ADMIN'),
  userController.getAllUsers
);

router.get(
  '/:id',
  authMiddleware.authenticate,
  validationMiddleware.validate(userIdSchema),
  userController.getUserById
);

router.put(
  '/:id',
  authMiddleware.authenticate,
  validationMiddleware.validate(userIdSchema),
  validationMiddleware.validate(updateUserSchema),
  userController.updateUser
);

router.delete(
  '/:id',
  authMiddleware.authenticate,
  authMiddleware.authorize('ADMIN'),
  validationMiddleware.validate(userIdSchema),
  userController.deleteUser
);

router.patch(
  '/:id/deactivate',
  authMiddleware.authenticate,
  authMiddleware.authorize('ADMIN'),
  validationMiddleware.validate(userIdSchema),
  userController.deactivateUser
);

export default router;