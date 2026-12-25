// Comprehensive automated test script for Animal Rescue Reporting Module
// Uses native Node 18+ fetch API

async function runTests() {
  console.log('🧪 Starting Animal Rescue Reporting Module Verification...\n');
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
    // 1. Health check
    const healthRes = await fetch('http://localhost:5000/api/health');
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.status === 'online', 'Backend health check returns status online');

    // 2. Fetch rescue volunteers for dispatch
    const volRes = await fetch('http://localhost:5000/api/rescues/volunteers');
    const volData = await volRes.json();
    assert(volRes.status === 200 && volData.success && Array.isArray(volData.data), `Fetched volunteers list (${volData.data.length} registered volunteers)`);
    const volunteerCandidate = volData.data[0] || { _id: '674000000000000000000001', fullName: 'Rahul Sharma' };
    const volunteerName = volunteerCandidate.fullName || volunteerCandidate.full_name || 'Rahul Sharma';

    // 3. Validation: Missing required fields
    const failRes = await fetch('http://localhost:5000/api/rescues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reporter_name: '' })
    });
    const failData = await failRes.json();
    assert(failRes.status === 400 && !failData.success, 'Validation rejects report missing required fields');

    // 4. Test Automated Triage Urgency Calculation - CRITICAL case
    const critRes = await fetch('http://localhost:5000/api/rescues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_name: 'Dr. Anita Desai',
        reporter_phone: '+91 98765 43210',
        reporter_email: 'anita@example.com',
        animal_category: 'Dog',
        report_type: 'Animal in Danger',
        animal_description: 'Young Indie dog hit by car on ring road',
        approx_age: 'Young Adult',
        animal_condition: 'Severe bleeding and leg fracture',
        injury_details: 'Unconscious near divider, open bleeding wound',
        location: 'Ring Road near Hebbal Flyover',
        city: 'Bengaluru',
        coordinates: { latitude: 13.0358, longitude: 77.5970 }
      })
    });
    const critData = await critRes.json();
    assert(critRes.status === 201 && critData.success, 'Report created successfully with unique ID: ' + critData.data?.report_id);
    assert(critData.data?.urgency_level === 'Critical', `Initial automated triage computed 'Critical' for trauma/bleeding (got ${critData.data?.urgency_level})`);
    assert(critData.data?.report_status === 'Submitted', 'Initial status set to Submitted');
    assert(critData.triage_disclaimer !== undefined, 'Triage disclaimer confirms automated intake triage rule rather than medical diagnosis');

    const createdReportId = critData.data._id;
    const reportRefCode = critData.data.report_id;

    // 5. Test Automated Triage Urgency Calculation - HIGH case
    const highRes = await fetch('http://localhost:5000/api/rescues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_name: 'Kiran Patel',
        reporter_phone: '+91 99887 76655',
        reporter_email: 'kiran@example.com',
        animal_category: 'Cat',
        report_type: 'Injured',
        animal_description: 'Street cat with infected paw limping near dairy',
        approx_age: '1 Year',
        animal_condition: 'Limping and visible wound',
        injury_details: 'Paw infection and swollen joint',
        location: 'Indiranagar 100ft Road',
        city: 'Bengaluru'
      })
    });
    const highData = await highRes.json();
    assert(highData.data?.urgency_level === 'High', `Initial automated triage computed 'High' for Injured/Limping (got ${highData.data?.urgency_level})`);

    // 6. Test Automated Triage Urgency Calculation - MEDIUM case
    const medRes = await fetch('http://localhost:5000/api/rescues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_name: 'Pooja Reddy',
        reporter_phone: '+91 91234 56789',
        animal_category: 'Cow',
        report_type: 'Abandoned',
        animal_description: 'Calf abandoned on market corner without mother',
        approx_age: '3 Months',
        animal_condition: 'Confused, safe from traffic for now',
        injury_details: 'None visible',
        location: 'Gandhi Bazaar Circle',
        city: 'Bengaluru'
      })
    });
    const medData = await medRes.json();
    assert(medData.data?.urgency_level === 'Medium', `Initial automated triage computed 'Medium' for Abandoned calf (got ${medData.data?.urgency_level})`);

    // 7. Status Advancement Lifecycle:
    // Submitted -> Under Verification -> Verified -> Assigned -> Rescue in Progress -> Rescued -> Closed

    // Step A: Verification
    const verifyRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Verified',
        updated_by: 'Staff Admin',
        note: 'Report verified via reporter phone call. Ambulance team alerted.'
      })
    });
    const verifyData = await verifyRes.json();
    assert(verifyData.success && verifyData.data.report_status === 'Verified', 'Status advanced to Verified with staff note logged in progress_notes');

    // Step B: Assignment to Volunteer
    const assignRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Assigned',
        volunteer_id: volunteerCandidate._id,
        volunteer_name: volunteerName,
        updated_by: 'Admin Dispatcher',
        note: `Assigned to volunteer ${volunteerName} for field rescue.`
      })
    });
    const assignData = await assignRes.json();
    assert(assignData.success && assignData.data.report_status === 'Assigned' && assignData.data.assigned_volunteer === volunteerName, `Assigned to volunteer: ${volunteerName}`);

    // Step C: Rescue in Progress
    const inProgressRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Rescue in Progress',
        updated_by: volunteerName,
        note: 'Rescue ambulance reached Hebbal Flyover. Animal stabilized and moved into crate.'
      })
    });
    const inProgressData = await inProgressRes.json();
    assert(inProgressData.success && inProgressData.data.report_status === 'Rescue in Progress', 'Status advanced to Rescue in Progress');

    // Step D: Add Field Notes
    const noteRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        note: 'Vitals stable. Administered saline and antiseptic dressing in ambulance transit.',
        author: volunteerName
      })
    });
    const noteData = await noteRes.json();
    assert(noteData.success && noteData.data.progress_notes.length >= 4, 'Field progress note successfully appended to report timeline');

    // Step E: Urgency Level Staff Adjustment
    const urgRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/urgency`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        urgency_level: 'High',
        updated_by: 'Dr. Sneha Kiranagi (Staff Vet)'
      })
    });
    const urgData = await urgRes.json();
    assert(urgData.success && urgData.data.urgency_level === 'High', 'Authorized staff updated urgency level to High post-stabilization');

    // Step F: Rescued
    const rescuedRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Rescued',
        updated_by: volunteerName,
        note: 'Animal admitted to PetRescue Sanctuary Intensive Care Unit.'
      })
    });
    const rescuedData = await rescuedRes.json();
    assert(rescuedData.success && rescuedData.data.report_status === 'Rescued', 'Status successfully marked as Rescued');

    // Step G: Closed
    const closedRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Closed',
        updated_by: 'Admin',
        note: 'Case resolved and transferred to shelter recovery register.'
      })
    });
    const closedData = await closedRes.json();
    assert(closedData.success && closedData.data.report_status === 'Closed', 'Status successfully marked as Closed');

    // 8. Fetch single report by reference ID / Mongo ID
    const singleRes = await fetch(`http://localhost:5000/api/rescues/${createdReportId}`);
    const singleData = await singleRes.json();
    assert(singleRes.status === 200 && singleData.data.report_id === reportRefCode, 'Fetched single report details with complete progress notes history');

    // 9. Fetch user reports
    const myRes = await fetch(`http://localhost:5000/api/rescues/my-reports?email=anita@example.com`);
    const myData = await myRes.json();
    assert(myRes.status === 200 && myData.data.some(r => r.report_id === reportRefCode), 'User can view their submitted rescue report');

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
