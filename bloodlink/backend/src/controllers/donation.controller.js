const BloodDonation = require('../models/BloodDonation.model');
const User = require('../models/User.model');
const Message = require('../models/Message.model');
const { uploadToCloudinary } = require('../config/cloudinary');
const { createAuditLog } = require('../services/auditLog.service');
const { getIO } = require('../sockets');
const fs = require('fs');


// =============================
// SUBMIT DONATION
// =============================
exports.submitDonation = async (req, res, next) => {
  try {
    const {
      name, age, gender, bloodGroup, weight, hemoglobin,
      oxygenLevel, bloodPressure, sugarLevel,
      lastDonationDate, medicalHistory, bloodType, units,
      address, locationLng, locationLat, notes,
    } = req.body;

    // Check last donation date (must be > 3 months)
    if (lastDonationDate) {
      const lastDate = new Date(lastDonationDate);
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      if (lastDate > threeMonthsAgo) {
        return res.status(400).json({
          success: false,
          message: 'You must wait at least 3 months between blood donations.',
        });
      }
    }

    const lat = parseFloat(locationLat);
    const lng = parseFloat(locationLng);
    const hasCoords = !isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0);

    const documents = [];

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await uploadToCloudinary(file.path, 'bloodlink/donations');
        documents.push({ url: result.url, publicId: result.publicId });
        fs.unlinkSync(file.path);
      }
    }

    const donation = await BloodDonation.create({
      donor: req.user._id,
      name,
      age,
      gender,
      bloodGroup,
      weight,
      hemoglobin,
      oxygenLevel,
      bloodPressure,
      sugarLevel,
      lastDonationDate: lastDonationDate || null,
      medicalHistory,
      bloodType,
      units,
      address: address || '',
      location: {
        type: 'Point',
        coordinates: hasCoords ? [lng, lat] : [0, 0],
      },
      notes,
      documents,
      hospital: req.user.role !== 'USER' ? req.user._id : undefined,
    });

    // ✅ Sync donor profile with the latest donation details
    // This ensures they appear in nearby donor searches even if they didn't set profile details
    if (req.user.role === 'USER') {
      const updateData = {
        bloodGroup: bloodGroup,
        address: address,
      };

      // Only update coordinates if new ones are provided
      if (hasCoords) {
        updateData.location = {
          type: 'Point',
          coordinates: [lng, lat],
        };
      }

      await User.findByIdAndUpdate(req.user._id, updateData);
    }

    // Real-time Socket.io notifications
    const io = getIO();
    if (io) {
      io.to('admins').emit('new_donation_submitted', {
        donation,
        donor: req.user.name,
      });

      // ✅ Automatic stock notification for pending chat requests
      // This is a simplified version: check recent messages asking for this blood group
      const recentInquiries = await Message.find({
        content: { $regex: new RegExp(bloodGroup, 'i') },
        createdAt: { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
      }).populate('sender');

      for (const inquiry of recentInquiries) {
        // Only notify the original inquirer if they were asking for this group
        if (inquiry.content.toLowerCase().includes('stock') || inquiry.content.toLowerCase().includes('available')) {
          await Message.create({
            sender: req.user.role === 'USER' ? (donation.hospital || inquiry.receiver) : req.user._id,
            receiver: inquiry.sender._id,
            content: `📢 Automated Update: ${bloodGroup} blood stock is now available at our facility!`,
            relatedType: 'BloodDonation',
            relatedId: donation._id
          });
          
          io.to(`user-${inquiry.sender._id}`).emit('receive_message', {
            content: `📢 Automated Update: ${bloodGroup} blood stock is now available!`,
            sender: { name: 'System Notification' }
          });
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Donation submitted for review',
      data: donation,
    });

  } catch (err) {
    next(err);
  }
};


// =============================
// GET PUBLIC INVENTORY (FIXED)
// =============================
exports.getPublicInventory = async (req, res, next) => {
  try {
    const inventory = await BloodDonation.aggregate([
      {
        $match: {
          status: 'APPROVED',
          isExpired: false
        }
      },
      {
        $group: {
          _id: '$bloodGroup',
          totalUnits: { $sum: '$units' }
        }
      }
    ]);

    const totalUnits = inventory.reduce((sum, item) => {
      return sum + item.totalUnits;
    }, 0);

    const totalDonors = await User.countDocuments({ role: 'USER' });

    const totalHospitals = await User.countDocuments({
      role: { $in: ['HOSPITAL_ADMIN', 'MANAGER'] }
    });

    const stats = {
      totalUnits,
      totalDonors,
      totalHospitals,
      criticalRequests: 0
    };

    res.json({
      success: true,
      data: {
        inventory,
        stats
      }
    });

  } catch (err) {
    next(err);
  }
};


// =============================
// OTHER CONTROLLERS (SAFE)
// =============================
exports.getMyDonations = async (req, res, next) => {
  try {
    const donations = await BloodDonation
      .find({ donor: req.user._id })
      .populate('hospital', 'name role profilePicture')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: donations });
  } catch (err) {
    next(err);
  }
};

exports.getAllDonations = async (req, res, next) => {
  try {
    const { status, bloodGroup, limit = 50 } = req.query;
    const filter = {};
    
    // Handle comma-separated statuses (e.g. "APPROVED,COLLECTED,TESTING,STORED")
    if (status) {
      const statusList = status.split(',').map(s => s.trim());
      filter.status = statusList.length > 1 ? { $in: statusList } : statusList[0];
    }
    if (bloodGroup) filter.bloodGroup = bloodGroup;

    const donations = await BloodDonation.find(filter)
      .populate('donor', 'name bloodGroup email phone address')
      .populate('hospital', 'name role address')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({ success: true, data: donations });
  } catch (err) {
    next(err);
  }
};
// =============================
// TEMP FIX CONTROLLERS
// =============================

exports.getExpiringDonations = async (req, res, next) => {
  try {
    res.json({ success: true, data: [] });
  } catch (err) {
    next(err);
  }
};

exports.getDonationById = async (req, res, next) => {
  try {
    const donation = await BloodDonation.findById(req.params.id)
      .populate('donor', 'name bloodGroup email phone')
      .populate('hospital', 'name role address');
    res.json({ success: true, data: donation });
  } catch (err) {
    next(err);
  }
};

exports.approveDonation = async (req, res, next) => {
  try {
    const donation = await BloodDonation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    donation.status = 'APPROVED';
    donation.approvedBy = req.user._id;
    donation.approvedAt = new Date();
    donation.statusHistory.push({
      status: 'APPROVED',
      timestamp: new Date(),
      comment: 'Donation approved after preliminary check'
    });
    await donation.save();

    // ✅ Update donor's lastDonationDate in their profile
    await User.findByIdAndUpdate(donation.donor, {
      lastDonationDate: new Date(),
    });

    res.json({ success: true, message: 'Donation approved', data: donation });
  } catch (err) {
    next(err);
  }
};
// =============================
// ISSUE BLOOD (REDUCE UNITS)
// =============================
exports.issueBloodUnits = async (req, res, next) => {
  try {
    const { donationId } = req.params;
    const { unitsToIssue } = req.body;

    if (!unitsToIssue || unitsToIssue <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid units requested"
      });
    }

    const donation = await BloodDonation.findById(donationId);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found"
      });
    }

    if (donation.status !== "APPROVED") {
      return res.status(400).json({
        success: false,
        message: "Donation not approved yet"
      });
    }

    // 🚨 Prevent negative stock
    const remainingUnits = Math.max(0, donation.units - unitsToIssue);

    donation.units = remainingUnits;

    // Auto expire when units reach 0
    if (remainingUnits === 0) {
      donation.isExpired = true;
    }

    await donation.save();

    res.json({
      success: true,
      message: `Issued ${unitsToIssue} units`,
      remainingUnits: donation.units
    });

  } catch (err) {
    next(err);
  }
};

// @desc   Update donation tracking status
// @route  PATCH /api/donations/:id/status
exports.updateDonationStatus = async (req, res, next) => {
  try {
    const { status, comment } = req.body;
    const allowedStatuses = ['COLLECTED', 'TESTING', 'STORED', 'ISSUED'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be one of: COLLECTED, TESTING, STORED, ISSUED' });
    }

    const donation = await BloodDonation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    donation.status = status;
    donation.statusHistory.push({ status, comment: comment || `Status updated to ${status}`, timestamp: new Date() });

    // Auto-expire when issued
    if (status === 'ISSUED') {
      donation.units = 0;
      donation.isExpired = true;
    }

    await donation.save();

    // Notify requester if blood is in transit/stored
    const io = require('../sockets').getIO();
    if (io && donation.donor) {
      io.to(`user-${donation.donor}`).emit('blood_tracking_update', {
        donationId: donation._id,
        status,
        message: `Your donated blood is now ${status === 'STORED' ? 'safely stored' : status === 'TESTING' ? 'under lab testing' : status === 'COLLECTED' ? 'collected at the blood bank' : 'issued to a patient'}`,
      });
    }

    res.json({ success: true, message: `Blood unit status updated to ${status}`, data: donation });
  } catch (err) {
    next(err);
  }
};