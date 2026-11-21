import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { expireStaleOrders } from './services/orderService.js';

async function start() {
  await connectDB(env.mongoUri);
  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });

  // every minute: release stock held by unpaid online orders
  const cleanup = () =>
    expireStaleOrders().catch((err) => console.error('Order cleanup failed:', err.message));
  cleanup();
  setInterval(cleanup, 60 * 1000);
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});