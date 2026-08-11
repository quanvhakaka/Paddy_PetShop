const express = require('express');
const router = express.Router();
const {
    createAppointment,
    getAppointments,
    updateAppointmentStatus,
    deleteAppointment
} = require('../controllers/lichHenController');
const { requireAdmin } = require('../utils/auth');

router.post('/', createAppointment);
router.get('/', requireAdmin, getAppointments);
router.put('/:id/status', requireAdmin, updateAppointmentStatus);
router.delete('/:id', requireAdmin, deleteAppointment);

module.exports = router;
