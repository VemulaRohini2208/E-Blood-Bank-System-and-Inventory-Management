const mongoose = require('mongoose');
const User = require('./src/models/User.model');
require('dotenv').config();

async function cleanup() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all hospitals with name "Surya Hospital"
    const hospitals = await User.find({ hospitalName: 'Surya Hospital' }).sort({ createdAt: 1 });
    
    if (hospitals.length > 1) {
      console.log(`Found ${hospitals.length} entries for Surya Hospital. Removing duplicates...`);
      
      // Keep the first one, delete the rest
      const idsToDelete = hospitals.slice(1).map(h => h._id);
      await User.deleteMany({ _id: { $in: idsToDelete } });
      
      console.log(`Removed ${idsToDelete.length} duplicate(s).`);
    } else {
      console.log('No duplicates found for Surya Hospital.');
    }

  } catch (err) {
    console.error('Error during cleanup:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

cleanup();
