const mongoose = require('mongoose');

const nguoiDungSchema = new mongoose.Schema({
    type: String,
    name: String,
    database: String,
    data: Array
}, {
    timestamps: true,
    collection: 'nguoidung',
    strict: false
});

module.exports = mongoose.model('NguoiDung', nguoiDungSchema);
