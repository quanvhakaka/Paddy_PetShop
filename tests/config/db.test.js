jest.mock('mongoose', () => ({ connect: jest.fn() }));

const mongoose = require('mongoose');
const connectDB = require('../../config/db');

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.MONGO_URI;
});

describe('connectDB', () => {
    it('connects using MONGO_URI when it is set', async () => {
        process.env.MONGO_URI = 'mongodb://example/shop';
        mongoose.connect.mockResolvedValue({ connection: { host: 'example' } });

        await connectDB();

        expect(mongoose.connect).toHaveBeenCalledWith('mongodb://example/shop', {});
    });

    it('falls back to the local database when MONGO_URI is absent', async () => {
        mongoose.connect.mockResolvedValue({ connection: { host: '127.0.0.1' } });

        await connectDB();

        expect(mongoose.connect).toHaveBeenCalledWith('mongodb://127.0.0.1:27017/shopthucung', {});
    });

    it('exits the process when the connection fails', async () => {
        mongoose.connect.mockRejectedValue(new Error('unreachable'));
        const exit = jest.spyOn(process, 'exit').mockImplementation(() => {});

        await connectDB();

        expect(exit).toHaveBeenCalledWith(1);
    });
});
