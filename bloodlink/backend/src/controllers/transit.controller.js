const Transit = require('../models/Transit.model');
const BloodDonation = require('../models/BloodDonation.model');
const { getIO } = require('../sockets');
const logger = require('../utils/logger');

exports.createTransit = async (req, res) => {
  try {
    const { boxId, donationId, requestId, from, to, bloodGroup, units, fromAddress, toAddress, fromPerson, toPerson } = req.body;

    const transit = await Transit.create({
      boxId,
      donation: donationId,
      request: requestId,
      bloodGroup,
      units,
      fromAddress,
      toAddress,
      fromPerson,
      toPerson,
      from: { type: 'Point', coordinates: from },
      to: { type: 'Point', coordinates: to },
      currentLocation: { type: 'Point', coordinates: from },
    });

    // Update donation status if donationId exists
    if (donationId) {
      await BloodDonation.findByIdAndUpdate(donationId, { status: 'ISSUED' });
    }

    res.status(201).json({ success: true, data: transit });
  } catch (error) {
    logger.error(`Error creating transit: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateLocation = async (req, res) => {
  try {
    const { boxId, coordinates, temperature, humidity } = req.body;

    const transit = await Transit.findOne({ boxId, status: { $ne: 'DELIVERED' } });
    if (!transit) {
      return res.status(404).json({ success: false, message: 'Active transit not found' });
    }

    transit.currentLocation = { type: 'Point', coordinates };
    transit.temperature = temperature || transit.temperature;
    transit.humidity = humidity || transit.humidity;
    
    // Auto-update status from SHIPPED to IN_TRANSIT on first movement
    // DISABLED for static tracking
    /*
    if (transit.status === 'SHIPPED') {
      transit.status = 'IN_TRANSIT';
    }
    */

    // Check for critical temperature
    if (transit.temperature > 8 || transit.temperature < 0) {
      transit.status = 'CRITICAL_TEMP';
    }

    transit.history.push({
      location: { type: 'Point', coordinates },
      temperature: transit.temperature,
    });

    await transit.save();

    // Broadcast update via socket
    const io = getIO();
    if (io) {
      io.emit('transitUpdate', {
        boxId,
        coordinates,
        temperature: transit.temperature,
        status: transit.status,
      });
    }

    res.json({ success: true, data: transit });
  } catch (error) {
    logger.error(`Error updating transit location: ${error.message}`);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateTransitStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const transit = await Transit.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    
    if (!transit) {
      return res.status(404).json({ success: false, message: 'Transit not found' });
    }

    const io = getIO();
    if (io) {
      io.emit('transitStatusUpdate', { boxId: transit.boxId, status });
    }

    res.json({ success: true, data: transit });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.submitReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const transit = await Transit.findById(req.params.id);
    
    if (!transit) {
      return res.status(404).json({ success: false, message: 'Transit not found' });
    }

    transit.review = {
      rating,
      comment,
      submittedAt: new Date()
    };

    await transit.save();
    res.json({ success: true, data: transit });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getAllTransits = async (req, res) => {
  try {
    const transits = await Transit.find()
      .populate('donation')
      .populate('request')
      .sort('-createdAt');
    res.json({ success: true, data: transits });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getTransitById = async (req, res) => {
  try {
    const transit = await Transit.findById(req.params.id)
      .populate('donation')
      .populate('request');
    if (!transit) {
      return res.status(404).json({ success: false, message: 'Transit not found' });
    }
    res.json({ success: true, data: transit });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
