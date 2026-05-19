const mongoose = require('mongoose');
const User = require('./src/models/User.model');
const BloodDonation = require('./src/models/BloodDonation.model');
const dotenv = require('dotenv');

dotenv.config();

async function seedDonations() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const donor = await User.findOne({ role: 'USER' });
    const hospital = await User.findOne({ role: 'HOSPITAL_ADMIN' });

    if (!donor || !hospital) {
      console.log('Need at least one USER and one HOSPITAL_ADMIN to seed donations.');
      process.exit(1);
    }

    const bloodGroups = ['O+', 'A-', 'B+'];
    const donations = [];

    for (let i = 0; i < 3; i++) {
      donations.push({
        donor: donor._id,
        name: donor.name,
        age: 25,
        gender: 'Male',
        bloodGroup: bloodGroups[i],
        weight: 70,
        hemoglobin: 14,
        oxygenLevel: 98,
        bloodPressure: '120/80',
        sugarLevel: 100,
        address: 'Sample Address',
        status: 'APPROVED',
        approvedBy: hospital._id,
        approvedAt: new Date(),
        units: 1,
        bloodType: 'Whole Blood'
      });
    }

    await BloodDonation.insertMany(donations);
    console.log('Successfully seeded 3 donations for tracking.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding donations:', error);
    process.exit(1);
  }
}

seedDonations();
