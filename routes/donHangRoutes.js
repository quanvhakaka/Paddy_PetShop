const express = require("express");
const router = express.Router();

const {
    getOrdersByUser,
    createOrder,
    getAllOrders,
    updateOrder
} = require("../controllers/DonHangController");
const { requireAdmin, requireSelfOrAdmin } = require("../utils/auth");

router.get("/user/:userId", requireSelfOrAdmin("userId"), getOrdersByUser);
// Cho phép khách chưa đăng nhập đặt hàng; danh tính lấy từ token nếu có.
router.post("/", createOrder);
router.get("/", requireAdmin, getAllOrders);
router.put("/:id", requireAdmin, updateOrder);

module.exports = router;
