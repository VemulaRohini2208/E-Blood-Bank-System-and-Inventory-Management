const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const messageController = require('../controllers/message.controller');

router.use(authenticate);

router.get('/search-users', messageController.searchUsers);
router.get('/conversations', messageController.getConversations);
router.get('/:userId', messageController.getConversation);

module.exports = router;
