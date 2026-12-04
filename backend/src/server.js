import 'dotenv/config';
import bcrypt from 'bcryptjs';
import app from './app.js';
import { connectDB } from './config/db.js';
import User from './models/User.js';

const PORT = process.env.PORT || 5000;

// One-time secure admin bootstrap on server startup
const seedInitialAdmin = async () => {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@office.com').toLowerCase().trim();
    const adminUsername = (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
    const adminPass = process.env.ADMIN_PASSWORD || 'Admin@123';
    const adminName = process.env.ADMIN_NAME || 'Administrator';

    const existingAdmin = await User.findOne({
      $or: [{ email: adminEmail }, { username: adminUsername }, { role: 'admin' }]
    });

    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPass, salt);

      await User.create({
        name: adminName,
        fullName: adminName,
        username: adminUsername,
        email: adminEmail,
        password: hashedPassword,
        passwordHash: hashedPassword,
        role: 'admin',
        isActive: true
      });
      console.log(`🔐 Initial Admin account bootstrapped from .env (${adminEmail})`);
    }
  } catch (err) {
    console.warn('Admin seed notice:', err.message);
  }
};

connectDB()
  .then(async () => {
    await seedInitialAdmin();
    app.listen(PORT, () => console.log(`🚀 Server running securely on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect DB:', err);
    process.exit(1);
  });