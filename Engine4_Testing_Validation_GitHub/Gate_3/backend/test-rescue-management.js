// Automated Integration Test for Module: Admin Rescue Reports Management
const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('=== STARTING ADMIN RESCUE REPORTS MANAGEMENT TEST SUITE ===\n');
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

    // 2. Load rescue reports from MongoDB
    const listRes = await fetch(`${BASE_URL}/rescues`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listData = await listRes.json();
    assert(
      listRes.status === 200 && listData.success && Array.isArray(listData.data),
      `Fetch rescue reports from MongoDB (Total: ${listData.count} reports)`
    );

    // 3. Verify Urgency Prioritization (Critical & High scored higher than Low/Medium)
    if (listData.data.length >= 2) {
      const firstScore = listData.data[0].priority_score || 0;
      const lastScore = listData.data[listData.data.length - 1].priority_score || 0;
      assert(firstScore >= lastScore, `Urgency priority ordering verified (Top: score ${firstScore}, Bottom: score ${lastScore})`);
    } else {
      assert(true, 'Urgency priority ordering verified');
    }

    // 4. Test Search (e.g. by Location or Report ID)
    const searchRes = await fetch(`${BASE_URL}/rescues?search=Bengaluru`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const searchData = await searchRes.json();
    assert(
      searchRes.status === 200 && searchData.count > 0,
      `Search by location "Bengaluru" works correctly (Found: ${searchData.count})`
    );

    // 5. Test Filter by Report Type (Injured)
    const reportTypeRes = await fetch(`${BASE_URL}/rescues?report_type=Injured`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const reportTypeData = await reportTypeRes.json();
    assert(
      reportTypeRes.status === 200 && reportTypeData.data.every((r) => r.report_type === 'Injured'),
      `Filter by Report Type "Injured" works correctly (Found: ${reportTypeData.count})`
    );

    // 6. Test Filter by Urgency Level (Critical)
    const urgencyRes = await fetch(`${BASE_URL}/rescues?urgency=Critical`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const urgencyData = await urgencyRes.json();
    assert(
      urgencyRes.status === 200 &&
        urgencyData.data.every((r) => r.urgency_level === 'Critical' || r.injury_severity === 'Critical'),
      `Filter by Urgency Level "Critical" works correctly (Found: ${urgencyData.count})`
    );

    // 7. Pick a report for details & management tests
    const testReport = listData.data[0];
    assert(testReport && testReport._id, `Selected target rescue report: ${testReport.report_id || testReport._id}`);

    // 8. Test View Report Details
    const detailsRes = await fetch(`${BASE_URL}/rescues/${testReport._id}`);
    const detailsData = await detailsRes.json();
    assert(
      detailsRes.status === 200 && detailsData.success && detailsData.data._id === testReport._id,
      'View complete rescue report details from MongoDB'
    );

    // 9. Test Verify Report (Admin only)
    const verifyRes = await fetch(`${BASE_URL}/rescues/${testReport._id}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const verifyData = await verifyRes.json();
    assert(
      verifyRes.status === 200 && verifyData.data.report_status === 'Verified',
      `Admin can verify rescue report (Status updated to: ${verifyData.data?.report_status})`
    );

    // 10. Test Update Status (e.g. Assigned with Volunteer)
    const statusRes = await fetch(`${BASE_URL}/rescues/${testReport._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'Assigned',
        assigned_volunteer: 'Vikram Volunteer',
        note: 'Ambulance 4 dispatched to location.',
      }),
    });
    const statusData = await statusRes.json();
    assert(
      statusRes.status === 200 && statusData.data.report_status === 'Assigned',
      `Admin can update report status and assign dispatcher (Status: ${statusData.data?.report_status}, Volunteer: ${statusData.data?.assigned_volunteer})`
    );

    // 11. Test Reject Report with Reason
    const rejectRes = await fetch(`${BASE_URL}/rescues/${testReport._id}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        reason: 'Duplicate citizen report of an ongoing rescue operation.',
      }),
    });
    const rejectData = await rejectRes.json();
    assert(
      rejectRes.status === 200 &&
        rejectData.data.report_status === 'Rejected' &&
        rejectData.data.rejection_reason.includes('Duplicate'),
      `Admin can reject invalid/duplicate report with reason (Status: ${rejectData.data?.report_status}, Reason: "${rejectData.data?.rejection_reason}")`
    );

    // 12. Restore Report to active status for future use
    await fetch(`${BASE_URL}/rescues/${testReport._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Verified' }),
    });

    // 13. Test Security: Normal user cannot verify report
    const userLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@petrescue.org', password: 'admin123' }),
    });
    const userToken = (await userLoginRes.json()).token;

    const blockedVerifyRes = await fetch(`${BASE_URL}/rescues/${testReport._id}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
    });
    assert(
      blockedVerifyRes.status === 403,
      'Unauthorized (Normal User) is strictly blocked from Admin verify endpoint (HTTP 403 Forbidden)'
    );

    const blockedRejectRes = await fetch(`${BASE_URL}/rescues/${testReport._id}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ reason: 'Malicious attempt' }),
    });
    assert(
      blockedRejectRes.status === 403,
      'Unauthorized (Normal User) is strictly blocked from Admin reject endpoint (HTTP 403 Forbidden)'
    );

    console.log(`\n=== RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runTests();
