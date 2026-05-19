const mongoose = require('mongoose');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const API_URL = 'http://localhost:5000/api';
const LOGIN_EMAIL = 'admin@bloodlink.com'; // Adjust if needed
const LOGIN_PASSWORD = 'password123'; // Adjust if needed

async function simulate() {
  try {
    // 1. Login to get token
    console.log('Logging in...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: LOGIN_EMAIL,
      password: LOGIN_PASSWORD
    });
    const token = loginRes.data.token;
    const config = { headers: { Authorization: `Bearer ${token}` } };

    // 2. Get a donation ID (or create one)
    console.log('Fetching donations...');
    const donationsRes = await axios.get(`${API_URL}/donations`, config);
    if (!donationsRes.data.data || donationsRes.data.data.length === 0) {
      console.error('No donations found to link transit to.');
      return;
    }
    const donationId = donationsRes.data.data[0]._id;

    // 3. Create a transit
    console.log('Creating transit...');
    const boxId = `BOX-${Math.floor(Math.random() * 10000)}`;
    const startPos = [78.4867, 17.3850]; // Hyderabad
    const endPos = [72.8777, 19.0760];   // Mumbai
    
    await axios.post(`${API_URL}/transit`, {
      boxId,
      donationId,
      from: startPos,
      to: endPos
    }, config);

    console.log(`Transit ${boxId} created. Starting simulation...`);

    // 4. Simulate movement
    let currentPos = [...startPos];
    const steps = 50;
    const deltaLng = (endPos[0] - startPos[0]) / steps;
    const deltaLat = (endPos[1] - startPos[1]) / steps;

    for (let i = 0; i <= steps; i++) {
      currentPos[0] += deltaLng;
      currentPos[1] += deltaLat;
      const temp = (3.5 + Math.random()).toFixed(1); // Keep it around 4C

      console.log(`Step ${i}: Lng=${currentPos[0].toFixed(4)}, Lat=${currentPos[1].toFixed(4)}, Temp=${temp}°C`);

      await axios.post(`${API_URL}/transit/update`, {
        boxId,
        coordinates: currentPos,
        temperature: parseFloat(temp),
        humidity: 45 + Math.floor(Math.random() * 5)
      }, config);

      await new Promise(resolve => setTimeout(resolve, 3000));
    }

    console.log('Simulation completed.');

  } catch (error) {
    console.error('Simulation failed:', error.response?.data || error.message);
  }
}

simulate();
