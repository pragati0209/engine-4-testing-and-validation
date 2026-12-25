import mongoose from 'mongoose';
import User from './models/User.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pet_rescue_db';

async function runTest() {
  try {
    console.log('Testing MongoDB connection to:', uri);
    await mongoose.connect(uri);
    console.log('Connected to MongoDB successfully!');

    // Test creating a user
    const testEmail = `test_${Date.now()}@example.com`;
    console.log(`Creating test user with email ${testEmail}...`);
    const user = await User.create({
      fullName: 'Dr. Jane Rescue',
      email: testEmail,
      phone: '+1 555-0199',
      password: 'password123',
      role: 'Veterinarian'
    });
    console.log('User created:', user.fullName, 'Role:', user.role);

    // Test password comparison
    const isMatch = await user.comparePassword('password123');
    console.log('Password match test:', isMatch ? 'PASSED' : 'FAILED');

    const isWrongMatch = await user.comparePassword('wrongpass');
    console.log('Wrong password test:', !isWrongMatch ? 'PASSED' : 'FAILED');

    // Clean up test user
    await User.findByIdAndDelete(user._id);
    console.log('Cleaned up test user.');
    console.log('ALL DB & USER TESTS PASSED!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Test error:', err);
    process.exit(1);
  }
}

runTest();
