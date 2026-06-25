const mongoose = require('mongoose');

const sanPhamSchema = new mongoose.Schema({
    type: String,
    name: String,
    database: String,
    data: Array
}, {
    timestamps: true,
    collection: 'sanpham',
    strict: false
});

module.exports = mongoose.model('SanPham', sanPhamSchema);
