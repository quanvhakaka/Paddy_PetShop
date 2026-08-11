const express = require('express');
const router = express.Router();

const {
    createReview,
    getProductReviews,
    getUserReviews
} = require('../controllers/danhGiaController');
const { requireAuth, requireSelfOrAdmin } = require('../utils/auth');

router.post('/', requireAuth, createReview);
router.get('/product/:productId', getProductReviews);
router.get('/user/:userId', requireSelfOrAdmin('userId'), getUserReviews);

module.exports = router;
