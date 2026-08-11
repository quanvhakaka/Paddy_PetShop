const express = require("express");
const router = express.Router();

const {
    getOrdersByUser,
    createOrder,
    getAllOrders,
    updateOrder
} = require("../controllers/DonHangController");

router.get("/user/:userId", getOrdersByUser);
router.post("/", createOrder);
router.get("/", getAllOrders);
router.put("/:id", updateOrder);

module.exports = router;