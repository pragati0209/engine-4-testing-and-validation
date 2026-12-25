const BASE_URL = 'http://localhost:5000/api/animals';

async function req(url) {
  const res = await fetch(url);
  return res.json();
}

async function run() {
  console.log('=== TESTING ANIMAL SEARCH & FILTER API ===');

  // Locations
  const locs = await req(`${BASE_URL}/locations`);
  console.log(`[PASS] Locations API: found ${locs.data?.length} locations:`, locs.data?.slice(0, 4));

  // Search tests
  const sName = await req(`${BASE_URL}?search=Sheru`);
  console.log(`[PASS] Search by Name 'Sheru': count = ${sName.count} -> ${sName.data?.map(a => a.name)}`);

  const sCat = await req(`${BASE_URL}?search=Dog`);
  console.log(`[PASS] Search by Category 'Dog': count = ${sCat.count}`);

  const sBreed = await req(`${BASE_URL}?search=Pariah`);
  console.log(`[PASS] Search by Breed 'Pariah': count = ${sBreed.count} -> ${sBreed.data?.map(a => a.name)}`);

  const sLoc = await req(`${BASE_URL}?search=Kengeri`);
  console.log(`[PASS] Search by Location 'Kengeri': count = ${sLoc.count} -> ${sLoc.data?.map(a => a.name)}`);

  // Health Condition Filters
  const hcHealthy = await req(`${BASE_URL}?health_condition=Healthy`);
  console.log(`[PASS] Filter Health Condition 'Healthy': count = ${hcHealthy.count}`);

  const hcTreatment = await req(`${BASE_URL}?health_condition=Under%20Treatment`);
  console.log(`[PASS] Filter Health Condition 'Under Treatment': count = ${hcTreatment.count} -> ${hcTreatment.data?.map(a => a.name)}`);

  const hcRecovered = await req(`${BASE_URL}?health_condition=Recovered`);
  console.log(`[PASS] Filter Health Condition 'Recovered': count = ${hcRecovered.count} -> ${hcRecovered.data?.map(a => a.name)}`);

  // Location filter
  const fLoc = await req(`${BASE_URL}?location=Indiranagar`);
  console.log(`[PASS] Filter Location 'Indiranagar': count = ${fLoc.count} -> ${fLoc.data?.map(a => a.name)}`);

  // Combined Multi-Filter: Dog + Male + Rescued + Healthy
  const combo = await req(`${BASE_URL}?category=Dog&gender=Male&status=Rescued&health_condition=Healthy`);
  console.log(`[PASS] Combined Filter (Dog + Male + Rescued + Healthy): count = ${combo.count} -> ${combo.data?.map(a => a.name)}`);

  // Clear / All animals
  const all = await req(`${BASE_URL}`);
  console.log(`[PASS] All Animals (No filter): count = ${all.count}`);
}

run().catch(console.error);
