const express = require('express');
const router = express.Router();

const {
    createReview,
    getProductReviews,
    getUserReviews
} = require('../controllers/danhGiaController');

router.post('/', createReview);
router.get('/product/:productId', getProductReviews);
router.get('/user/:userId', getUserReviews);

module.exports = router;
