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
  console.log('=== VETERINARY & MEDICAL RECORDS API TEST SUITE ===');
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
    // 1. Authenticate Veterinarian
    const vetLoginRes = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: 'vet@petrescue.org',
        password: 'admin123',
      }),
    });
    assert(vetLoginRes.ok && vetLoginRes.data.token, 'Veterinarian login successful');
    const vetToken = vetLoginRes.data.token;
    const vetUser = vetLoginRes.data.user;
    assert(vetUser.role === 'Veterinarian', 'Veterinarian role verified');

    // 2. Authenticate Admin
    const adminLoginRes = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@petrescue.org',
        password: 'admin123',
      }),
    });
    assert(adminLoginRes.ok && adminLoginRes.data.token, 'Admin login successful');
    const adminToken = adminLoginRes.data.token;

    // 3. Authenticate General User
    let userToken = null;
    let userLoginRes = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: 'user@petrescue.org',
        password: 'password123',
      }),
    });
    if (!userLoginRes.ok) {
      userLoginRes = await req(`${BASE_URL}/auth/login`, {
        method: 'POST',
        body: JSON.stringify({
          email: 'user@petrescue.org',
          password: 'admin123',
        }),
      });
    }
    userToken = userLoginRes.data?.token;
    assert(userToken !== null, 'General User login successful');

    // 4. Test 1: Veterinarian can view animal records
    const animalsRes = await req(`${BASE_URL}/animals`);
    assert(animalsRes.ok && animalsRes.data.count >= 19, `Veterinarian can view animals list (found ${animalsRes.data.count})`);
    const testAnimal = animalsRes.data.data.find(a => a.name.includes('Bruno')) || animalsRes.data.data[0];
    assert(testAnimal && testAnimal._id, `Selected test animal: ${testAnimal.name} (${testAnimal._id})`);

    // 5. Test 4: Previously saved medical records can be viewed by Veterinarian
    const vetRecordsRes = await req(`${BASE_URL}/medical`, {
      headers: { Authorization: `Bearer ${vetToken}` },
    });
    assert(vetRecordsRes.ok && vetRecordsRes.data.count >= 3, `Veterinarian can view existing medical records (found ${vetRecordsRes.data.count})`);

    // Admin can also view medical records
    const adminRecordsRes = await req(`${BASE_URL}/medical`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminRecordsRes.ok && adminRecordsRes.data.count >= 3, `Admin can view medical records (found ${adminRecordsRes.data.count})`);

    // 6. Test 2 & 3: Veterinarian can add medical information and save in MongoDB
    const newRecordPayload = {
      animal_id: testAnimal._id,
      examination_date: '2026-11-21',
      health_condition: 'Fracture Splint Healed & Post-Op Physical Therapy',
      symptoms: 'Mild stiffness in right forelimb during brisk movement.',
      treatment_provided: 'Completed radiograph assessment. Replaced orthopedic splint with light supportive wrap. Administered pain relief injection.',
      medicines_prescribed: 'Meloxicam 0.1mg/kg OD x 3 days, Calcium Booster syrup 5ml BD',
      vaccination_details: 'Core DHLPP Booster administered',
      medical_notes: 'Patient shows great appetite and friendly temperament. Recheck scheduled in 7 days.',
      recovery_status: 'Under Treatment',
    };

    const createRecordRes = await req(`${BASE_URL}/medical`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${vetToken}` },
      body: JSON.stringify(newRecordPayload),
    });
    console.log('CREATE RES:', createRecordRes.status, createRecordRes.data);
    assert(createRecordRes.status === 201 && createRecordRes.data?.success, 'Veterinarian successfully created new medical record');
    const createdRecord = createRecordRes.data?.data;
    assert(createdRecord.animal_id._id === testAnimal._id || createdRecord.animal_id === testAnimal._id, 'Medical record associated with correct animal ID');
    assert(createdRecord.veterinarian_id._id === vetUser.id || createdRecord.veterinarian_id === vetUser.id, 'Medical record associated with correct veterinarian ID');
    assert(createdRecord.treatment_provided === newRecordPayload.treatment_provided, 'Treatment provided details saved accurately in MongoDB');
    assert(createdRecord.medicines_prescribed === newRecordPayload.medicines_prescribed, 'Medicines prescribed saved accurately in MongoDB');

    // 7. Test: Veterinarian can update medical record
    const updatePayload = {
      health_condition: 'Fracture Fully Consolidated - Recovered',
      recovery_status: 'Recovered',
      medical_notes: 'All radiographic signs indicate full union. Cleared for normal activity.',
    };
    const updateRes = await req(`${BASE_URL}/medical/${createdRecord._id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${vetToken}` },
      body: JSON.stringify(updatePayload),
    });
    assert(updateRes.ok && updateRes.data.data.recovery_status === 'Recovered', 'Veterinarian successfully updated medical record');

    // 8. Test 5: Unauthorized users cannot add or update medical records
    // Case A: General User tries to POST a medical record -> Expect 403 Forbidden
    const userPostRes = await req(`${BASE_URL}/medical`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify(newRecordPayload),
    });
    assert(userPostRes.status === 403, `General User blocked from creating medical record (HTTP ${userPostRes.status}: ${userPostRes.data?.message})`);

    // Case B: General User tries to PUT a medical record -> Expect 403 Forbidden
    const userPutRes = await req(`${BASE_URL}/medical/${createdRecord._id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify(updatePayload),
    });
    assert(userPutRes.status === 403, `General User blocked from updating medical record (HTTP ${userPutRes.status}: ${userPutRes.data?.message})`);

    // Case C: Unauthenticated request -> Expect 401 Unauthorized
    const unauthRes = await req(`${BASE_URL}/medical`, {
      method: 'POST',
      body: JSON.stringify(newRecordPayload),
    });
    assert(unauthRes.status === 401, `Unauthenticated request blocked (HTTP ${unauthRes.status}: ${unauthRes.data?.message})`);

    // Case D: Admin tries to POST a medical record -> Expect 403 Forbidden (Only Veterinarians can add/update records per AC A6)
    const adminPostRes = await req(`${BASE_URL}/medical`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(newRecordPayload),
    });
    assert(adminPostRes.status === 403, `Admin blocked from adding clinical medical records (HTTP ${adminPostRes.status}: ${adminPostRes.data?.message})`);

  } catch (err) {
    console.error('Test Suite Error:', err.message);
  } finally {
    console.log(`\n=== RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
  }
}

runTests();
