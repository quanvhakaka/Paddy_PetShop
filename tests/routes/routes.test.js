const express = require('express');
const request = require('supertest');

jest.mock('../../controllers/authController', () => ({
    register: (req, res) => res.json({ handler: 'register' }),
    login: (req, res) => res.json({ handler: 'login' }),
    getUsers: (req, res) => res.json({ handler: 'getUsers' }),
    updateUserRole: (req, res) => res.json({ handler: 'updateUserRole', params: req.params })
}));

jest.mock('../../controllers/danhGiaController', () => ({
    createReview: (req, res) => res.json({ handler: 'createReview' }),
    getProductReviews: (req, res) => res.json({ handler: 'getProductReviews', params: req.params }),
    getUserReviews: (req, res) => res.json({ handler: 'getUserReviews', params: req.params })
}));

jest.mock('../../controllers/DonHangController', () => ({
    getOrdersByUser: (req, res) => res.json({ handler: 'getOrdersByUser', params: req.params }),
    createOrder: (req, res) => res.json({ handler: 'createOrder' }),
    getAllOrders: (req, res) => res.json({ handler: 'getAllOrders' }),
    updateOrder: (req, res) => res.json({ handler: 'updateOrder', params: req.params })
}));

jest.mock('../../controllers/lichHenController', () => ({
    createAppointment: (req, res) => res.json({ handler: 'createAppointment' }),
    getAppointments: (req, res) => res.json({ handler: 'getAppointments' }),
    updateAppointmentStatus: (req, res) => res.json({ handler: 'updateAppointmentStatus', params: req.params }),
    deleteAppointment: (req, res) => res.json({ handler: 'deleteAppointment', params: req.params })
}));

jest.mock('../../controllers/sanphamController', () => ({
    getSanPhams: (req, res) => res.json({ handler: 'getSanPhams' }),
    createSanPham: (req, res) => res.json({ handler: 'createSanPham' }),
    updateSanPham: (req, res) => res.json({ handler: 'updateSanPham', params: req.params }),
    deleteSanPham: (req, res) => res.json({ handler: 'deleteSanPham', params: req.params }),
    getDanhMucs: (req, res) => res.json({ handler: 'getDanhMucs' }),
    getThuongHieus: (req, res) => res.json({ handler: 'getThuongHieus' }),
    createThuongHieu: (req, res) => res.json({ handler: 'createThuongHieu' }),
    updateThuongHieu: (req, res) => res.json({ handler: 'updateThuongHieu', params: req.params }),
    deleteThuongHieu: (req, res) => res.json({ handler: 'deleteThuongHieu', params: req.params }),
    getLoaiThuCungs: (req, res) => res.json({ handler: 'getLoaiThuCungs' }),
    migrateProductData: (req, res) => res.json({ handler: 'migrateProductData' })
}));

const app = express();
app.use(express.json());
app.use('/api/sanpham', require('../../routes/sanphamRoutes'));
app.use('/api/auth', require('../../routes/authRoutes'));
app.use('/api/donhang', require('../../routes/donHangRoutes'));
app.use('/api/danhgia', require('../../routes/danhGiaRoutes'));
app.use('/api/lichhen', require('../../routes/lichHenRoutes'));

describe('API routing', () => {
    it.each([
        ['post', '/api/auth/register', 'register'],
        ['post', '/api/auth/login', 'login'],
        ['get', '/api/auth/users', 'getUsers'],
        ['put', '/api/auth/users/1/role', 'updateUserRole'],

        ['post', '/api/danhgia', 'createReview'],
        ['get', '/api/danhgia/product/10', 'getProductReviews'],
        ['get', '/api/danhgia/user/1', 'getUserReviews'],

        ['get', '/api/donhang/user/1', 'getOrdersByUser'],
        ['post', '/api/donhang', 'createOrder'],
        ['get', '/api/donhang', 'getAllOrders'],
        ['put', '/api/donhang/1', 'updateOrder'],

        ['post', '/api/lichhen', 'createAppointment'],
        ['get', '/api/lichhen', 'getAppointments'],
        ['put', '/api/lichhen/APPT-1000/status', 'updateAppointmentStatus'],
        ['delete', '/api/lichhen/APPT-1000', 'deleteAppointment'],

        ['get', '/api/sanpham', 'getSanPhams'],
        ['post', '/api/sanpham', 'createSanPham'],
        ['put', '/api/sanpham/301', 'updateSanPham'],
        ['delete', '/api/sanpham/301', 'deleteSanPham'],
        ['post', '/api/sanpham/migrate-data', 'migrateProductData'],
        ['get', '/api/sanpham/danhmuc', 'getDanhMucs'],
        ['get', '/api/sanpham/thuonghieu', 'getThuongHieus'],
        ['post', '/api/sanpham/thuonghieu', 'createThuongHieu'],
        ['put', '/api/sanpham/thuonghieu/1', 'updateThuongHieu'],
        ['delete', '/api/sanpham/thuonghieu/1', 'deleteThuongHieu'],
        ['get', '/api/sanpham/loaithucung', 'getLoaiThuCungs']
    ])('%s %s is handled by %s', async (method, path, expected) => {
        const res = await request(app)[method](path).send({});

        expect(res.status).toBe(200);
        expect(res.body.handler).toBe(expected);
    });

    it('passes url parameters through to the handler', async () => {
        const res = await request(app).get('/api/donhang/user/42');

        expect(res.body.params).toEqual({ userId: '42' });
    });

    it('routes the fixed brand paths before the :id product paths', async () => {
        const res = await request(app).get('/api/sanpham/thuonghieu');

        expect(res.body.handler).toBe('getThuongHieus');
    });

    it('returns 404 for an unknown path', async () => {
        const res = await request(app).get('/api/sanpham/thuonghieu/1/unknown');

        expect(res.status).toBe(404);
    });
});

// Guard against the require path casing regression that crashed the server on
// case-sensitive filesystems.
describe('controller module resolution', () => {
    it('resolves every controller required by the routers', () => {
        jest.isolateModules(() => {
            expect(() => {
                require('../../routes/authRoutes');
                require('../../routes/danhGiaRoutes');
                require('../../routes/donHangRoutes');
                require('../../routes/lichHenRoutes');
                require('../../routes/sanphamRoutes');
            }).not.toThrow();
        });
    });
});
