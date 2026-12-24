import 'dotenv/config';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { accountingRouter } from './accounting/accountingRouter.js';
import { recipesRouter } from './recipes/recipesRouter.js';
import { env } from './config/env.js';
import { UPLOADS_URL_PATH } from './constants/upload.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { globalRateLimiter } from './middleware/rateLimit.js';
import apiRouter from './routes/index.js';
import { startLapsedOrderJob } from './jobs/lapsedOrders.js';

const JSON_BODY_LIMIT = '100kb';
const TRUSTED_PROXY_HOPS = 1;

const app = express();
app.disable('x-powered-by');
// One hop, so the IP-keyed rate limiters see the client, not the proxy.
if (env.isProduction) {
  app.set('trust proxy', TRUSTED_PROXY_HOPS);
}
app.use(helmet());
app.use(cors({ origin: env.corsOrigins, credentials: true }));
app.use('/api/accounting', accountingRouter);
app.use('/api/recipes', recipesRouter);
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(cookieParser());

const uploadDir = path.resolve(env.UPLOAD_DIR);
mkdirSync(uploadDir, { recursive: true });
// Product images load from the storefront's origin, so allow cross-origin embedding.
app.use(
  UPLOADS_URL_PATH,
  (_request, response, next) => {
    response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(uploadDir, { fallthrough: false, index: false }),
);

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api', globalRateLimiter, apiRouter);

// Must be registered last.
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`GreatCakes API listening on http://localhost:${env.PORT}`);
  startLapsedOrderJob();
});
