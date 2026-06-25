const mongoose = require('mongoose');

const lichHenSchema = new mongoose.Schema({
    type: { type: String, default: 'table' },
    name: { type: String, default: 'lichhen' },
    database: { type: String, default: 'shopthucung' },
    data: { type: Array, default: [] }
}, {
    timestamps: true,
    collection: 'lichhen',
    strict: false
});

module.exports = mongoose.model('LichHen', lichHenSchema);
