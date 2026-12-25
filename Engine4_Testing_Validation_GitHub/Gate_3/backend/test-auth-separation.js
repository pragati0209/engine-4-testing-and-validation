// Automated Test for Separate Admin & User Login System
const BASE_URL = 'http://localhost:5000/api/auth';

async function runTests() {
  console.log('=== STARTING LOGIN SEPARATION TEST SUITE ===\n');
  let passed = 0;
  let failed = 0;

  const assert = (condition, description) => {
    if (condition) {
      console.log(`✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${description}`);
      failed++;
    }
  };

  // 1. Admin login on Admin Portal
  try {
    const res = await fetch(`${BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@petrescue.org',
        password: 'admin123',
        isAdminPortal: true,
      }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.success && data.user.role === 'Admin', 'Admin can authenticate via Admin Portal');
  } catch (err) {
    assert(false, `Admin portal login threw error: ${err.message}`);
  }

  // 2. Non-Admin (General User) attempting to log in via Admin Portal
  try {
    const res = await fetch(`${BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'user@petrescue.org',
        password: 'admin123',
        isAdminPortal: true,
      }),
    });
    const data = await res.json();
    assert(
      res.status === 403 && !data.success && data.message.includes('Access denied'),
      'Non-Admin user is strictly rejected on Admin Portal with 403 Forbidden'
    );
  } catch (err) {
    assert(false, `Admin portal rejection threw error: ${err.message}`);
  }

  // 3. User Login on User Portal (all 5 public roles)
  const userRoles = [
    { email: 'user@petrescue.org', role: 'General User' },
    { email: 'adopter@petrescue.org', role: 'Adopter' },
    { email: 'volunteer@petrescue.org', role: 'Rescue Volunteer' },
    { email: 'vet@petrescue.org', role: 'Veterinarian' },
    { email: 'donor@petrescue.org', role: 'Donor' },
  ];

  for (const acc of userRoles) {
    try {
      const res = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: acc.email,
          password: 'admin123',
          isAdminPortal: false,
        }),
      });
      const data = await res.json();
      assert(
        res.status === 200 && data.success && data.user.role === acc.role,
        `${acc.role} (${acc.email}) can authenticate via User Portal`
      );
    } catch (err) {
      assert(false, `${acc.role} login threw error: ${err.message}`);
    }
  }

  // 4. Registration attempting role: 'Admin'
  try {
    const res = await fetch(`${BASE_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Hacker Admin',
        email: `hacker_${Date.now()}@test.org`,
        phone: '9876543210',
        password: 'password123',
        confirmPassword: 'password123',
        role: 'Admin',
      }),
    });
    const data = await res.json();
    assert(
      res.status === 400 && !data.success && data.message.includes('Admin account must be pre-authorized'),
      'Public registration attempting role: "Admin" is strictly rejected'
    );
  } catch (err) {
    assert(false, `Register Admin rejection threw error: ${err.message}`);
  }

  // 5. Registration with valid role
  const testEmail = `newuser_${Date.now()}@test.org`;
  try {
    const res = await fetch(`${BASE_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Adopter User',
        email: testEmail,
        phone: '9876543210',
        password: 'password123',
        confirmPassword: 'password123',
        role: 'Adopter',
      }),
    });
    const data = await res.json();
    assert(
      res.status === 201 && data.success && data.user.role === 'Adopter',
      'Valid public registration succeeds and creates new user in MongoDB'
    );
  } catch (err) {
    assert(false, `Valid registration threw error: ${err.message}`);
  }

  console.log(`\n=== RESULTS: ${passed} PASSED, ${failed} FAILED ===`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests();