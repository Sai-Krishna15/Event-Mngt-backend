import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from './config/env';
import { connectDatabase } from './config/database';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler.middleware';

const app: Application = express();

// Security
app.use(helmet());

// CORS configuration - Allow localhost in development
const corsOptions = {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        // Allow requests with no origin (like mobile apps or Postman)
        if (!origin) return callback(null, true);

        // In development, allow all localhost origins (different ports for Expo, Next.js, etc.)
        if (config.nodeEnv === 'development' && origin.includes('localhost')) {
            return callback(null, true);
        }

        // In production, only allow configured frontend URL
        if (origin === config.frontendUrl) {
            return callback(null, true);
        }

        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
};

app.use(cors(corsOptions));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
if (config.nodeEnv === 'development') {
    app.use(morgan('dev'));
}

// Rate limiting
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 100,
    message: 'Too many requests',
});

const otpLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 3,
    message: 'Too many OTP requests',
});

app.use('/api/', limiter);
app.use('/api/auth/otp-send', otpLimiter);

// Routes
app.use('/api', routes);

// Error handler
app.use(errorHandler);

// Start server
const startServer = async () => {
    try {
        await connectDatabase();

        const PORT = config.port;
        app.listen(PORT, () => {
            console.log('🚀 Server running on port', PORT);
            console.log('📝 Environment:', config.nodeEnv);
            console.log('💚 Health check: http://localhost:' + PORT + '/api/health');
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();

export default app;
