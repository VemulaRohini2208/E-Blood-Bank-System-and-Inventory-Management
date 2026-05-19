const mongoose = require('mongoose');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const API_URL = 'http://127.0.0.1:5000/api';
const LOGIN_EMAIL = 'superadmin@bloodlink.com';
const LOGIN_PASSWORD = 'Admin@12345';

async function simulateMultiple() {
  try {
    console.log('Logging in to start simulation...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: LOGIN_EMAIL,
      password: LOGIN_PASSWORD
    });
    const token = loginRes.data.accessToken;
    const config = { headers: { Authorization: `Bearer ${token}` } };

    // 0. Clear existing transits (Optional but good for clean demo)
    console.log('Cleaning up old transits...');
    const existing = await axios.get(`${API_URL}/transit`, config);
    // Note: We don't have a delete endpoint, but we can use unique boxIds or handle it in the controller
    // For now, let's just make boxIds unique per run
    const timestamp = Date.now().toString().slice(-4);

    // 1. Get donations
    const donationsRes = await axios.get(`${API_URL}/donations`, config);
    let donations = donationsRes.data.data || [];

    if (donations.length < 3) {
      console.log('Not enough donations found. Seeding some...');
      // You might want to run the seed script here or just use what's available
      return;
    }

    const shipments = [
      {
        boxId: `BOX-HYD-${timestamp}-001`,
        donationId: donations[0]._id,
        bloodGroup: 'O+',
        units: 2,
        fromAddress: 'Red Cross Center, Hyderabad',
        toAddress: 'Apollo Hospital, Jubilee Hills',
        fromPerson: 'Dr. Ramesh',
        toPerson: 'Nurse Anjali',
        start: [78.4867, 17.3850], // Hyderabad
        end: [78.4867, 17.3850],
        color: 'Red'
      },
      {
        boxId: `BOX-BLR-${timestamp}-002`, // Mapping BLR to Bihar (Patna)
        donationId: donations[1]._id,
        bloodGroup: 'A-',
        units: 1,
        fromAddress: 'Patna Blood Bank, Bihar',
        toAddress: 'AIIMS Patna, Phulwari Sharif',
        fromPerson: 'Dr. Sinha',
        toPerson: 'Dr. Verma',
        start: [85.1376, 25.5941], // Patna, Bihar
        end: [85.1376, 25.5941],
        color: 'Blue'
      },
      {
        boxId: `BOX-DEL-${timestamp}-003`,
        donationId: donations[2]._id,
        bloodGroup: 'B+',
        units: 3,
        fromAddress: 'AIIMS Blood Bank, New Delhi',
        toAddress: 'Max Hospital, Saket',
        fromPerson: 'Dr. Kapoor',
        toPerson: 'Nurse Priya',
        start: [77.2090, 28.6139], // Delhi
        end: [77.2090, 28.6139],
        color: 'Green'
      }
    ];

    console.log('Initializing 3 static transits with detailed info...');
    for (const s of shipments) {
      try {
        await axios.post(`${API_URL}/transit`, {
          boxId: s.boxId,
          donationId: s.donationId,
          bloodGroup: s.bloodGroup,
          units: s.units,
          fromAddress: s.fromAddress,
          toAddress: s.toAddress,
          fromPerson: s.fromPerson,
          toPerson: s.toPerson,
          from: s.start,
          to: s.end
        }, config);
        console.log(`Created transit for ${s.boxId} at [${s.start}]`);
      } catch (e) {
        console.log(`${s.boxId} might already exist or failed: ${e.message}`);
      }
    }

    console.log('Static initialization completed. No continuous movement.');
  } catch (error) {
    console.error('Simulation error:', error.response?.data || error.message);
  }
}

simulateMultiple();
