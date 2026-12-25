import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import User from './models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);

async function runIntegrationTest() {
  console.log('\n--- STARTING PET RESCUE PLATFORM INTEGRATION TESTS ---');
  
  // 1. Connect MongoDB
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pet_rescue_db';
  console.log(`Connecting to MongoDB at: ${uri}`);
  await mongoose.connect(uri);
  console.log('✓ MongoDB Connected Successfully.');

  // Clean any previous test accounts
  await User.deleteMany({ email: /test_platform_/ });

  // Start test server on port 5055 to avoid collision
  const testPort = 5055;
  const server = app.listen(testPort);
  console.log(`✓ Test HTTP server listening on http://127.0.0.1:${testPort}`);

  const baseURL = `http://127.0.0.1:${testPort}/api/auth`;

  try {
    // ---------------- TEST 1: REGISTRATION (VALID) ----------------
    console.log('\n[Test 1] Testing User Registration with Role "Adopter"...');
    const regPayload = {
      fullName: 'Emma Watson',
      email: 'test_platform_adopter@example.com',
      phone: '+1 555-0144',
      password: 'securePassword123',
      confirmPassword: 'securePassword123',
      role: 'Adopter'
    };

    const regRes = await fetch(`${baseURL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(regPayload)
    });
    const regData = await regRes.json();

    if (regRes.status === 201 && regData.success && regData.token && regData.user.role === 'Adopter') {
      console.log('✓ Test 1 PASSED: Adopter registered successfully with JWT and hashed password.');
    } else {
      throw new Error(`Test 1 FAILED: ${JSON.stringify(regData)}`);
    }

    // ---------------- TEST 2: DUPLICATE REGISTRATION (INVALID) ----------------
    console.log('\n[Test 2] Testing Duplicate Email Registration...');
    const dupRes = await fetch(`${baseURL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(regPayload)
    });
    const dupData = await dupRes.json();

    if (dupRes.status === 400 && !dupData.success) {
      console.log('✓ Test 2 PASSED: Prevented duplicate registration as expected:', dupData.message);
    } else {
      throw new Error(`Test 2 FAILED: Expected error for duplicate email, got: ${JSON.stringify(dupData)}`);
    }

    // ---------------- TEST 3: PASSWORD MISMATCH (INVALID) ----------------
    console.log('\n[Test 3] Testing Password Mismatch Registration...');
    const mismatchRes = await fetch(`${baseURL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'John Doe',
        email: 'test_platform_mismatch@example.com',
        phone: '+1 555-0999',
        password: 'passwordA123',
        confirmPassword: 'passwordB456',
        role: 'General User'
      })
    });
    const mismatchData = await mismatchRes.json();

    if (mismatchRes.status === 400 && mismatchData.message.includes('match')) {
      console.log('✓ Test 3 PASSED: Rejected mismatching passwords properly.');
    } else {
      throw new Error(`Test 3 FAILED: ${JSON.stringify(mismatchData)}`);
    }

    // ---------------- TEST 4: REGISTER REMAINING ROLES ----------------
    console.log('\n[Test 4] Registering Volunteer, Veterinarian, and Donor...');
    const rolesToTest = [
      { name: 'Dr. Marcus Vet', email: 'test_platform_vet@example.com', role: 'Veterinarian' },
      { name: 'Alex Rescue Volunteer', email: 'test_platform_volunteer@example.com', role: 'Rescue Volunteer / Administrator' },
      { name: 'David Donor', email: 'test_platform_donor@example.com', role: 'Donor' },
    ];

    for (const r of rolesToTest) {
      const res = await fetch(`${baseURL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: r.name,
          email: r.email,
          phone: '+1 555-0777',
          password: 'password123',
          confirmPassword: 'password123',
          role: r.role
        })
      });
      const data = await res.json();
      if (res.status === 201 && data.user.role === r.role) {
        console.log(`✓ Test 4 Role Registered: ${r.role}`);
      } else {
        throw new Error(`Test 4 failed for ${r.role}: ${JSON.stringify(data)}`);
      }
    }

    // ---------------- TEST 5: LOGIN WITH VALID CREDENTIALS ----------------
    console.log('\n[Test 5] Testing Login with Valid Credentials (Adopter)...');
    const loginRes = await fetch(`${baseURL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test_platform_adopter@example.com',
        password: 'securePassword123'
      })
    });
    const loginData = await loginRes.json();

    if (loginRes.status === 200 && loginData.success && loginData.token && loginData.user.role === 'Adopter') {
      console.log('✓ Test 5 PASSED: Login successful! Received valid JWT token and user profile.');
      console.log(`  Role: ${loginData.user.role} -> Redirect mapping: /dashboard/adopter`);
    } else {
      throw new Error(`Test 5 FAILED: ${JSON.stringify(loginData)}`);
    }

    // ---------------- TEST 6: LOGIN WITH INVALID PASSWORD ----------------
    console.log('\n[Test 6] Testing Login with Invalid Password...');
    const badPassRes = await fetch(`${baseURL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test_platform_adopter@example.com',
        password: 'wrongPasswordXYZ'
      })
    });
    const badPassData = await badPassRes.json();

    if (badPassRes.status === 401 && !badPassData.success) {
      console.log('✓ Test 6 PASSED: Invalid password rejected with 401:', badPassData.message);
    } else {
      throw new Error(`Test 6 FAILED: Expected 401 for wrong password, got: ${badPassRes.status}`);
    }

    // ---------------- TEST 7: LOGIN WITH NON-EXISTENT EMAIL ----------------
    console.log('\n[Test 7] Testing Login with Non-Existent Email...');
    const nonExistentRes = await fetch(`${baseURL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nobody_exists_here_999@example.com',
        password: 'anyPassword123'
      })
    });
    const nonExistentData = await nonExistentRes.json();

    if (nonExistentRes.status === 401 && !nonExistentData.success) {
      console.log('✓ Test 7 PASSED: Non-existent email rejected properly with 401:', nonExistentData.message);
    } else {
      throw new Error(`Test 7 FAILED: ${JSON.stringify(nonExistentData)}`);
    }

    // ---------------- TEST 8: VERIFY TOKEN ON PROTECTED ROUTE ----------------
    console.log('\n[Test 8] Testing Protected Route /api/auth/me using JWT...');
    const meRes = await fetch(`${baseURL}/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${loginData.token}`
      }
    });
    const meData = await meRes.json();

    if (meRes.status === 200 && meData.user.email === 'test_platform_adopter@example.com') {
      console.log('✓ Test 8 PASSED: Protected /me route returned verified user identity via JWT token.');
    } else {
      throw new Error(`Test 8 FAILED: ${JSON.stringify(meData)}`);
    }

    // Clean up
    await User.deleteMany({ email: /test_platform_/ });
    console.log('\n✓ Test data cleaned up.');
    console.log('====================================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
    console.log('====================================================');

  } catch (err) {
    console.error('Integration test failure:', err);
    process.exitCode = 1;
  } finally {
    server.close();
    await mongoose.disconnect();
    process.exit(process.exitCode || 0);
  }
}

runIntegrationTest();
