const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const { authenticate } = require('./utils/auth');

dotenv.config();
connectDB();

const app = express();

// Chỉ cho phép các origin được khai báo (mặc định: chính server này)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || `http://localhost:${process.env.PORT || 5000},http://127.0.0.1:${process.env.PORT || 5000}`)
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Không có origin: request cùng origin hoặc từ công cụ dòng lệnh
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        callback(Object.assign(new Error('Origin không được phép bởi CORS'), { status: 403 }));
    },
    credentials: false
}));
app.use(express.json({ limit: '1mb' }));
app.use(authenticate);

// Không để lộ mã nguồn, cấu hình và dependencies qua static hosting
const BLOCKED_STATIC_PATHS = [
    '/config',
    '/controllers',
    '/models',
    '/routes',
    '/utils',
    '/node_modules',
    '/package.json',
    '/package-lock.json',
    '/server.js'
];

app.use((req, res, next) => {
    const requestPath = decodeURIComponent(req.path).toLowerCase();
    const blocked = BLOCKED_STATIC_PATHS.some(
        blockedPath => requestPath === blockedPath || requestPath.startsWith(`${blockedPath}/`)
    );
    if (blocked && !requestPath.startsWith('/api/')) {
        return res.status(404).send('Not found');
    }
    next();
});

// Serve giao diện website trong thư mục asm
app.use(express.static(__dirname, { dotfiles: 'deny' }));

// API Routes
app.use('/api/sanpham', require('./routes/sanphamRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/donhang', require('./routes/donHangRoutes'));
app.use('/api/danhgia', require('./routes/danhGiaRoutes'));
app.use('/api/lichhen', require('./routes/lichHenRoutes'));

// Không trả stack trace / chi tiết lỗi nội bộ cho client
app.use((err, req, res, next) => {
    console.error('Lỗi xử lý request:', err);
    const status = err.status || (err.name === 'MulterError' ? 400 : 500);
    res.status(status).json({
        success: false,
        message: status === 500 ? 'Lỗi server' : err.message
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server chạy ở port ${PORT}`);
});
