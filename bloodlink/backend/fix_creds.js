const mongoose = require('mongoose');
const User = require('./src/models/User.model');
require('dotenv').config();

async function resetCredentials() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // 1. Reset Super Admin
    await User.deleteOne({ email: 'superadmin@bloodlink.com' });
    const superAdmin = await User.create({
      name: 'Super Admin',
      email: 'superadmin@bloodlink.com',
      password: 'Admin@12345', // Model will hash this
      role: 'SUPER_ADMIN',
      approvalStatus: 'NA',
      isActive: true,
    });
    console.log('✅ Super Admin reset: Admin@12345');

    // 2. Reset Hospitals
    const hospitals = [
      { name: 'Surya Hospital', email: 'surya@hospital.com', reg: 'SURYA001' },
      { name: 'City Care Hospital', email: 'citycare@hospital.com', reg: 'REG001' },
      { name: 'Metro Life Hospital', email: 'metrolife@hospital.com', reg: 'REG002' }
    ];

    for (const h of hospitals) {
      await User.deleteOne({ email: h.email });
      await User.create({
        name: h.name,
        email: h.email,
        password: 'Hospital@123', // Model will hash this
        role: 'HOSPITAL_ADMIN',
        approvalStatus: 'APPROVED',
        approvedBy: superAdmin._id,
        approvedAt: new Date(),
        hospitalName: h.name,
        hospitalRegNumber: h.reg,
        address: 'Sample Address',
        location: { type: 'Point', coordinates: [78.4, 17.4] }
      });
      console.log(`✅ ${h.name} reset: Hospital@123`);
    }

    console.log('\nAll credentials have been fixed!');
  } catch (err) {
    console.error('Error resetting credentials:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

resetCredentials();
