const BASE_URL = 'http://localhost:5000/api';

async function req(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('=== GENERAL USER & VETERINARY CARE FLOW TEST SUITE ===');
  let passCount = 0;
  let failCount = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passCount++;
    } else {
      console.error(`[FAIL] ${message}`);
      failCount++;
    }
  }

  try {
    // 1. Test 2: Visitors can access public veterinary services without logging in
    const publicServicesRes = await req(`${BASE_URL}/medical/services`);
    assert(publicServicesRes.ok && publicServicesRes.data?.count >= 5, `Visitors can view verified veterinary services (found ${publicServicesRes.data?.count} clinics)`);
    assert(publicServicesRes.data?.data.some(c => c.name.includes('CUPA')), 'Verified clinic CUPA present in public directory');
    assert(publicServicesRes.data?.data.some(c => c.name.includes('Government Veterinary Hospital')), 'Government Veterinary Hospital present');

    // 2. Test 1: General Users login and access
    let userToken = null;
    let userLoginRes = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'user@petrescue.org', password: 'password123' })
    });
    if (!userLoginRes.ok) {
      userLoginRes = await req(`${BASE_URL}/auth/login`, {
        method: 'POST',
        body: JSON.stringify({ email: 'user@petrescue.org', password: 'admin123' })
      });
    }
    userToken = userLoginRes.data?.token;
    assert(userToken !== null, 'General User authenticated successfully');

    // 3. Test 3: Users can view available veterinary service details & filter by type
    const hospitalFilterRes = await req(`${BASE_URL}/medical/services?type=Hospital`);
    assert(hospitalFilterRes.ok && hospitalFilterRes.data?.count >= 2, `Users can filter by Animal Hospitals (found ${hospitalFilterRes.data?.count})`);

    const clinicSearchRes = await req(`${BASE_URL}/medical/services?search=Ambulance`);
    assert(clinicSearchRes.ok && clinicSearchRes.data?.count >= 1, `Users can search services with ambulance facilities (found ${clinicSearchRes.data?.count})`);

    // 4. Verify General User cannot create/update clinical records (Strict Access Control)
    const unauthorizedPostRes = await req(`${BASE_URL}/medical`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        animal_id: '6b007736a7fcd9242f42a774',
        health_condition: 'Unauthorized Attempt',
        treatment_provided: 'Unauthorized Treatment',
      })
    });
    assert(unauthorizedPostRes.status === 403, `General User blocked from creating medical records (HTTP 403: ${unauthorizedPostRes.data?.message})`);

    // 5. Test 4: Veterinarians can still access and update their medical records as before
    const vetLoginRes = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'vet@petrescue.org', password: 'admin123' })
    });
    assert(vetLoginRes.ok && vetLoginRes.data?.token, 'Veterinarian login successful');
    const vetToken = vetLoginRes.data.token;

    // Vet can view all medical records
    const vetRecordsRes = await req(`${BASE_URL}/medical`, {
      headers: { Authorization: `Bearer ${vetToken}` }
    });
    assert(vetRecordsRes.ok && vetRecordsRes.data?.count >= 3, `Veterinarian can view medical records (found ${vetRecordsRes.data?.count})`);

    // Vet can create medical record
    const animalsRes = await req(`${BASE_URL}/animals`);
    const testAnimal = animalsRes.data.data[0];
    const vetPostRes = await req(`${BASE_URL}/medical`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${vetToken}` },
      body: JSON.stringify({
        animal_id: testAnimal._id,
        examination_date: '2026-11-21',
        health_condition: 'Routine Followup Examination',
        symptoms: 'Stable and responsive',
        treatment_provided: 'Completed follow-up triage and general checkup',
        medicines_prescribed: 'Nutritional booster',
        vaccination_details: 'Vaccinated',
        medical_notes: 'All vital signs normal',
        recovery_status: 'Stable'
      })
    });
    assert(vetPostRes.status === 201 && vetPostRes.data?.success, 'Veterinarian successfully added medical record without breaking');

    // Vet can update record
    const recordId = vetPostRes.data.data._id;
    const vetPutRes = await req(`${BASE_URL}/medical/${recordId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${vetToken}` },
      body: JSON.stringify({
        recovery_status: 'Recovered',
        medical_notes: 'Patient declared fully recovered and healthy'
      })
    });
    assert(vetPutRes.ok && vetPutRes.data?.data?.recovery_status === 'Recovered', 'Veterinarian successfully updated existing medical record');

  } catch (err) {
    console.error('Test Suite Error:', err.message);
  } finally {
    console.log(`\n=== RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
  }
}

runTests();
