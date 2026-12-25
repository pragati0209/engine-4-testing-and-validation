const BASE_URL = 'http://localhost:5000';

async function runPaymentGatewayTests() {
  console.log('====================================================');
  console.log('RUNNING DONATION PAYMENT GATEWAY & ANIMATION TESTS');
  console.log('====================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 1. User Authentication
    console.log('\n--- 1. Testing User Authentication ---');
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sneha@gmail.com', password: 'user123' }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200 && loginData.token, 'User sneha@gmail.com logged in successfully');
    const userToken = loginData.token;

    // 2. Test PhonePe UPI Payment Simulation
    console.log('\n--- 2. Testing UPI Payment: PhonePe ---');
    const upiRes = await fetch(`${BASE_URL}/api/ledger/donation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        donor_name: 'Sneha',
        donor_email: 'sneha@gmail.com',
        amount: 250,
        purpose: 'Anti-Rabies Vaccination & Healthcare Drive',
        payment_method: 'PhonePe (Official UPI)',
        payment_status: 'Completed',
      }),
    });
    const upiData = await upiRes.json();
    assert(upiRes.status === 201, 'PhonePe donation created with HTTP 201');
    assert(upiData.data.payment_method === 'PhonePe (Official UPI)', 'Payment method recorded as PhonePe (Official UPI)');
    assert(upiData.data.payment_status === 'Completed', 'Payment status is Completed');
    assert(upiData.data.transaction_id.startsWith('TXN-PR-'), 'Generated Transaction Reference starts with TXN-PR-');
    assert(upiData.data.receipt_number.startsWith('REC-'), 'Generated Receipt Number starts with REC-');
    const upiDonationId = upiData.data._id;

    // 3. Test SBI Credit Card Payment Simulation
    console.log('\n--- 3. Testing Card Payment: SBI Credit Card ---');
    const cardRes = await fetch(`${BASE_URL}/api/ledger/donation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        donor_name: 'Sneha',
        donor_email: 'sneha@gmail.com',
        amount: 500,
        purpose: 'Nutritional Food & Green Fodder Diet',
        payment_method: 'SBI Credit Card (Credit Card)',
        payment_status: 'Completed',
      }),
    });
    const cardData = await cardRes.json();
    assert(cardRes.status === 201, 'SBI Credit Card donation created with HTTP 201');
    assert(cardData.data.payment_method === 'SBI Credit Card (Credit Card)', 'Payment method recorded as SBI Credit Card (Credit Card)');
    const cardDonationId = cardData.data._id;

    // 4. Test Canara Bank Net Banking Payment Simulation
    console.log('\n--- 4. Testing Net Banking: Canara Bank ---');
    const nbRes = await fetch(`${BASE_URL}/api/ledger/donation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        donor_name: 'Sneha',
        donor_email: 'sneha@gmail.com',
        amount: 150,
        purpose: 'General Animal Care & Shelter Fund',
        payment_method: 'Canara Bank (Net Banking)',
        payment_status: 'Completed',
      }),
    });
    const nbData = await nbRes.json();
    assert(nbRes.status === 201, 'Canara Bank Net Banking donation created with HTTP 201');
    assert(nbData.data.payment_method === 'Canara Bank (Net Banking)', 'Payment method recorded as Canara Bank (Net Banking)');
    const nbDonationId = nbData.data._id;

    // 5. Test Payment Failure Simulation
    console.log('\n--- 5. Testing Payment Failure Simulation ---');
    const failRes = await fetch(`${BASE_URL}/api/ledger/donation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        donor_name: 'Sneha',
        donor_email: 'sneha@gmail.com',
        amount: 800,
        purpose: 'Emergency Trauma Surgery',
        payment_method: 'Google Pay (Official UPI)',
        payment_status: 'Failed',
      }),
    });
    const failData = await failRes.json();
    assert(failRes.status === 201, 'Failed donation recorded with HTTP 201');
    assert(failData.data.payment_status === 'Failed', 'Payment status is Failed');
    const failDonationId = failData.data._id;

    // 6. Verify User Donation History
    console.log('\n--- 6. Verifying User Donation History ---');
    const myDonRes = await fetch(`${BASE_URL}/api/ledger/my-donations`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const myDonData = await myDonRes.json();
    assert(myDonRes.status === 200, 'GET /api/ledger/my-donations returns HTTP 200');
    assert(myDonData.data.some((d) => d._id === upiDonationId), 'My Donations includes PhonePe UPI donation');
    assert(myDonData.data.some((d) => d._id === cardDonationId), 'My Donations includes SBI Credit Card donation');
    assert(myDonData.data.some((d) => d._id === nbDonationId), 'My Donations includes Canara Bank Net Banking donation');

    // 7. Verify Admin Ledger Integration
    console.log('\n--- 7. Verifying Admin Ledger Integration ---');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@petrescue.org', password: 'admin123' }),
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.token;

    const adminDonRes = await fetch(`${BASE_URL}/api/ledger/donations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminDonData = await adminDonRes.json();
    assert(adminDonRes.status === 200, 'Admin can access GET /api/ledger/donations');
    assert(adminDonData.data.some((d) => d._id === upiDonationId), 'Admin donations list includes PhonePe UPI donation');
    assert(adminDonData.data.some((d) => d._id === cardDonationId), 'Admin donations list includes SBI Credit Card donation');
    assert(adminDonData.data.some((d) => d._id === nbDonationId), 'Admin donations list includes Canara Bank donation');

    // 8. Verify Financial Calculations: Failed donation is excluded from Total Donations
    console.log('\n--- 8. Verifying Ledger Financial Totals ---');
    const ledgerRes = await fetch(`${BASE_URL}/api/ledger`);
    const ledgerData = await ledgerRes.json();
    const summary = ledgerData.data.summary;

    // Original base was 200; +250 + 500 + 150 = +900 => total should be 1100 (failed 800 excluded!)
    assert(
      summary.totalDonations === 200 + 250 + 500 + 150,
      `Total donations strictly reflects verified Completed payments (₹${summary.totalDonations}) and EXCLUDES failed payment`
    );
    assert(
      summary.balance === summary.totalDonations - summary.totalExpenses,
      `Balance strictly equals totalDonations (${summary.totalDonations}) - totalExpenses (${summary.totalExpenses})`
    );

    // 9. Clean up test records
    console.log('\n--- 9. Cleaning Up Temporary Test Records ---');
    import('mongoose').then(async (m) => {
      await m.default.connect('mongodb://127.0.0.1:27017/pet_rescue_db');
      await m.default.connection.db.collection('donations').deleteMany({
        _id: { $in: [
          new m.default.Types.ObjectId(upiDonationId),
          new m.default.Types.ObjectId(cardDonationId),
          new m.default.Types.ObjectId(nbDonationId),
          new m.default.Types.ObjectId(failDonationId),
        ]},
      });
      console.log('  Cleaned up 4 test records, restoring original genuine donation state.');
      await m.default.disconnect();
    });
  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  }

  console.log('\n========================================');
  console.log(`TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('========================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPaymentGatewayTests();
