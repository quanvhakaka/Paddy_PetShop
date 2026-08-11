const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const path = require('path');

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

// Serve giao diện website trong thư mục asm
app.use(express.static(__dirname));

// API Routes
app.use('/api/sanpham', require('./routes/sanphamRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/donhang', require('./routes/donHangRoutes'));
app.use('/api/danhgia', require('./routes/danhGiaRoutes'));
app.use('/api/lichhen', require('./routes/lichHenRoutes'));

// API 404 (tránh trả về HTML cho các endpoint không tồn tại)
app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint không tồn tại' });
});

// Xử lý lỗi tập trung: luôn trả JSON để client đọc được lỗi
app.use((err, req, res, next) => {
    console.error(`Lỗi khi xử lý ${req.method} ${req.originalUrl}:`, err);
    if (res.headersSent) {
        return next(err);
    }
    const status = err.status || err.statusCode || 500;
    res.status(status).json({
        success: false,
        message: status >= 500 ? 'Lỗi server' : (err.message || 'Yêu cầu không hợp lệ')
    });
});

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server chạy ở port ${PORT}`);
});
