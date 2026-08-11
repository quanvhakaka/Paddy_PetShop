const { reset, mockRes, table, getDocs } = require('../helpers/dbMock');

jest.mock('mongoose', () => require('../helpers/dbMock').mongooseMock);
jest.mock('../../models/NguoiDung', () => require('../helpers/dbMock').makeModel('nguoidung'));

const NguoiDung = require('../../models/NguoiDung');
const { register, login, getUsers, updateUserRole } = require('../../controllers/authController');

const user = (overrides = {}) => ({
    MaNguoiDung: '1',
    TenNguoiDung: 'Nguyen Van A',
    MaVaiTro: '2',
    Email: 'a@paddy.vn',
    MatKhau: 'secret',
    SoDienThoai: '0900000001',
    DiaChi: '',
    TrangThai: '1',
    ...overrides
});

beforeEach(() => {
    reset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('register', () => {
    it('creates a customer account and persists it', async () => {
        reset({ nguoidung: [table('nguoidung', [user()])] });
        const res = mockRes();

        await register({ body: { fullName: 'Tran B', email: 'b@paddy.vn', phone: '0900000002', password: 'pw' } }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body).toEqual({ success: true, message: 'Đăng ký thành công' });

        const stored = getDocs('nguoidung')[0].data;
        expect(stored).toHaveLength(2);
        expect(stored[1]).toMatchObject({
            MaNguoiDung: '2',
            TenNguoiDung: 'Tran B',
            Email: 'b@paddy.vn',
            MatKhau: 'pw',
            SoDienThoai: '0900000002',
            MaVaiTro: '2',
            TrangThai: '1'
        });
    });

    it('initialises the table document when none exists yet', async () => {
        const res = mockRes();

        await register({ body: { fullName: 'Tran B', email: 'b@paddy.vn', phone: '0900000002', password: 'pw' } }, res);

        expect(res.statusCode).toBe(201);
        const docs = getDocs('nguoidung');
        expect(docs).toHaveLength(1);
        expect(docs[0].data[0]).toMatchObject({ MaNguoiDung: '1', Email: 'b@paddy.vn' });
    });

    it('rejects an email that is already registered', async () => {
        reset({ nguoidung: [table('nguoidung', [user()])] });
        const res = mockRes();

        await register({ body: { fullName: 'Other', email: 'a@paddy.vn', phone: '0900000003', password: 'pw' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'Email này đã được sử dụng!' });
        expect(getDocs('nguoidung')[0].data).toHaveLength(1);
    });

    it('returns 500 when the database lookup fails', async () => {
        NguoiDung.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await register({ body: {} }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ success: false, message: 'Lỗi server' });
    });
});

describe('login', () => {
    beforeEach(() => reset({ nguoidung: [table('nguoidung', [user({ MaVaiTro: '1' })])] }));

    it('authenticates by email and returns the public user payload', async () => {
        const res = mockRes();

        await login({ body: { email: 'a@paddy.vn', password: 'secret' } }, res);

        expect(res.statusCode).toBe(200);
        expect(res.body).toEqual({
            success: true,
            message: 'Đăng nhập thành công',
            user: {
                id: '1',
                fullName: 'Nguyen Van A',
                email: 'a@paddy.vn',
                phone: '0900000001',
                roleId: '1'
            }
        });
        expect(res.body.user).not.toHaveProperty('MatKhau');
    });

    it('authenticates when the phone number is used as identifier', async () => {
        const res = mockRes();

        await login({ body: { email: '0900000001', password: 'secret' } }, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.user.id).toBe('1');
    });

    it('returns 401 for a wrong password', async () => {
        const res = mockRes();

        await login({ body: { email: 'a@paddy.vn', password: 'nope' } }, res);

        expect(res.statusCode).toBe(401);
        expect(res.body).toEqual({ success: false, message: 'Mật khẩu không chính xác!' });
    });

    it('returns 404 for an unknown account', async () => {
        const res = mockRes();

        await login({ body: { email: 'ghost@paddy.vn', password: 'secret' } }, res);

        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ success: false, message: 'Tài khoản không tồn tại!' });
    });

    it('returns 404 when the user table is missing', async () => {
        reset();
        const res = mockRes();

        await login({ body: { email: 'a@paddy.vn', password: 'secret' } }, res);

        expect(res.statusCode).toBe(404);
    });

    it('returns 500 when the database lookup fails', async () => {
        NguoiDung.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await login({ body: { email: 'a@paddy.vn', password: 'secret' } }, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('getUsers', () => {
    it('maps stored users to the client shape without passwords', async () => {
        reset({ nguoidung: [table('nguoidung', [user(), user({ MaNguoiDung: '2', Email: 'b@paddy.vn' })])] });
        const res = mockRes();

        await getUsers({}, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.data).toEqual([
            { id: '1', fullName: 'Nguyen Van A', email: 'a@paddy.vn', phone: '0900000001', roleId: '2', status: '1' },
            { id: '2', fullName: 'Nguyen Van A', email: 'b@paddy.vn', phone: '0900000001', roleId: '2', status: '1' }
        ]);
    });

    it('returns an empty list when the table is missing', async () => {
        const res = mockRes();

        await getUsers({}, res);

        expect(res.body).toEqual({ success: true, data: [] });
    });

    it('returns 500 when the database lookup fails', async () => {
        NguoiDung.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await getUsers({}, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('updateUserRole', () => {
    beforeEach(() => reset({ nguoidung: [table('nguoidung', [user()])] }));

    it('promotes a user to admin and persists the change', async () => {
        const res = mockRes();

        await updateUserRole({ params: { id: '1' }, body: { roleId: 1 } }, res);

        expect(res.statusCode).toBe(200);
        expect(res.body).toEqual({ success: true, message: 'Cập nhật vai trò thành công' });
        expect(getDocs('nguoidung')[0].data[0].MaVaiTro).toBe('1');
    });

    it('returns 404 for an unknown user id', async () => {
        const res = mockRes();

        await updateUserRole({ params: { id: '99' }, body: { roleId: '1' } }, res);

        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ success: false, message: 'Không tìm thấy người dùng' });
    });

    it('returns 404 when the user table is missing', async () => {
        reset();
        const res = mockRes();

        await updateUserRole({ params: { id: '1' }, body: { roleId: '1' } }, res);

        expect(res.statusCode).toBe(404);
    });

    it('returns 500 when roleId is missing', async () => {
        const res = mockRes();

        await updateUserRole({ params: { id: '1' }, body: {} }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ success: false, message: 'Lỗi server' });
    });
});
