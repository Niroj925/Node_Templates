import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthorizationError, NotFoundError } from '../utils/errors/ErrorTypes';

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  public getAllUsers = asyncHandler(async (req: Request, res: Response) => {
    const users = await this.userService.getAllUsers();
    
    res.status(200).json({
      status: 'success',
      results: users.length,
      data: { users }
    });
  });

  public getUserById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const user = await this.userService.getUserById(id as string);
    
    if (!user) {
      throw new NotFoundError('User');
    }

    res.status(200).json({
      status: 'success',
      data: { user }
    });
  });

  public updateUser = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const currentUser = (req as any).user;

    // Check if user has permission to update
    if (currentUser.id !== id && currentUser.role !== 'ADMIN') {
      throw new AuthorizationError('You can only update your own profile');
    }

    const user = await this.userService.updateUser(id as string, req.body);
    
    res.status(200).json({
      status: 'success',
      message: 'User updated successfully',
      data: { user }
    });
  });

  public deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    await this.userService.deleteUser(id as string);
    
    res.status(204).json({
      status: 'success',
      message: 'User deleted successfully'
    });
  });

  public deactivateUser = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const user = await this.userService.deactivateUser(id as string);
    
    res.status(200).json({
      status: 'success',
      message: 'User deactivated successfully',
      data: { user }
    });
  });
}