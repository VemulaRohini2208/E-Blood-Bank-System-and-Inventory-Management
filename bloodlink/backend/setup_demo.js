const mongoose = require('mongoose');
const User = require('./src/models/User.model');
const Message = require('./src/models/Message.model');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function setup() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const superAdmin = await User.findOne({ role: 'SUPER_ADMIN' });
    if (!superAdmin) {
      console.error('Super Admin not found. Please run seed script first.');
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash('Hospital@123', 10);

    // Create 2 hospitals
    const h1 = await User.create({
      name: 'City Care Hospital',
      email: 'citycare@hospital.com',
      password: hashedPassword,
      role: 'HOSPITAL_ADMIN',
      approvalStatus: 'APPROVED',
      approvedBy: superAdmin._id,
      approvedAt: new Date(),
      hospitalName: 'City Care',
      hospitalRegNumber: 'REG001',
      address: '123 Health St, City',
      location: { type: 'Point', coordinates: [78.4867, 17.3850] }
    });

    const h2 = await User.create({
      name: 'Metro Life Hospital',
      email: 'metrolife@hospital.com',
      password: hashedPassword,
      role: 'HOSPITAL_ADMIN',
      approvalStatus: 'APPROVED',
      approvedBy: superAdmin._id,
      approvedAt: new Date(),
      hospitalName: 'Metro Life',
      hospitalRegNumber: 'REG002',
      address: '456 Wellness Ave, City',
      location: { type: 'Point', coordinates: [78.4867, 17.3850] }
    });

    console.log('2 Hospitals created and approved: City Care and Metro Life');

    const donor = await User.findOne({ role: 'USER' });
    if (donor) {
      // Create conversations
      await Message.create([
        // User to Hospital
        { sender: donor._id, receiver: h1._id, content: 'Is A+ blood stock available currently?' },
        { sender: h1._id, receiver: donor._id, content: 'Yes, we have 5 units of A+ available. When can you come?' },
        
        // Hospital to Admin
        { sender: h1._id, receiver: superAdmin._id, content: 'Hospital Location Update: 123 Health St, City. Coordinates: [78.4867, 17.3850]' },
        { sender: superAdmin._id, receiver: h1._id, content: 'Location received and verified in the central system.' },
        
        // User to Admin
        { sender: donor._id, receiver: superAdmin._id, content: 'I want O- blood group and I need 2 units urgently.' },
        { sender: superAdmin._id, receiver: donor._id, content: 'Checking nearest hospitals for O- units now. Please stay alert.' }
      ]);
      console.log('Sample conversations between User, Hospital, and Admin have been initiated.');
    } else {
      console.log('No regular user found. Please register a user first to see the full conversations.');
    }

  } catch (err) {
    console.error('Error during setup:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

setup();
