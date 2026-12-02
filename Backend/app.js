import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';
import AppError from './utils/AppError.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// how many proxies sit in front of the server (on Render behind Vercel it is 2)
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
app.use(helmet());
// API answers are different for each user, so no browser or CDN may store them
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const allowedOrigins = [env.clientUrl];
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new AppError('Not allowed by CORS', 403));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(mongoSanitize());
if (env.nodeEnv === 'development') app.use(morgan('dev'));

app.use('/api', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;