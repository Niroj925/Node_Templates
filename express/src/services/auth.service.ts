import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "@prisma/client";
import { prisma } from "../config/database";
import { logger } from "../utils/logger";
import { JwtPayload, LoginRequestBody, RegisterRequestBody } from "../types";
import { AppError } from "../utils/errors/AppError";

export class AuthService {
  public async register(
    userData: RegisterRequestBody,
  ): Promise<Omit<User, "password">> {
    const existingUser = await prisma.user.findUnique({
      where: { email: userData.email },
    });

    if (existingUser) {
      throw new AppError("User with this email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(
      userData.password,
      parseInt(process.env.BCRYPT_SALT_ROUNDS || "10"),
    );

    const user = await prisma.user.create({
      data: {
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
      },
    });

    const { password, ...userWithoutPassword } = user;
    logger.info(`User registered: ${user.email}`);

    return userWithoutPassword;
  }

  public async login(credentials: LoginRequestBody): Promise<{
    user: Omit<User, "password">;
    accessToken: string;
    refreshToken: string;
  }> {
    const user = await prisma.user.findUnique({
      where: { email: credentials.email },
    });

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isValidPassword = await bcrypt.compare(
      credentials.password,
      user.password,
    );

    if (!isValidPassword) {
      throw new AppError("Invalid email or password", 401);
    }

    if (!user.isActive) {
      throw new AppError(
        "Account is deactivated. Please contact support.",
        403,
      );
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const { password, ...userWithoutPassword } = user;
    logger.info(`User logged in: ${user.email}`);

    return {
      user: userWithoutPassword,
      accessToken,
      refreshToken,
    };
  }

  public async refreshToken(
    refreshToken: string,
  ): Promise<{ accessToken: string }> {
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_SECRET as string,
    ) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (!user.isActive) {
      throw new AppError("Account is deactivated", 403);
    }

    const accessToken = this.generateAccessToken(user);

    return { accessToken };
  }

  private generateAccessToken(user: User): string {
    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, process.env.JWT_SECRET as string, {
      expiresIn: "15m", // Short-lived access token
    });
  }

  private generateRefreshToken(user: User): string {
    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, process.env.JWT_SECRET as string, {
      expiresIn: "7d",
    });
  }
}
