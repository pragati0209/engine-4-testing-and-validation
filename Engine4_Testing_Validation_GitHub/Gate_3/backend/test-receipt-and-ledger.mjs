import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:5000';

async function runTests() {
  console.log('====================================================');
  console.log('RUNNING DONATIONS & EXPENSES CORRECTION TEST SUITE');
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
    // 1. Check API health & live ledger data
    console.log('\n--- 1. Testing Live Ledger Dynamic Calculations ---');
    const ledgerRes = await fetch(`${BASE_URL}/api/ledger`);
    const ledgerData = await ledgerRes.json();

    assert(ledgerRes.status === 200, 'GET /api/ledger returns HTTP 200');
    assert(ledgerData.success === true, 'Ledger response success is true');
    assert(ledgerData.data && ledgerData.data.summary, 'Ledger data contains summary object');

    const summary = ledgerData.data.summary;
    console.log('Current Database Financial Summary:');
    console.log(`  Total Donations: ₹${summary.totalDonations}`);
    console.log(`  Total Expenses: ₹${summary.totalExpenses}`);
    console.log(`  Remaining Balance: ₹${summary.balance}`);
    console.log(`  Successful Donations: ${summary.successfulDonationsCount}`);
    console.log(`  Verified Expenses: ${summary.totalExpensesCount}`);

    // Verify mathematical integrity: Balance === totalDonations - totalExpenses
    assert(
      summary.balance === summary.totalDonations - summary.totalExpenses,
      `Balance (${summary.balance}) strictly equals Total Donations (${summary.totalDonations}) - Total Expenses (${summary.totalExpenses})`
    );

    // 2. Admin Authentication
    console.log('\n--- 2. Testing Admin Authentication for Expense Management ---');
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@petrescue.org', password: 'admin123' }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200 && loginData.token, 'Admin login succeeded and received JWT token');
    const adminToken = loginData.token;

    // 3. Test Invalid Receipt Formats (Server-Side Validation)
    console.log('\n--- 3. Testing Backend Validation for Receipt Upload ---');
    const invalidFormatRes = await fetch(`${BASE_URL}/api/ledger/expense`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Invalid Format Test',
        category: 'Animal Food',
        amount: 500,
        description: 'Testing invalid format rejection',
        receipt_image: 'data:application/pdf;base64,JVBERi0xLjQKJeLjz9MK...',
      }),
    });
    const invalidFormatData = await invalidFormatRes.json();
    assert(
      invalidFormatRes.status === 400,
      `Rejects non-image format with HTTP 400 (Status: ${invalidFormatRes.status})`
    );
    assert(
      invalidFormatData.message && invalidFormatData.message.includes('Allowed formats'),
      `Returns clear error message: "${invalidFormatData.message}"`
    );

    // 4. Test Valid Receipt Upload (PNG Image)
    console.log('\n--- 4. Testing Expense Creation with Receipt Image Upload ---');
    // 1x1 transparent PNG base64
    const samplePngBase64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const createExpRes = await fetch(`${BASE_URL}/api/ledger/expense`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Emergency Medical Supplies & Antibiotics',
        category: 'Medical Treatment',
        amount: 850,
        date: new Date().toISOString().split('T')[0],
        description: 'Antibiotics and surgical dressings for rescued stray pup at central clinic',
        receipt_image: samplePngBase64,
        notes: 'Invoice #MED-2026-904',
      }),
    });
    const createExpData = await createExpRes.json();

    assert(createExpRes.status === 201, `Expense created with HTTP 201 (Status: ${createExpRes.status})`);
    assert(createExpData.success === true, 'Expense response success is true');
    assert(createExpData.data && createExpData.data.receipt_url, 'Created expense contains receipt_url');

    const createdExpense = createExpData.data;
    const receiptPath = createdExpense.receipt_url;
    console.log(`  Uploaded Receipt Path in MongoDB: ${receiptPath}`);
    assert(
      receiptPath.startsWith('/uploads/receipts/receipt_') && receiptPath.endsWith('.png'),
      `Receipt URL has secure format: ${receiptPath}`
    );

    // Verify physical file was written to disk
    const diskPath = path.resolve(`c:/miniproject/backend${receiptPath}`);
    const fileExistsOnDisk = fs.existsSync(diskPath);
    assert(fileExistsOnDisk, `Receipt file physically exists on server disk at ${diskPath}`);

    // 5. Test Inspect Expense Details
    console.log('\n--- 5. Testing Expense Retrieval with Receipt ---');
    const getExpRes = await fetch(`${BASE_URL}/api/ledger/expense/${createdExpense._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const getExpData = await getExpRes.json();
    assert(getExpRes.status === 200, 'GET /api/ledger/expense/:id returns HTTP 200');
    assert(getExpData.data.receipt_url === receiptPath, 'Retrieved expense has matching receipt_url');

    // 6. Test Updating Expense Receipt Image
    console.log('\n--- 6. Testing Expense Update with New Receipt (JPG) ---');
    // 1x1 white JPG base64
    const sampleJpgBase64 =
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

    const updateExpRes = await fetch(`${BASE_URL}/api/ledger/expense/${createdExpense._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Emergency Medical Supplies & Antibiotics (Updated Bill)',
        amount: 950,
        receipt_image: sampleJpgBase64,
      }),
    });
    const updateExpData = await updateExpRes.json();
    assert(updateExpRes.status === 200, 'PUT /api/ledger/expense/:id returns HTTP 200');
    assert(
      updateExpData.data.receipt_url.endsWith('.jpg'),
      `Updated expense receipt_url updated to new JPG format: ${updateExpData.data.receipt_url}`
    );
    assert(updateExpData.data.amount === 950, 'Updated expense amount is ₹950');

    // 7. Verify Ledger Reflects the New Expense
    console.log('\n--- 7. Verifying Dynamic Ledger Totals After Expense ---');
    const updatedLedgerRes = await fetch(`${BASE_URL}/api/ledger`);
    const updatedLedgerData = await updatedLedgerRes.json();
    const updatedSummary = updatedLedgerData.data.summary;

    assert(
      updatedSummary.totalExpenses === summary.totalExpenses + 950,
      `Total expenses dynamically updated by +₹950 (Old: ₹${summary.totalExpenses}, New: ₹${updatedSummary.totalExpenses})`
    );
    assert(
      updatedSummary.balance === updatedSummary.totalDonations - updatedSummary.totalExpenses,
      `Updated balance dynamically recalculates: ₹${updatedSummary.balance}`
    );

    // 8. Clean up test record to preserve genuine user records intact
    console.log('\n--- 8. Cleaning Up Temporary Test Expense ---');
    const deleteRes = await fetch(`${BASE_URL}/api/ledger/expense/${createdExpense._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(deleteRes.status === 200, 'Test expense deleted successfully, preserving genuine DB state');

    // Clean up temporary disk files
    try {
      if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
      const updatedDiskPath = path.resolve(`c:/miniproject/backend${updateExpData.data.receipt_url}`);
      if (fs.existsSync(updatedDiskPath)) fs.unlinkSync(updatedDiskPath);
    } catch (_) {}

    // Final Ledger check
    const finalLedgerRes = await fetch(`${BASE_URL}/api/ledger`);
    const finalLedgerData = await finalLedgerRes.json();
    assert(
      finalLedgerData.data.summary.totalExpenses === summary.totalExpenses,
      `Ledger cleanly restored to original genuine total expenses: ₹${summary.totalExpenses}`
    );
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

runTests();
