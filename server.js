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

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server chạy ở port ${PORT}`);
});
