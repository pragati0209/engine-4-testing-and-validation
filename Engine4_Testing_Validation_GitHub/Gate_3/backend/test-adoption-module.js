const BASE_URL = 'http://localhost:5000/api';

async function testAdoptionModule() {
  console.log('--- STARTING ADOPTION MODULE END-TO-END TESTS ---\n');
  let testsPassed = 0;
  let testsFailed = 0;

  const assert = (condition, description) => {
    if (condition) {
      console.log(`✅ PASS: ${description}`);
      testsPassed++;
    } else {
      console.error(`❌ FAIL: ${description}`);
      testsFailed++;
    }
  };

  try {
    // Test 1: Category Summary API
    console.log('1. Testing /api/animals/categories/summary...');
    const catSummaryRes = await fetch(`${BASE_URL}/animals/categories/summary`).then((r) => r.json());
    assert(catSummaryRes.success === true, 'Category summary returned success');
    assert(catSummaryRes.data.dogs.available >= 5, `Available dogs >= 5 (Found: ${catSummaryRes.data.dogs.available})`);
    assert(catSummaryRes.data.cows.available >= 5, `Available cows >= 5 (Found: ${catSummaryRes.data.cows.available})`);
    assert(catSummaryRes.data.cats.available >= 5, `Available cats >= 5 (Found: ${catSummaryRes.data.cats.available})`);

    // Test 2: Category Galleries (Dogs, Cows, Cats)
    console.log('\n2. Testing Category Galleries...');
    const dogsRes = await fetch(`${BASE_URL}/animals?category=Dog`).then((r) => r.json());
    assert(dogsRes.success === true && dogsRes.data.length >= 6, `Dogs gallery returned ${dogsRes.data.length} records`);

    const cowsRes = await fetch(`${BASE_URL}/animals?category=Cow`).then((r) => r.json());
    assert(cowsRes.success === true && cowsRes.data.length >= 6, `Cows gallery returned ${cowsRes.data.length} records`);

    const catsRes = await fetch(`${BASE_URL}/animals?category=Cat`).then((r) => r.json());
    assert(catsRes.success === true && catsRes.data.length >= 6, `Cats gallery returned ${catsRes.data.length} records`);

    // Verify unique images
    const allImages = [...dogsRes.data, ...cowsRes.data, ...catsRes.data].map((a) => a.image_url);
    const uniqueImages = new Set(allImages);
    assert(allImages.length === uniqueImages.size, `All ${allImages.length} animals have unique, non-repeating image URLs`);

    // Test 3: Animal Details by MongoDB _id
    console.log('\n3. Testing Animal Details by MongoDB ID...');
    const testDog = dogsRes.data[0];
    const detailRes = await fetch(`${BASE_URL}/animals/${testDog._id}`).then((r) => r.json());
    assert(detailRes.success === true, 'Single animal fetched by MongoDB ID');
    assert(detailRes.data.name === testDog.name, `Correct animal name retrieved: ${testDog.name}`);
    assert(!!detailRes.data.medical_history, `Medical history present: ${detailRes.data.medical_history}`);
    assert(!!detailRes.data.rescue_location, `Rescue location present: ${detailRes.data.rescue_location}`);

    // Test 4: Submit Dog Adoption Application
    console.log('\n4. Testing Dog Adoption Application Submission...');
    const testEmail = `adopter_${Date.now()}@example.com`;
    const appPayload = {
      animal_id: testDog._id,
      animal_name: testDog.name,
      animal_category: testDog.category,
      applicant_name: 'Pooja Hegde',
      applicant_email: testEmail,
      applicant_phone: '+91 98450 67890',
      applicant_address: '14th Cross, Malleshwaram',
      city: 'Bengaluru',
      housing_type: 'Independent House',
      previous_pet_ownership: 'Yes',
      adoption_reason: 'We want to provide a loving, caring home for an Indian street dog with our spacious garden.',
      care_pledge_agreed: true,
    };

    const submitRes = await fetch(`${BASE_URL}/adoptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(appPayload),
    }).then((r) => r.json());

    assert(submitRes.success === true, 'Adoption application successfully created');
    assert(!!submitRes.application_ref_id, `Application Ref ID generated: ${submitRes.application_ref_id}`);
    assert(submitRes.application_ref_id.startsWith('APP-DOG-'), 'Ref ID starts with APP-DOG-');
    const createdAppId = submitRes.data._id;

    // Test 5: Duplicate Application Prevention
    console.log('\n5. Testing Duplicate Application Prevention...');
    const dupRes = await fetch(`${BASE_URL}/adoptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(appPayload),
    });
    const dupJson = await dupRes.json();
    assert(dupRes.status === 400, 'Duplicate pending application correctly rejected with HTTP 400');
    assert(
      dupJson.message.includes('already have an active pending application'),
      'Correct duplicate rejection message returned'
    );

    // Test 6: Special Cow Care Application
    console.log('\n6. Testing Special Cow Care Application...');
    const testCow = cowsRes.data[0];
    const cowCarePayload = {
      cow_id: testCow._id,
      cow_name: testCow.name,
      applicant_name: 'Suresh Gowda',
      applicant_email: `cowcare_${Date.now()}@example.com`,
      applicant_phone: '+91 97412 34567',
      applicant_address: 'Nelamangala Highway Gaushala',
      city: 'Bengaluru Rural',
      shelter_or_org_name: 'Sri Krishna Bovine Sanctuary',
      request_type: 'Shelter / Rehabilitation Request',
      support_frequency: 'Monthly Fodder & Medical Care',
      care_reason: 'We operate an accredited Gaushala with 5 acres of green clover pasture and full-time veterinary coverage.',
      care_pledge_agreed: true,
    };

    const cowSubmitRes = await fetch(`${BASE_URL}/adoptions/cow-care`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cowCarePayload),
    }).then((r) => r.json());

    assert(cowSubmitRes.success === true, 'Cow care application created');
    assert(
      cowSubmitRes.application_ref_id.startsWith('COW-CARE-'),
      `Cow Ref ID starts with COW-CARE-: ${cowSubmitRes.application_ref_id}`
    );
    const createdCowAppId = cowSubmitRes.data._id;

    // Test 7: Prevent Household Dog Adoption Form for Cow
    console.log('\n7. Testing Household Adoption Block for Cow...');
    const invalidCowRes = await fetch(`${BASE_URL}/adoptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        animal_name: testCow.name,
        animal_category: 'Cow',
        applicant_name: 'Invalid Test',
        applicant_email: 'invalid@cow.org',
        applicant_phone: '1234567890',
        applicant_address: 'City',
        city: 'City',
        adoption_reason: 'Want a cow as household pet',
      }),
    });
    assert(invalidCowRes.status === 400, 'Cow household adoption rejected with HTTP 400');

    // Test 8: Fetch User Applications & All Applications
    console.log('\n8. Testing Applications Fetching...');
    const myAppsRes = await fetch(`${BASE_URL}/adoptions/my-applications?email=${testEmail}`).then((r) =>
      r.json()
    );
    assert(myAppsRes.success === true && myAppsRes.data.length >= 1, `User personal applications fetched (Found: ${myAppsRes.data.length})`);
    assert(myAppsRes.data[0].animal_name === testDog.name, 'Personal application animal name matches');

    const allAppsRes = await fetch(`${BASE_URL}/adoptions`).then((r) => r.json());
    assert(allAppsRes.success === true && allAppsRes.data.length >= 2, `Admin all applications fetched (Total: ${allAppsRes.data.length})`);

    // Test 9: Admin Approve Application and Animal Status Sync
    console.log('\n9. Testing Admin Application Approval...');
    const approveRes = await fetch(`${BASE_URL}/adoptions/${createdAppId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Approved',
        admin_notes: 'Home verification completed by Vikram Volunteer. Approved.',
      }),
    }).then((r) => r.json());

    assert(approveRes.success === true, 'Application status updated to Approved');
    assert(approveRes.data.application_status === 'Approved', 'Application record reflects Approved status');

    // Verify animal status in DB updated to 'Adopted'
    const updatedAnimalRes = await fetch(`${BASE_URL}/animals/${testDog._id}`).then((r) => r.json());
    assert(
      updatedAnimalRes.data.adoption_eligibility === 'Adopted',
      `Animal eligibility updated to Adopted (Actual: ${updatedAnimalRes.data.adoption_eligibility})`
    );

    // Test 10: Admin Reject Application
    console.log('\n10. Testing Admin Application Rejection...');
    const rejectRes = await fetch(`${BASE_URL}/adoptions/${createdAppId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Rejected',
        admin_notes: 'Applicant withdrew request.',
      }),
    }).then((r) => r.json());

    assert(rejectRes.success === true, 'Application status updated to Rejected');
    assert(rejectRes.data.application_status === 'Rejected', 'Application status reflects Rejected');

    // Test 11: Admin Add New Animal & Delete
    console.log('\n11. Testing Admin Animal Creation & Removal...');
    const newAnimalPayload = {
      name: 'Simba Junior',
      category: 'Cat',
      breed: 'Indian Stray Kitten',
      age: '3 Months',
      gender: 'Male',
      location: 'Koramangala, Bengaluru',
      health_condition: 'Healthy',
      vaccination_status: 'Vaccinated',
      adoption_eligibility: 'Available for Adoption',
      image_url: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=800&q=80',
      description: 'Test kitten created via admin registry test.',
      care_requirements: 'Indoor kitten food.',
    };

    const createAnimalRes = await fetch(`${BASE_URL}/animals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAnimalPayload),
    }).then((r) => r.json());

    assert(createAnimalRes.success === true, 'Admin successfully created new animal');
    const createdAnimalId = createAnimalRes.data._id;

    // Clean up test animal
    const deleteAnimalRes = await fetch(`${BASE_URL}/animals/${createdAnimalId}`, {
      method: 'DELETE',
    }).then((r) => r.json());
    assert(deleteAnimalRes.success === true, 'Admin successfully deleted test animal record');

    // Restore testDog status to 'Available for Adoption'
    await fetch(`${BASE_URL}/animals/${testDog._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adoption_eligibility: 'Available for Adoption' }),
    });

    console.log('\n=============================================');
    console.log(`TOTAL TESTS: ${testsPassed + testsFailed}`);
    console.log(`PASSED: ${testsPassed}`);
    console.log(`FAILED: ${testsFailed}`);
    console.log('=============================================\n');

    process.exit(testsFailed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

testAdoptionModule();
