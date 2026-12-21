import 'dotenv/config';
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../utils/password.js';
import { passwordSchema } from '../vals/auth.js';

// Usage: ADMIN_EMAIL=… ADMIN_PASSWORD=… ADMIN_NAME=… npm run create-admin
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
const fullName = process.env.ADMIN_NAME?.trim() || 'Admin';

if (!email) throw new Error('ADMIN_EMAIL is required');
passwordSchema.parse(password);

const passwordHash = await hashPassword(password);
await prisma.user.upsert({
  where: { email },
  create: { email, fullName, passwordHash, role: 'admin' },
  update: { passwordHash, role: 'admin' },
});
await prisma.$disconnect();
console.log(`Admin ready: ${email}`);
