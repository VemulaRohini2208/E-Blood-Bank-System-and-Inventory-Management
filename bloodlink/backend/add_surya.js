const mongoose = require('mongoose');
const User = require('./src/models/User.model');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function addSurya() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const exists = await User.findOne({ email: 'surya@hospital.com' });
    if (exists) {
      console.log('Surya Hospital already exists.');
      return;
    }

    const superAdmin = await User.findOne({ role: 'SUPER_ADMIN' });
    const hashedPassword = await bcrypt.hash('Hospital@123', 10);

    await User.create({
      name: 'Surya Hospital',
      email: 'surya@hospital.com',
      password: hashedPassword,
      role: 'HOSPITAL_ADMIN',
      approvalStatus: 'APPROVED',
      approvedBy: superAdmin ? superAdmin._id : null,
      approvedAt: new Date(),
      hospitalName: 'Surya Hospital',
      hospitalRegNumber: 'SURYA001',
      address: '789 Surya Lane, West District',
      location: { type: 'Point', coordinates: [78.4000, 17.4000] }
    });

    console.log('Surya Hospital created successfully!');
  } catch (err) {
    console.error('Error adding Surya Hospital:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

addSurya();
