const { reset, mockRes, table, getDocs } = require('../helpers/dbMock');

jest.mock('mongoose', () => require('../helpers/dbMock').mongooseMock);
jest.mock('../../models/DonHang', () => require('../helpers/dbMock').makeModel('donhang'));

const { getOrdersByUser, createOrder, getAllOrders, updateOrder } = require('../../controllers/DonHangController');

const order = (overrides = {}) => ({
    MaDonHang: '1',
    MaNguoiDung: '1',
    TongTien: '235000.00',
    DiaChiNhan: '1 Le Loi',
    SoDienThoai: '0900000001',
    TrangThai: 'Đang xử lý',
    GhiChu: 'COD',
    NgayDat: '2024-01-01 10:00:00',
    NgayCapNhat: '2024-01-01 10:00:00',
    ...overrides
});

const detail = (overrides = {}) => ({
    MaChiTiet: '1',
    MaDonHang: '1',
    MaSanPham: '10',
    SoLuong: '2',
    DonGia: '100000.00',
    ThanhTien: '200000.00',
    ...overrides
});

const product = (overrides = {}) => ({
    MaSanPham: '10',
    id: 10,
    TenSanPham: 'Hạt cho mèo',
    HinhAnh: 'meo.png',
    Gia: 100000,
    ...overrides
});

const seedOrders = (extra = {}) => reset({
    donhang: [table('donhang', [order()])],
    chitietdonhang: [table('chitietdonhang', [detail()])],
    sanpham: [table('sanpham', [product()])],
    nguoidung: [table('nguoidung', [{ MaNguoiDung: '1', TenNguoiDung: 'Nguyen Van A', Email: 'a@paddy.vn', SoDienThoai: '0900000001' }])],
    ...extra
});

beforeEach(() => {
    reset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('getOrdersByUser', () => {
    it('joins order details with products and maps to the client shape', async () => {
        seedOrders();
        const res = mockRes();

        await getOrdersByUser({ params: { userId: '1' } }, res);

        expect(res.body.success).toBe(true);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0]).toMatchObject({
            id: '1',
            userId: '1',
            tongTien: 235000,
            trangThai: 'Đang xử lý',
            diaChi: '1 Le Loi',
            phuongThucThanhToan: 'Thanh toán khi nhận hàng (COD)'
        });
        expect(res.body.data[0].sanPham[0]).toEqual({
            id: 10,
            ten: 'Hạt cho mèo',
            gia: 100000,
            soLuong: 2,
            hinhAnh: 'img/meo.png'
        });
    });

    it('reports bank transfer orders as such and keeps absolute image urls', async () => {
        seedOrders({
            donhang: [table('donhang', [order({ GhiChu: 'Banking' })])],
            sanpham: [table('sanpham', [product({ HinhAnh: 'https://cdn/meo.png' })])]
        });
        const res = mockRes();

        await getOrdersByUser({ params: { userId: '1' } }, res);

        expect(res.body.data[0].phuongThucThanhToan).toBe('Chuyển khoản Ngân hàng (Ví/ATM)');
        expect(res.body.data[0].sanPham[0].hinhAnh).toBe('https://cdn/meo.png');
    });

    it('falls back to a placeholder name when the product is unknown', async () => {
        seedOrders({ sanpham: [table('sanpham', [])] });
        const res = mockRes();

        await getOrdersByUser({ params: { userId: '1' } }, res);

        expect(res.body.data[0].sanPham[0].ten).toBe('Sản phẩm #10');
    });

    it('returns other users orders sorted by descending id', async () => {
        seedOrders({
            donhang: [table('donhang', [order({ MaDonHang: '1' }), order({ MaDonHang: '3' }), order({ MaDonHang: '2', MaNguoiDung: '2' })])]
        });
        const res = mockRes();

        await getOrdersByUser({ params: { userId: '1' } }, res);

        expect(res.body.data.map(o => o.id)).toEqual(['3', '1']);
    });

    it('seeds demo orders for a user with no order history', async () => {
        seedOrders({ donhang: [table('donhang', [order({ MaNguoiDung: '2' })])] });
        const res = mockRes();

        await getOrdersByUser({ params: { userId: '1' } }, res);

        expect(res.body.data).toHaveLength(2);
        expect(res.body.data.every(o => o.userId === '1')).toBe(true);
        expect(getDocs('donhang')[0].data.filter(o => o.MaNguoiDung === '1')).toHaveLength(2);
    });

    it('returns 500 when the user id is missing', async () => {
        const res = mockRes();

        await getOrdersByUser({ params: {} }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });
});

describe('createOrder', () => {
    it('creates the order plus one detail row per product', async () => {
        seedOrders();
        const res = mockRes();

        await createOrder({
            body: {
                userId: 1,
                sanPham: [{ id: 10, soLuong: 2, gia: 100000 }, { id: 11, soLuong: 1, gia: 35000 }],
                tongTien: 235000,
                diaChi: '1 Le Loi',
                soDienThoai: '0900000009',
                phuongThucThanhToan: 'COD'
            }
        }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data.id).toBe('2');

        const storedOrder = getDocs('donhang')[0].data.find(o => o.MaDonHang === '2');
        expect(storedOrder).toMatchObject({
            MaNguoiDung: '1',
            TongTien: '235000.00',
            DiaChiNhan: '1 Le Loi',
            SoDienThoai: '0900000009',
            TrangThai: 'Đang xử lý',
            GhiChu: 'COD'
        });

        const details = getDocs('chitietdonhang')[0].data.filter(d => d.MaDonHang === '2');
        expect(details).toHaveLength(2);
        expect(details[0]).toMatchObject({ MaChiTiet: '2', MaSanPham: '10', SoLuong: '2', DonGia: '100000.00', ThanhTien: '200000.00' });
        expect(details[1]).toMatchObject({ MaChiTiet: '3', MaSanPham: '11', ThanhTien: '35000.00' });
    });

    it('defaults the phone number to an empty string', async () => {
        const res = mockRes();

        await createOrder({
            body: { userId: 1, sanPham: [{ id: 10, soLuong: 1, gia: 100000 }], tongTien: 100000, diaChi: '1 Le Loi', phuongThucThanhToan: 'COD' }
        }, res);

        expect(res.statusCode).toBe(201);
        expect(getDocs('donhang')[0].data[0].SoDienThoai).toBe('');
    });

    it('returns 500 when the payload is invalid', async () => {
        const res = mockRes();

        await createOrder({ body: { userId: 1, tongTien: 1000, diaChi: 'x' } }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });
});

describe('getAllOrders', () => {
    it('maps orders for the admin view including customer info', async () => {
        seedOrders();
        const res = mockRes();

        await getAllOrders({}, res);

        expect(res.body.data[0]).toMatchObject({
            id: '1',
            customerName: 'Nguyen Van A',
            customerEmail: 'a@paddy.vn',
            customerPhone: '0900000001',
            shippingAddress: '1 Le Loi',
            paymentMethod: 'cod',
            totalPrice: 235000,
            status: 'pending'
        });
        expect(res.body.data[0].items[0]).toMatchObject({ id: 10, title: 'Hạt cho mèo', price: 100000, quantity: 2, img: 'img/meo.png' });
    });

    it('uses guest placeholders when the customer is unknown', async () => {
        seedOrders({ nguoidung: [table('nguoidung', [])] });
        const res = mockRes();

        await getAllOrders({}, res);

        expect(res.body.data[0]).toMatchObject({ customerName: 'Khách hàng #1', customerEmail: 'guest@paddy.vn' });
    });

    it.each([
        ['Đang giao', 'shipping'],
        ['Đã giao', 'completed'],
        ['đã nhận hàng', 'completed'],
        ['Đã hủy', 'cancelled'],
        ['Đang xử lý', 'pending']
    ])('maps status "%s" to "%s"', async (trangThai, expected) => {
        seedOrders({ donhang: [table('donhang', [order({ TrangThai: trangThai })])] });
        const res = mockRes();

        await getAllOrders({}, res);

        expect(res.body.data[0].status).toBe(expected);
    });

    it.each([
        ['Chuyển khoản Ngân hàng (Ví/ATM)', 'banking'],
        ['Banking', 'banking'],
        ['Thanh toán khi nhận hàng (COD)', 'cod']
    ])('maps note "%s" to payment method "%s"', async (ghiChu, expected) => {
        seedOrders({ donhang: [table('donhang', [order({ GhiChu: ghiChu })])] });
        const res = mockRes();

        await getAllOrders({}, res);

        expect(res.body.data[0].paymentMethod).toBe(expected);
    });

    it('sorts orders by descending id', async () => {
        seedOrders({ donhang: [table('donhang', [order({ MaDonHang: '2' }), order({ MaDonHang: '10' }), order({ MaDonHang: '1' })])] });
        const res = mockRes();

        await getAllOrders({}, res);

        expect(res.body.data.map(o => o.id)).toEqual(['10', '2', '1']);
    });
});

describe('updateOrder', () => {
    const req = (id, body) => ({ params: { id }, body });

    it('returns 404 for an unknown order', async () => {
        seedOrders();
        const res = mockRes();

        await updateOrder(req('99', { status: 'shipping' }), res);

        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ success: false, message: 'Không tìm thấy đơn hàng!' });
    });

    it.each([
        ['shipping', 'Đang giao'],
        ['cancelled', 'Đã hủy']
    ])('allows a pending order to move to %s', async (status, expected) => {
        seedOrders();
        const res = mockRes();

        await updateOrder(req('1', { status }), res);

        expect(res.body.success).toBe(true);
        expect(getDocs('donhang')[0].data[0].TrangThai).toBe(expected);
    });

    it('rejects jumping straight from pending to completed', async () => {
        seedOrders();
        const res = mockRes();

        await updateOrder(req('1', { status: 'completed' }), res);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Đơn hàng đang xử lý chỉ có thể chuyển sang Đang giao hoặc Đã hủy!');
        expect(getDocs('donhang')[0].data[0].TrangThai).toBe('Đang xử lý');
    });

    it('allows a shipping order to complete', async () => {
        seedOrders({ donhang: [table('donhang', [order({ TrangThai: 'Đang giao' })])] });
        const res = mockRes();

        await updateOrder(req('1', { status: 'completed' }), res);

        expect(res.body.success).toBe(true);
        expect(getDocs('donhang')[0].data[0].TrangThai).toBe('Đã giao');
    });

    it('refuses to change a delivered order', async () => {
        seedOrders({ donhang: [table('donhang', [order({ TrangThai: 'Đã giao' })])] });
        const res = mockRes();

        await updateOrder(req('1', { status: 'cancelled' }), res);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Đơn hàng đã giao, không thể thay đổi trạng thái!');
    });

    it('refuses to change a cancelled order', async () => {
        seedOrders({ donhang: [table('donhang', [order({ TrangThai: 'Đã hủy' })])] });
        const res = mockRes();

        await updateOrder(req('1', { status: 'shipping' }), res);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Đơn hàng đã hủy, không thể thay đổi trạng thái!');
    });

    it('updates address, phone and payment method', async () => {
        seedOrders();
        const res = mockRes();

        await updateOrder(req('1', { shippingAddress: '99 Nguyen Trai', customerPhone: '0911111111', paymentMethod: 'banking' }), res);

        const stored = getDocs('donhang')[0].data[0];
        expect(stored).toMatchObject({
            DiaChiNhan: '99 Nguyen Trai',
            SoDienThoai: '0911111111',
            GhiChu: 'Chuyển khoản Ngân hàng (Ví/ATM)'
        });
        expect(stored.NgayCapNhat).not.toBe('2024-01-01 10:00:00');
    });

    it('replaces order items and recalculates the total', async () => {
        seedOrders();
        const res = mockRes();

        await updateOrder(req('1', { items: [{ id: 20, quantity: 3, price: 50000 }] }), res);

        const details = getDocs('chitietdonhang')[0].data;
        expect(details).toHaveLength(1);
        expect(details[0]).toMatchObject({ MaDonHang: '1', MaSanPham: '20', SoLuong: '3', DonGia: '50000.00', ThanhTien: '150000.00' });
        expect(getDocs('donhang')[0].data[0].TongTien).toBe('150000.00');
    });

    it('returns 500 when the items payload is malformed', async () => {
        seedOrders();
        const res = mockRes();

        await updateOrder(req('1', { items: [{ id: 20 }] }), res);

        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });
});
