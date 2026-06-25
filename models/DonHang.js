const mongoose = require('mongoose');

const donHangSchema = new mongoose.Schema({
    type: String,
    name: String,
    database: String,
    data: Array
}, {
    timestamps: true,
    collection: 'donhang',
    strict: false
});

module.exports = mongoose.model('DonHang', donHangSchema);