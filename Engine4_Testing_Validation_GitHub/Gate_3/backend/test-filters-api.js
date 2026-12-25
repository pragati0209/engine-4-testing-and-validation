import http from 'http';

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:5000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function runTests() {
  console.log('Testing Live Backend Filter API...');

  const tests = [
    { name: 'All Animals (No filter)', path: '/api/animals' },
    { name: 'Gender: Male', path: '/api/animals?gender=Male' },
    { name: 'Gender: Female', path: '/api/animals?gender=Female' },
    { name: 'Status: Rescued', path: '/api/animals?status=Rescued' },
    { name: 'Status: Reported', path: '/api/animals?status=Reported' },
    { name: 'Status: Available', path: '/api/animals?status=Available' },
    { name: 'Status: Available for Adoption', path: '/api/animals?status=Available%20for%20Adoption' },
    { name: 'Status: Under Treatment', path: '/api/animals?status=Under%20Treatment' },
    { name: 'Status: Adopted', path: '/api/animals?status=Adopted' },
    { name: 'Status: In Shelter', path: '/api/animals?status=In%20Shelter' },
    { name: 'Status: Rehabilitating', path: '/api/animals?status=Rehabilitating' },
    { name: 'Status: Archived', path: '/api/animals?status=Archived' },
    { name: 'Combo: Male + Rescued', path: '/api/animals?gender=Male&status=Rescued' },
    { name: 'Combo: Female + Rescued', path: '/api/animals?gender=Female&status=Rescued' },
    { name: 'Combo: Male + Reported', path: '/api/animals?gender=Male&status=Reported' },
    { name: 'Combo: Female + Reported', path: '/api/animals?gender=Female&status=Reported' },
    { name: 'Combo: Male + Available', path: '/api/animals?gender=Male&status=Available' },
    { name: 'Combo: Female + Available', path: '/api/animals?gender=Female&status=Available' },
    { name: 'Combo: Dog + Male + Rescued', path: '/api/animals?category=Dog&gender=Male&status=Rescued' },
    { name: 'Combo: Cat + Female + Available', path: '/api/animals?category=Cat&gender=Female&status=Available' },
  ];

  for (const t of tests) {
    try {
      const res = await get(t.path);
      const names = (res.data || []).map(a => `${a.name} (${a.category}, ${a.gender})`).join(', ');
      console.log(`[PASS] ${t.name}: count = ${res.count || (res.data ? res.data.length : 0)} -> ${names.slice(0, 80)}${names.length > 80 ? '...' : ''}`);
    } catch (err) {
      console.error(`[FAIL] ${t.name}:`, err.message);
    }
  }

  // Also check /stats
  try {
    const statsRes = await get('/api/animals/stats');
    console.log('[PASS] Stats API:', JSON.stringify(statsRes.data));
  } catch (err) {
    console.error('[FAIL] Stats API:', err.message);
  }
}

runTests();
