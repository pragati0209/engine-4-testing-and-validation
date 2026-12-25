// Automated Integration Test for Module 2: Admin User Management
const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('=== STARTING ADMIN USER MANAGEMENT TEST SUITE ===\n');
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

  try {
    // 1. Authenticate as Admin
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@petrescue.org',
        password: 'admin123',
        isAdminPortal: true,
      }),
    });
    const adminData = await adminLoginRes.json();
    assert(adminLoginRes.status === 200 && adminData.token, 'Admin authentication successful');
    const adminToken = adminData.token;

    // 2. Fetch all registered users
    const usersRes = await fetch(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const usersData = await usersRes.json();
    assert(
      usersRes.status === 200 && usersData.success && Array.isArray(usersData.data),
      `Fetch registered users from MongoDB (Found: ${usersData.count} users)`
    );

    // 3. Verify Admin account is excluded from normal user list
    const hasAdminInList = usersData.data.some((u) => u.role === 'Admin');
    assert(!hasAdminInList, 'Admin account is pre-filtered and excluded from normal user list');

    // 4. Test Search by Name
    const searchNameRes = await fetch(`${BASE_URL}/users?search=Rahul`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const searchNameData = await searchNameRes.json();
    assert(
      searchNameRes.status === 200 && searchNameData.data.some((u) => (u.fullName || u.full_name || '').includes('Rahul')),
      'Search by full name works correctly'
    );

    // 5. Test Search by Email
    const searchEmailRes = await fetch(`${BASE_URL}/users?search=adopter@petrescue.org`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const searchEmailData = await searchEmailRes.json();
    assert(
      searchEmailRes.status === 200 && searchEmailData.data.some((u) => u.email === 'adopter@petrescue.org'),
      'Search by email address works correctly'
    );

    // 6. Test Filter by Role (Veterinarian)
    const roleFilterRes = await fetch(`${BASE_URL}/users?role=Veterinarian`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const roleFilterData = await roleFilterRes.json();
    const allVets = roleFilterData.data.every((u) => u.role === 'Veterinarian');
    assert(
      roleFilterRes.status === 200 && roleFilterData.count > 0 && allVets,
      `Filter by role "Veterinarian" works correctly (Found: ${roleFilterData.count})`
    );

    // 7. Pick a test user for View Details, Deactivation, and Activation
    const targetUser = usersData.data.find((u) => u.email === 'user@petrescue.org') || usersData.data[0];
    assert(targetUser && targetUser._id, `Selected target user for CRUD: ${targetUser.email}`);

    // 8. Test View Details by ID
    const detailsRes = await fetch(`${BASE_URL}/users/${targetUser._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const detailsData = await detailsRes.json();
    assert(
      detailsRes.status === 200 &&
        detailsData.success &&
        detailsData.data.email === targetUser.email &&
        !detailsData.data.password,
      'View individual user details from MongoDB (passwords protected)'
    );

    // 9. Test Deactivate Account
    const deactivateRes = await fetch(`${BASE_URL}/users/${targetUser._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Inactive' }),
    });
    const deactivateData = await deactivateRes.json();
    assert(
      deactivateRes.status === 200 && deactivateData.data.status === 'Inactive',
      `Deactivate account works (Status updated to: ${deactivateData.data?.status})`
    );

    // 10. Verify Deactivated User CANNOT Log In
    const blockedLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: targetUser.email,
        password: 'admin123', // password used by seed accounts
      }),
    });
    const blockedLoginData = await blockedLoginRes.json();
    assert(
      blockedLoginRes.status === 403 && blockedLoginData.message.includes('deactivated'),
      'Deactivated user is strictly prevented from logging in (HTTP 403 Forbidden)'
    );

    // 11. Test Activate Account
    const activateRes = await fetch(`${BASE_URL}/users/${targetUser._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Active' }),
    });
    const activateData = await activateRes.json();
    assert(
      activateRes.status === 200 && activateData.data.status === 'Active',
      `Activate account works (Status restored to: ${activateData.data?.status})`
    );

    // 12. Verify Activated User CAN Log In Again
    const restoredLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: targetUser.email,
        password: 'admin123',
      }),
    });
    assert(
      restoredLoginRes.status === 200,
      'Re-activated user can log in successfully again (HTTP 200 OK)'
    );

    // 13. Verify Unauthorized (Normal User) Cannot Access Admin User Management
    const normalUserToken = (await restoredLoginRes.json()).token;
    const unauthorizedRes = await fetch(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${normalUserToken}` },
    });
    assert(
      unauthorizedRes.status === 403,
      'Normal user is rejected from User Management API with 403 Forbidden'
    );

    // 14. Verify Admin Account Cannot Be Deactivated
    const adminDeactivateRes = await fetch(`${BASE_URL}/users/${adminData.user.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Inactive' }),
    });
    assert(
      adminDeactivateRes.status === 400,
      'Admin account is protected from accidental deactivation'
    );

    console.log(`\n=== RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runTests();
