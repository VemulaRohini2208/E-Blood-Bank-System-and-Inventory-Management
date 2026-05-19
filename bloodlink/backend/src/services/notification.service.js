const logger = require('../utils/logger');
const Message = require('../models/Message.model');
const { getIO } = require('../sockets');

/**
 * Simulate sending an emergency SMS alert
 */
const sendEmergencySMS = async (phoneNumber, message) => {
  // In a real app, you would use Twilio, Vonage, or a similar service
  logger.info(`[SMS SENT] to ${phoneNumber}: ${message}`);
  return true;
};

/**
 * Simulate sending an emergency WhatsApp alert
 */
const sendEmergencyWhatsApp = async (phoneNumber, message) => {
  // In a real app, you would use Twilio WhatsApp API or Meta Graph API
  logger.info(`[WhatsApp SENT] to ${phoneNumber}: ${message}`);
  return true;
};

/**
 * Broadcast emergency alerts to multiple donors
 */
const broadcastEmergencyAlert = async (donors, request) => {
  const urgencyLabel = request.urgency.toUpperCase();
  const messageText = `🚨 ${urgencyLabel} BLOOD REQUEST: ${request.bloodGroup} needed at ${request.hospitalName}. Please open BloodLink app to respond!`;
  
  const io = getIO();

  const alertPromises = donors.map(async (d) => {
    const donorId = d.donor._id;
    const identifier = d.donor.email;

    // 1. Create a real Chat Message in the system
    try {
      await Message.create({
        sender: request.requester, // Send from the requester
        receiver: donorId,
        content: messageText,
        relatedType: 'BloodRequest',
        relatedId: request._id
      });
      
      // 2. Notify via Socket if online
      if (io) {
        io.to(`user-${donorId}`).emit('receive_message', {
          content: messageText,
          sender: { name: 'SYSTEM / EMERGENCY' },
          urgency: request.urgency
        });
      }
    } catch (err) {
      logger.error(`Failed to create alert message for donor ${donorId}: ${err.message}`);
    }

    // 3. External Simulations (SMS/WhatsApp)
    return Promise.all([
      sendEmergencySMS(identifier, messageText),
      sendEmergencyWhatsApp(identifier, messageText)
    ]);
  });

  await Promise.all(alertPromises);
  logger.info(`Emergency broadcast sent to ${donors.length} donors for ${request.urgency} request ${request._id}`);
};

module.exports = {
  sendEmergencySMS,
  sendEmergencyWhatsApp,
  broadcastEmergencyAlert
};
