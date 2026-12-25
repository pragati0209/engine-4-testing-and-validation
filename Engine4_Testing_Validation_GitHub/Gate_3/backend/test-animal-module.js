// Automated Verification Test Script for Module 5: Animal Management
// Uses native Node 18+ fetch API

async function runTests() {
  console.log('🧪 Starting Animal Management Module (Module 5) Verification...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 1. Check stats endpoint
    const statsRes = await fetch('http://localhost:5000/api/animals/stats');
    const statsData = await statsRes.json();
    assert(statsRes.status === 200 && statsData.success, 'GET /api/animals/stats responds successfully');
    assert(typeof statsData.data.total === 'number' && typeof statsData.data.available === 'number', `Stats metrics present: total=${statsData.data.total}, available=${statsData.data.available}, under_treatment=${statsData.data.under_treatment}, rescued=${statsData.data.rescued}, adopted=${statsData.data.adopted}`);

    const initialTotal = statsData.data.total;

    // 2. Validation: Reject animal without name or invalid category
    const failRes1 = await fetch('http://localhost:5000/api/animals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'Dog', breed: 'Indie' }),
    });
    const failData1 = await failRes1.json();
    assert(failRes1.status === 400 && !failData1.success, 'Validation rejects animal missing name');

    const failRes2 = await fetch('http://localhost:5000/api/animals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Chintu', category: 'Dinosaur' }),
    });
    const failData2 = await failRes2.json();
    assert(failRes2.status === 400 && !failData2.success, 'Validation rejects invalid animal category');

    // 3. Add New Animal (Dog - Household Adoption)
    const newDogPayload = {
      name: 'Sheru',
      category: 'Dog',
      breed: 'Indian Indie Pariah',
      age: '1.5 Years',
      gender: 'Male',
      location: 'Koramangala Shelter Block B',
      health_condition: 'Healthy, Active & Dewormed',
      vaccination_status: 'Vaccinated',
      status: 'Available for Adoption',
      rescue_status: 'Rescued',
      adoption_eligibility: 'Available for Adoption',
      image_url: '/assets/images/pet_rocky.jpg',
      description: 'Energetic and playful indie dog who loves running in the yard and is great with humans.',
      care_requirements: 'Daily walks, high-protein diet, loving family environment.',
      rescue_date: '2026-11-01',
      rescue_location: 'Koramangala 4th Block',
      medical_history: 'Treated for minor dehydration upon intake; fully recovered and vaccinated.',
      behavior_notes: 'Affectionate, knows basic leash manners, eager to please.',
    };

    const addDogRes = await fetch('http://localhost:5000/api/animals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newDogPayload),
    });
    const addDogData = await addDogRes.json();
    assert(addDogRes.status === 201 && addDogData.success, `Successfully added new animal: ${addDogData.data?.name} (ID: ${addDogData.data?._id})`);
    const createdDogId = addDogData.data._id;

    // 4. Test Animal Welfare Rule: Cow routed to Gaushala Shelter / Sponsorship
    const newCowPayload = {
      name: 'Kamadhenu',
      category: 'Cow',
      breed: 'Gir Desi Cow',
      age: '3 Years',
      gender: 'Female',
      location: 'Bannerghatta Gaushala Sanctuary',
      health_condition: 'Healthy & Peaceful',
      vaccination_status: 'Vaccinated',
      status: 'Available for Adoption', // Should automatically be routed to In Shelter
      adoption_eligibility: 'Available for Adoption', // Should automatically be routed to Shelter & Rehabilitation
      image_url: '/assets/images/pet_lakshmi.jpg',
      description: 'Calm indigenous Gir cow rescued from highway traffic, thrives in herd environment.',
      rescue_location: 'Tumkur Road Exit',
    };

    const addCowRes = await fetch('http://localhost:5000/api/animals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCowPayload),
    });
    const addCowData = await addCowRes.json();
    assert(addCowRes.status === 201 && addCowData.success, 'Successfully added Cow record');
    assert(
      addCowData.data.adoption_eligibility === 'Shelter & Rehabilitation' &&
      addCowData.data.status === 'In Shelter',
      `Animal Welfare Rule enforced: Cow routed to '${addCowData.data.adoption_eligibility}' and status '${addCowData.data.status}'`
    );
    const createdCowId = addCowData.data._id;

    // 5. Verify Newly Added Animals appear in Search & List
    const listRes = await fetch(`http://localhost:5000/api/animals?search=Sheru`);
    const listData = await listRes.json();
    assert(listData.success && listData.data.some(a => a._id === createdDogId), 'Newly added animal Sheru found via search query');

    // 6. Edit Animal (Update details, medical info, photo, and status)
    const editPayload = {
      name: 'Sheru The Brave',
      health_condition: 'Under Treatment',
      status: 'Under Treatment',
      adoption_eligibility: 'Under Treatment',
      medical_history: 'Scheduled for booster rabies shot and dental cleanup.',
      image_url: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80',
    };

    const editRes = await fetch(`http://localhost:5000/api/animals/${createdDogId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editPayload),
    });
    const editData = await editRes.json();
    assert(editRes.status === 200 && editData.success, 'PUT /api/animals/:id successfully updated animal');
    assert(editData.data.name === 'Sheru The Brave', `Animal name updated to '${editData.data.name}'`);
    assert(editData.data.status === 'Under Treatment', `Status updated to '${editData.data.status}'`);
    assert(editData.data.image_url.includes('unsplash'), 'Photograph successfully updated');

    // 7. Verify stats incremented Under Treatment count
    const statsAfterEditRes = await fetch('http://localhost:5000/api/animals/stats');
    const statsAfterEdit = await statsAfterEditRes.json();
    assert(statsAfterEdit.data.under_treatment >= 1, `Under treatment metric reflected in stats: ${statsAfterEdit.data.under_treatment}`);

    // 8. Delete / Archive Animal (Safe archival preserving historical audit trail)
    const deleteRes = await fetch(`http://localhost:5000/api/animals/${createdDogId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Shelter audit archiving verification' }),
    });
    const deleteData = await deleteRes.json();
    assert(deleteRes.status === 200 && deleteData.success, 'DELETE /api/animals/:id responded successfully');
    assert(deleteData.action === 'archived', 'Animal safely archived instead of hard-deleted');

    // 9. Verify archived animal is excluded from standard list
    const listAfterArchive = await fetch(`http://localhost:5000/api/animals?search=Sheru`);
    const listAfterArchiveData = await listAfterArchive.json();
    assert(!listAfterArchiveData.data.some(a => a._id === createdDogId), 'Archived animal is automatically excluded from default list');

    // 10. Verify archived animal is retrieved when includeArchived=true
    const listWithArchived = await fetch(`http://localhost:5000/api/animals?includeArchived=true&search=Sheru`);
    const listWithArchivedData = await listWithArchived.json();
    assert(listWithArchivedData.data.some(a => a._id === createdDogId), 'Archived animal is retrieved when includeArchived=true');

    // 11. Restore Archived Animal
    const restoreRes = await fetch(`http://localhost:5000/api/animals/${createdDogId}/restore`, {
      method: 'PATCH',
    });
    const restoreData = await restoreRes.json();
    assert(restoreRes.status === 200 && restoreData.success, 'PATCH /api/animals/:id/restore successfully restored animal');
    assert(restoreData.data.is_archived === false, 'Animal is_archived set back to false');

    // 12. Clean up test records (hard delete Kamadhenu & Sheru)
    await fetch(`http://localhost:5000/api/animals/${createdDogId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hard: true }),
    });
    await fetch(`http://localhost:5000/api/animals/${createdCowId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hard: true }),
    });
    console.log('🧹 Cleaned up temporary test animals.');

    // 13. Dashboard stats validation
    const dashRes = await fetch('http://localhost:5000/api/dashboard');
    const dashData = await dashRes.json();
    assert(dashRes.status === 200 && dashData.success, 'GET /api/dashboard responds successfully');
    assert(dashData.data.stats.totalAnimals === initialTotal, `Dashboard stats match actual database count (${initialTotal})`);

    console.log(`\n========================================`);
    console.log(`Test Summary: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal error during test execution:', err);
    process.exit(1);
  }
}

runTests();
