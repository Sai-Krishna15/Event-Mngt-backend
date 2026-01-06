import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { IUser } from '../models/User.model';

export interface TokenPayload {
    userId: string;
    phone: string;
    role: string;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

class JWTService {
    generateTokens(user: IUser): AuthTokens {
        const payload: TokenPayload = {
            userId: user._id.toString(),
            phone: user.phone,
            role: user.role,
        };

        // Explicitly type the secrets and options to avoid TS errors
        const accessToken = jwt.sign(
            payload,
            String(config.jwtSecret),
            { expiresIn: String(config.jwtExpiresIn) } as any
        );

        const refreshToken = jwt.sign(
            payload,
            String(config.jwtRefreshSecret),
            { expiresIn: String(config.jwtRefreshExpiresIn) } as any
        );

        return { accessToken, refreshToken };
    }

    verifyAccessToken(token: string): TokenPayload {
        try {
            return jwt.verify(token, String(config.jwtSecret)) as TokenPayload;
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }

    verifyRefreshToken(token: string): TokenPayload {
        try {
            return jwt.verify(token, String(config.jwtRefreshSecret)) as TokenPayload;
        } catch (error) {
            throw new Error('Invalid or expired refresh token');
        }
    }
}

export const jwtService = new JWTService();
