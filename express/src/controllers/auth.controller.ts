import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, ValidationError } from '../utils/errors/ErrorTypes';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  public register = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.authService.register(req.body);
    
    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: { user }
    });
  });

  public login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const result = await this.authService.login({ email, password });
    
    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: result
    });
  });

  public refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      throw new ValidationError('Refresh token is required');
    }

    const result = await this.authService.refreshToken(refreshToken);
    
    res.status(200).json({
      status: 'success',
      data: result
    });
  });

  public getProfile = asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    
    if (!user) {
      throw new AuthenticationError('User not authenticated');
    }

    res.status(200).json({
      status: 'success',
      data: { user }
    });
  });
}