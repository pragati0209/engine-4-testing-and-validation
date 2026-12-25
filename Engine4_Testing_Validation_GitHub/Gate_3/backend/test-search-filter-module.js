const BASE_URL = 'http://localhost:5000/api/animals';

async function req(url) {
  const res = await fetch(url);
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

async function runTestSuite() {
  console.log('=== TEST SUITE: ANIMAL SEARCH & FILTERING MODULE ===');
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
    // 1. Search by animal name
    const searchSheru = await req(`${BASE_URL}?search=Sheru`);
    assert(
      searchSheru.ok && searchSheru.data.count >= 1 && searchSheru.data.data.some(a => a.name === 'Sheru'),
      `Test 1.1: Search by name 'Sheru' found ${searchSheru.data.count} record(s)`
    );

    const searchMimi = await req(`${BASE_URL}?search=Mimi`);
    assert(
      searchMimi.ok && searchMimi.data.count >= 1 && searchMimi.data.data.some(a => a.name.includes('Mimi')),
      `Test 1.2: Search by name 'Mimi' found ${searchMimi.data.count} record(s)`
    );

    // Search by breed
    const searchBreed = await req(`${BASE_URL}?search=Pariah`);
    assert(
      searchBreed.ok && searchBreed.data.count >= 4,
      `Test 1.3: Search by breed 'Pariah' found ${searchBreed.data.count} dogs`
    );

    // Search by location
    const searchLoc = await req(`${BASE_URL}?search=Kengeri`);
    assert(
      searchLoc.ok && searchLoc.data.count >= 3,
      `Test 1.4: Search by location 'Kengeri' found ${searchLoc.data.count} animals`
    );

    // 2. Filter by category
    const filterDogs = await req(`${BASE_URL}?category=Dog`);
    assert(
      filterDogs.ok && filterDogs.data.count === 7 && filterDogs.data.data.every(a => a.category === 'Dog'),
      `Test 2.1: Filter by category 'Dog' returned exactly ${filterDogs.data.count} dogs`
    );

    const filterCats = await req(`${BASE_URL}?category=Cat`);
    assert(
      filterCats.ok && filterCats.data.count === 6 && filterCats.data.data.every(a => a.category === 'Cat'),
      `Test 2.2: Filter by category 'Cat' returned exactly ${filterCats.data.count} cats`
    );

    const filterCows = await req(`${BASE_URL}?category=Cow`);
    assert(
      filterCows.ok && filterCows.data.count === 6 && filterCows.data.data.every(a => a.category === 'Cow'),
      `Test 2.3: Filter by category 'Cow' returned exactly ${filterCows.data.count} cows`
    );

    // 3. Filter by gender
    const filterMale = await req(`${BASE_URL}?gender=Male`);
    assert(
      filterMale.ok && filterMale.data.count === 8 && filterMale.data.data.every(a => a.gender === 'Male'),
      `Test 3.1: Filter by gender 'Male' returned exactly ${filterMale.data.count} male animals`
    );

    const filterFemale = await req(`${BASE_URL}?gender=Female`);
    assert(
      filterFemale.ok && filterFemale.data.count === 11 && filterFemale.data.data.every(a => a.gender === 'Female'),
      `Test 3.2: Filter by gender 'Female' returned exactly ${filterFemale.data.count} female animals`
    );

    // 4. Filter by status
    const filterRescued = await req(`${BASE_URL}?status=Rescued`);
    assert(
      filterRescued.ok && filterRescued.data.count === 18,
      `Test 4.1: Filter by status 'Rescued' returned ${filterRescued.data.count} rescued animals`
    );

    const filterAvailable = await req(`${BASE_URL}?status=Available%20for%20Adoption`);
    assert(
      filterAvailable.ok && filterAvailable.data.count === 12,
      `Test 4.2: Filter by status 'Available for Adoption' returned ${filterAvailable.data.count} animals`
    );

    const filterReported = await req(`${BASE_URL}?status=Reported`);
    assert(
      filterReported.ok && filterReported.data.count === 4,
      `Test 4.3: Filter by status 'Reported' returned ${filterReported.data.count} reported animals`
    );

    const filterTreatment = await req(`${BASE_URL}?status=Under%20Treatment`);
    assert(
      filterTreatment.ok && filterTreatment.data.count >= 2,
      `Test 4.4: Filter by status 'Under Treatment' returned ${filterTreatment.data.count} animals`
    );

    // 5. Apply multiple filters together
    const comboDogMaleRescued = await req(`${BASE_URL}?category=Dog&gender=Male&status=Rescued`);
    assert(
      comboDogMaleRescued.ok && comboDogMaleRescued.data.count === 5 && comboDogMaleRescued.data.data.every(a => a.category === 'Dog' && a.gender === 'Male'),
      `Test 5.1: Combined filter 'Dog + Male + Rescued' returned exactly ${comboDogMaleRescued.data.count} matches`
    );

    const comboCatFemaleAvailable = await req(`${BASE_URL}?category=Cat&gender=Female&status=Available%20for%20Adoption`);
    assert(
      comboCatFemaleAvailable.ok && comboCatFemaleAvailable.data.count === 4 && comboCatFemaleAvailable.data.data.every(a => a.category === 'Cat' && a.gender === 'Female'),
      `Test 5.2: Combined filter 'Cat + Female + Available' returned exactly ${comboCatFemaleAvailable.data.count} matches`
    );

    const comboCowShelter = await req(`${BASE_URL}?category=Cow&status=In%20Shelter`);
    assert(
      comboCowShelter.ok && comboCowShelter.data.count === 6 && comboCowShelter.data.data.every(a => a.category === 'Cow'),
      `Test 5.3: Combined filter 'Cow + In Shelter' returned exactly ${comboCowShelter.data.count} matches`
    );

    // Filter with Health Condition & Location
    const comboHealthyKengeri = await req(`${BASE_URL}?health_condition=Healthy&location=Kengeri`);
    assert(
      comboHealthyKengeri.ok && comboHealthyKengeri.data.count >= 2,
      `Test 5.4: Combined filter 'Healthy + Location Kengeri' returned ${comboHealthyKengeri.data.count} matches`
    );

    // 6. Clear all filters (Returns complete database count)
    const allAnimals = await req(`${BASE_URL}`);
    assert(
      allAnimals.ok && allAnimals.data.count === 19,
      `Test 6: Clear all filters returned all ${allAnimals.data.count} animals in MongoDB pet_rescue_db`
    );

    // 7. Open the correct animal details
    const sampleAnimal = allAnimals.data.data[0];
    const detailsRes = await req(`${BASE_URL}/${sampleAnimal._id}`);
    assert(
      detailsRes.ok && detailsRes.data.data._id === sampleAnimal._id && detailsRes.data.data.name === sampleAnimal.name,
      `Test 7.1: Successfully retrieved full profile details for ${sampleAnimal.name} (ID: ${sampleAnimal._id})`
    );

    // Check cow adoption constraint: Cows must have adoption_eligibility as 'Shelter & Rehabilitation'
    const lakshmiCow = allAnimals.data.data.find(a => a.name.includes('Lakshmi'));
    assert(
      lakshmiCow && lakshmiCow.category === 'Cow' && lakshmiCow.adoption_eligibility.includes('Shelter'),
      `Test 7.2: Verified Desi Cow ${lakshmiCow?.name} is designated for '${lakshmiCow?.adoption_eligibility}', not normal household adoption`
    );

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n=== RESULTS: ${passCount} PASSED, ${failCount} FAILED ===`);
  }
}

runTestSuite();
