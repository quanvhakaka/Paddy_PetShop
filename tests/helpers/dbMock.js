// In-memory stand-in for the MongoDB collections used by the controllers.
// The app stores each SQL-like "table" as a single document
// ({ type: "table", name: <table>, data: [...] }), accessed either through the
// mongoose models or directly via mongoose.connection.db.collection().

const store = {};

const clone = (value) => JSON.parse(JSON.stringify(value));

const reset = (initial = {}) => {
    Object.keys(store).forEach(key => delete store[key]);
    Object.entries(initial).forEach(([colName, docs]) => {
        store[colName] = clone(docs);
    });
};

const getDocs = (colName) => {
    if (!store[colName]) store[colName] = [];
    return store[colName];
};

const matches = (doc, query = {}) =>
    Object.entries(query).every(([key, value]) =>
        key === '_id' ? String(doc._id) === String(value) : doc[key] === value
    );

const applyUpdate = (doc, update) => {
    if (update.$set) Object.assign(doc, update.$set);
};

const collection = (colName) => {
    const docs = getDocs(colName);
    return {
        findOne: jest.fn(async (query) => docs.find(d => matches(d, query)) || null),
        insertOne: jest.fn(async (doc) => {
            const _id = doc._id || `${colName}-${docs.length + 1}`;
            docs.push({ ...doc, _id });
            return { insertedId: _id };
        }),
        updateOne: jest.fn(async (query, update) => {
            const doc = docs.find(d => matches(d, query));
            if (doc) applyUpdate(doc, update);
            return { matchedCount: doc ? 1 : 0 };
        })
    };
};

const mongooseMock = {
    connection: { db: { collection } }
};

// Mongoose document stand-in: writes made through save() land back in the store.
const makeModel = (colName) => {
    const persist = (instance) => {
        const docs = getDocs(colName);
        const existing = docs.find(d => matches(d, { type: instance.type, name: instance.name }));
        if (existing) {
            existing.data = instance.data;
        } else {
            docs.push({ type: instance.type, name: instance.name, database: instance.database, data: instance.data });
        }
    };

    function Model(props = {}) {
        Object.assign(this, props);
        if (!this.data) this.data = [];
        this.markModified = jest.fn();
        this.save = jest.fn(async () => {
            persist(this);
            return this;
        });
    }

    Model.findOne = jest.fn(async (query) => {
        const raw = getDocs(colName).find(d => matches(d, query));
        return raw ? new Model(raw) : null;
    });

    return Model;
};

// Minimal express response double.
const mockRes = () => {
    const res = {
        statusCode: 200,
        body: undefined,
        status: jest.fn((code) => {
            res.statusCode = code;
            return res;
        }),
        json: jest.fn((payload) => {
            res.body = payload;
            return res;
        })
    };
    return res;
};

const table = (name, data) => ({ type: 'table', name, database: 'shopthucung', data });

module.exports = { store, reset, collection, mongooseMock, makeModel, mockRes, table, getDocs };
