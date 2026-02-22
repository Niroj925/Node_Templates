import { Request } from 'express';
import { User } from '@prisma/client';

export interface CustomRequest extends Request {
  user?: User;
}

export interface LoginRequestBody {
  email: string;
  password: string;
}

export interface RegisterRequestBody {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface UpdateUserRequestBody {
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface JwtPayload {
  id: string;
  email: string;
  role: string;
}