import mongoose from 'mongoose';

async function testLogic() {
  await mongoose.connect('mongodb://127.0.0.1:27017/pet_rescue_db');
  const Animal = mongoose.connection.db.collection('animals');
  const RescueReport = mongoose.connection.db.collection('rescue_reports');

  async function buildStatusQuery(status) {
    if (!status || status === 'All') return {};
    const s = status.trim().toLowerCase();

    if (s === 'archived') {
      return { is_archived: true };
    }

    if (s === 'available' || s.includes('available')) {
      return {
        $or: [
          { adoption_eligibility: { $regex: /available/i } },
          { status: { $regex: /available/i } }
        ]
      };
    }

    if (s === 'adopted') {
      return {
        $or: [
          { adoption_eligibility: { $regex: /adopted/i } },
          { status: { $regex: /adopted/i } }
        ]
      };
    }

    if (s === 'rescued') {
      return {
        $or: [
          { rescue_status: { $regex: /rescued/i } },
          { status: { $regex: /rescued/i } },
          { rescue_date: { $exists: true, $nin: ['', null] } },
          { rescue_location: { $exists: true, $nin: ['', null] } }
        ]
      };
    }

    if (s === 'under treatment' || s === 'treatment') {
      return {
        $or: [
          { status: { $regex: /treatment/i } },
          { adoption_eligibility: { $regex: /treatment/i } },
          { health_condition: { $regex: /treatment|recovering|sprain|healed|healing|fracture|wound|injury/i } }
        ]
      };
    }

    if (s === 'in shelter' || s === 'shelter' || s.includes('shelter')) {
      return {
        $or: [
          { status: { $regex: /shelter/i } },
          { adoption_eligibility: { $regex: /shelter/i } }
        ]
      };
    }

    if (s === 'rehabilitating' || s.includes('rehabilitat')) {
      return {
        $or: [
          { status: { $regex: /rehabilitat/i } },
          { adoption_eligibility: { $regex: /rehabilitat/i } }
        ]
      };
    }

    if (s === 'reported') {
      // Find animal names mentioned in open rescue_reports
      const reportedCases = await RescueReport.find({
        report_status: { $ne: 'Closed' }
      }).toArray();
      const reportedNames = [];
      reportedCases.forEach(r => {
        const match = r.animal_name?.match(/\(([^)]+)\)/);
        if (match) reportedNames.push(match[1]);
        else if (r.animal_name) {
          const words = r.animal_name.split(' ');
          const cand = words[words.length - 1];
          if (cand.length > 2) reportedNames.push(cand);
        }
      });

      const nameRegexes = reportedNames.map(n => ({ name: { $regex: new RegExp(n.trim(), 'i') } }));

      return {
        $or: [
          { status: { $regex: /reported/i } },
          { rescue_status: { $regex: /reported/i } },
          ...nameRegexes
        ]
      };
    }

    return {
      $or: [
        { status: { $regex: new RegExp(status, 'i') } },
        { rescue_status: { $regex: new RegExp(status, 'i') } },
        { adoption_eligibility: { $regex: new RegExp(status, 'i') } }
      ]
    };
  }

  async function testFilter(label, category, gender, status) {
    const query = { is_archived: { $ne: true } };
    if (category && category !== 'All') {
      query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
    }
    if (gender && gender !== 'All') {
      query.gender = { $regex: new RegExp(`^\\s*${gender.trim()}\\s*$`, 'i') };
    }
    const statusCond = await buildStatusQuery(status);
    if (statusCond.$or) {
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: statusCond.$or }];
        delete query.$or;
      } else {
        query.$or = statusCond.$or;
      }
    } else if (Object.keys(statusCond).length > 0) {
      Object.assign(query, statusCond);
    }

    const results = await Animal.find(query).toArray();
    console.log(`${label.padEnd(28)} -> Count: ${String(results.length).padStart(2)} | [${results.map(r => `${r.name} (${r.category}, ${r.gender})`).join(', ')}]`);
  }

  console.log('=== 1. INDIVIDUAL FILTERS ===');
  await testFilter('All Status + All Categories', 'All', 'All', 'All');
  await testFilter('Gender: Male', 'All', 'Male', 'All');
  await testFilter('Gender: Female', 'All', 'Female', 'All');
  await testFilter('Status: Rescued', 'All', 'All', 'Rescued');
  await testFilter('Status: Reported', 'All', 'All', 'Reported');
  await testFilter('Status: Available', 'All', 'All', 'Available');
  await testFilter('Status: Under Treatment', 'All', 'All', 'Under Treatment');
  await testFilter('Status: Adopted', 'All', 'All', 'Adopted');

  console.log('\n=== 2. COMBINED FILTERS ===');
  await testFilter('Male + Rescued', 'All', 'Male', 'Rescued');
  await testFilter('Female + Rescued', 'All', 'Female', 'Rescued');
  await testFilter('Male + Reported', 'All', 'Male', 'Reported');
  await testFilter('Female + Reported', 'All', 'Female', 'Reported');
  await testFilter('Male + Available', 'All', 'Male', 'Available');
  await testFilter('Female + Available', 'All', 'Female', 'Available');
  await testFilter('Dog + Male + Rescued', 'Dog', 'Male', 'Rescued');
  await testFilter('Cat + Female + Available', 'Cat', 'Female', 'Available');

  await mongoose.disconnect();
  process.exit(0);
}

testLogic();
