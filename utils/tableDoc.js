const mongoose = require('mongoose');

const DATABASE_NAME = 'shopthucung';

// Mọi collection trong DB đều lưu 1 document dạng { type: "table", name, database, data: [] }
const tableFilter = (typeName) => ({ type: 'table', name: typeName });

const emptyTableDoc = (typeName) => ({
    type: 'table',
    name: typeName,
    database: DATABASE_NAME,
    data: []
});

// Lấy document (tạo mới nếu chưa có) qua driver mongodb
const getCollectionDataDoc = async (colName, typeName = colName) => {
    const col = mongoose.connection.db.collection(colName);
    let doc = await col.findOne(tableFilter(typeName));
    if (!doc) {
        doc = emptyTableDoc(typeName);
        const result = await col.insertOne(doc);
        doc._id = result.insertedId;
    }
    if (!doc.data) doc.data = [];
    return doc;
};

// Chỉ đọc: trả về null nếu collection chưa có document nào
const findCollectionDataDoc = async (colName, typeName = colName) => {
    const col = mongoose.connection.db.collection(colName);
    return col.findOne(tableFilter(typeName));
};

const saveCollectionDataDoc = async (colName, data, typeName = colName) => {
    const col = mongoose.connection.db.collection(colName);
    await col.updateOne(tableFilter(typeName), { $set: { data } });
};

// Trả về cả collection và document để cập nhật theo _id
const getCollection = async (colName, typeName = colName) => {
    const col = mongoose.connection.db.collection(colName);
    const doc = await getCollectionDataDoc(colName, typeName);
    return { col, doc };
};

// Lấy document qua mongoose model (tạo instance mới nếu chưa có)
const getModelDataDoc = async (Model, typeName) => {
    const doc = await Model.findOne(tableFilter(typeName));
    if (!doc) return new Model(emptyTableDoc(typeName));
    if (!doc.data) doc.data = [];
    return doc;
};

const saveModelDataDoc = async (doc) => {
    doc.markModified('data');
    await doc.save();
};

// Sinh id kế tiếp cho mảng bản ghi (id lưu dạng chuỗi số).
// Mỗi "field" là tên field hoặc hàm lấy giá trị từ bản ghi.
const nextId = (rows, ...fields) => {
    const max = (rows || []).reduce((acc, row) => {
        for (const field of fields) {
            const raw = typeof field === 'function' ? field(row) : row && row[field];
            const num = Number(raw);
            if (raw !== undefined && raw !== null && raw !== '' && !Number.isNaN(num)) {
                acc = Math.max(acc, num);
            }
        }
        return acc;
    }, 0);
    return (max + 1).toString();
};

module.exports = {
    DATABASE_NAME,
    getCollectionDataDoc,
    findCollectionDataDoc,
    saveCollectionDataDoc,
    getCollection,
    getModelDataDoc,
    saveModelDataDoc,
    nextId
};
