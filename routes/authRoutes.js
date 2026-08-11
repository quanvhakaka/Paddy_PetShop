const express = require('express');
const router = express.Router();
const { register, login, getUsers, updateUserRole } = require('../controllers/authController');
const { requireAdmin } = require('../utils/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/users', requireAdmin, getUsers);
router.put('/users/:id/role', requireAdmin, updateUserRole);

module.exports = router;
