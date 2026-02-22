import { User } from "@prisma/client";
import { logger } from "../utils/logger";
import { UpdateUserRequestBody } from "../types";
import { prisma } from "../config/database";
import { AppError } from "../utils/errors/AppError";

export class UserService {
  public async getAllUsers(): Promise<Omit<User, "password">[]> {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return users;
  }

  public async getUserById(id: string): Promise<Omit<User, "password">> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    return user;
  }

  public async updateUser(
    id: string,
    updateData: UpdateUserRequestBody,
  ): Promise<Omit<User, "password">> {
    if (updateData.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: updateData.email,
          NOT: { id },
        },
      });

      if (existingUser) {
        throw new AppError("Email already in use", 409);
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    logger.info(`User updated: ${user.email}`);
    return user;
  }

  public async deleteUser(id: string): Promise<void> {
    await prisma.user.delete({
      where: { id },
    });

    logger.info(`User deleted: ${id}`);
  }

  public async deactivateUser(id: string): Promise<Omit<User, "password">> {
    const user = await prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    logger.info(`User deactivated: ${user.email}`);
    return user;
  }
}
