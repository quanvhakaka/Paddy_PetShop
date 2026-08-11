const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shopthucung', {
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);

        // Lỗi xảy ra sau khi kết nối thành công cũng phải được ghi log
        mongoose.connection.on('error', (error) => {
            console.error('MongoDB connection error:', error);
        });
        mongoose.connection.on('disconnected', () => {
            console.error('MongoDB disconnected');
        });
    } catch (error) {
        console.error('MongoDB connection failed:', error);
        process.exit(1);
    }
};

module.exports = connectDB;
