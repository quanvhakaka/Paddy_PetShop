const express = require('express');
const router = express.Router();
const { register, login, getUsers, updateUserRole } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.get('/users', getUsers);
router.put('/users/:id/role', updateUserRole);

module.exports = router;
