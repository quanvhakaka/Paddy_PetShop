const mongoose = require('mongoose');

const danhGiaSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    userName: {
        type: String,
        required: true
    },
    productId: {
        type: Number,
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    noiDung: {
        type: String,
        required: true
    },
    orderId: {
        type: String,
        required: true
    }
}, {
    timestamps: true,
    collection: 'danhgia'
});

module.exports = mongoose.model('DanhGia', danhGiaSchema);
