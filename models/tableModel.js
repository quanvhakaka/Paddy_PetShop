const mongoose = require('mongoose');

const { DATABASE_NAME } = require('../utils/tableDoc');

// Các collection đều dùng chung 1 schema: document "table" chứa mảng data
const createTableModel = (modelName, collection) => {
    const schema = new mongoose.Schema({
        type: { type: String, default: 'table' },
        name: { type: String, default: collection },
        database: { type: String, default: DATABASE_NAME },
        data: { type: Array, default: [] }
    }, {
        timestamps: true,
        collection,
        strict: false
    });

    return mongoose.model(modelName, schema);
};

module.exports = createTableModel;
