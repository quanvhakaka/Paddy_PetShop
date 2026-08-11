const { reset, mockRes, table, getDocs } = require('../helpers/dbMock');

jest.mock('mongoose', () => require('../helpers/dbMock').mongooseMock);
jest.mock('../../models/LichHen', () => require('../helpers/dbMock').makeModel('lichhen'));

const {
    createAppointment,
    getAppointments,
    updateAppointmentStatus,
    deleteAppointment
} = require('../../controllers/lichHenController');

const validBody = {
    userId: 'guest',
    customerName: 'Nguyen Van A',
    customerPhone: '0900000001',
    customerEmail: 'a@paddy.vn',
    address: '1 Le Loi',
    petName: 'Corgi',
    petType: 'dog',
    petAge: '3',
    services: ['bath'],
    date: '2024-05-20',
    branch: 'branch1',
    time: '09:30',
    notes: 'Nhẹ tay',
    price: '150000'
};

const services = [
    { MaDichVu: '1', TenDichVu: 'Tắm chó', Gia: '100000' },
    { MaDichVu: '2', TenDichVu: 'Tắm mèo', Gia: '120000' },
    { MaDichVu: '3', TenDichVu: 'Cắt tỉa lông', Gia: '200000' },
    { MaDichVu: '4', TenDichVu: 'Khám sức khỏe', Gia: '300000' }
];

const appointments = () => getDocs('lichhen')[0].data;

beforeEach(() => {
    reset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('createAppointment', () => {
    it.each(['customerName', 'customerPhone', 'address', 'petName', 'petType', 'date', 'branch', 'time'])(
        'returns 400 when %s is missing',
        async (field) => {
            const res = mockRes();

            await createAppointment({ body: { ...validBody, [field]: '' } }, res);

            expect(res.statusCode).toBe(400);
            expect(res.body).toEqual({ success: false, message: 'Vui lòng nhập đầy đủ thông tin bắt buộc!' });
        }
    );

    it('returns 400 when no service is selected', async () => {
        const res = mockRes();

        await createAppointment({ body: { ...validBody, services: [] } }, res);

        expect(res.statusCode).toBe(400);
    });

    it('creates the appointment with relational and flat fields', async () => {
        reset({ dichvu: [table('dichvu', services)] });
        const res = mockRes();

        await createAppointment({ body: validBody }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data).toMatchObject({
            customerName: 'Nguyen Van A',
            petAge: 3,
            price: 150000,
            status: 'pending',
            TrangThai: 'Chờ xác nhận',
            MaLichHen: '1',
            dateTime: '20/05/2024 09:30',
            ThoiGianBatDau: '2024-05-20 09:30:00',
            ThoiGianKetThuc: '2024-05-20 10:30:00'
        });
        expect(res.body.data.id).toMatch(/^APPT-\d{4}$/);
        expect(appointments()).toHaveLength(1);
    });

    it('registers a guest as a new user and pet', async () => {
        const res = mockRes();

        await createAppointment({ body: validBody }, res);

        const users = getDocs('nguoidung')[0].data;
        expect(users).toHaveLength(1);
        expect(users[0]).toMatchObject({ MaNguoiDung: '1', TenNguoiDung: 'Nguyen Van A', MaVaiTro: '2', MatKhau: '', DiaChi: '1 Le Loi' });

        const pets = getDocs('thucung')[0].data;
        expect(pets).toEqual([expect.objectContaining({ MaThuCung: '1', MaNguoiDung: '1', LoaiThuCung: 'Chó', GiongLoai: 'Corgi' })]);
    });

    it('reuses an existing user matched by phone number and their pet', async () => {
        reset({
            nguoidung: [table('nguoidung', [{ MaNguoiDung: '7', TenNguoiDung: 'Nguyen Van A', SoDienThoai: '0900000001', Email: 'a@paddy.vn' }])],
            thucung: [table('thucung', [{ MaThuCung: '4', MaNguoiDung: '7', GiongLoai: 'Corgi', LoaiThuCung: 'Chó' }])]
        });
        const res = mockRes();

        await createAppointment({ body: validBody }, res);

        expect(res.body.data).toMatchObject({ MaNguoiDung: '7', MaThuCung: '4' });
        expect(getDocs('nguoidung')[0].data).toHaveLength(1);
        expect(getDocs('thucung')[0].data).toHaveLength(1);
    });

    it('keeps the logged in user id without creating a guest account', async () => {
        const res = mockRes();

        await createAppointment({ body: { ...validBody, userId: 42 } }, res);

        expect(res.body.data.MaNguoiDung).toBe('42');
        expect(getDocs('nguoidung')[0].data).toHaveLength(0);
    });

    it.each([
        ['cat', 'Mèo'],
        ['rabbit', 'Thỏ'],
        ['mèo', 'Mèo'],
        ['thỏ', 'Thỏ'],
        ['hamster', 'Khác']
    ])('translates pet type "%s" to "%s"', async (petType, expected) => {
        const res = mockRes();

        await createAppointment({ body: { ...validBody, petType } }, res);

        expect(getDocs('thucung')[0].data[0].LoaiThuCung).toBe(expected);
    });

    it('numbers new appointments after the highest existing id, including APPT- prefixed ones', async () => {
        reset({ lichhen: [table('lichhen', [{ MaLichHen: '5' }, { id: 'APPT-1234' }])] });
        const res = mockRes();

        await createAppointment({ body: validBody }, res);

        expect(res.body.data.MaLichHen).toBe('1235');
        expect(appointments()[0].MaLichHen).toBe('1235'); // newest first
    });

    it.each([
        ['bath', 'dog', '1'],
        ['bath', 'cat', '2'],
        ['grooming', 'dog', '3'],
        ['nail', 'dog', '3'],
        ['spa', 'dog', '4'],
        ['ears', 'dog', '1'],
        ['teeth', 'dog', '1'],
        ['unknown', 'dog', '1']
    ])('maps service "%s" for a %s to MaDichVu %s', async (service, petType, expected) => {
        reset({ dichvu: [table('dichvu', services)] });
        const res = mockRes();

        await createAppointment({ body: { ...validBody, services: [service], petType } }, res);

        const details = getDocs('chitietlichhen')[0].data;
        expect(details[0]).toMatchObject({ MaLichHen: '1', MaDichVu: expected });
        expect(details[0].Gia).toBe(services.find(s => s.MaDichVu === expected).Gia);
    });

    it('stores a null price when the service is not in the catalogue', async () => {
        const res = mockRes();

        await createAppointment({ body: validBody }, res);

        expect(getDocs('chitietlichhen')[0].data[0].Gia).toBeNull();
    });

    it('returns 500 when the time cannot be parsed', async () => {
        const res = mockRes();

        await createAppointment({ body: { ...validBody, time: 9 } }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ success: false, message: 'Lỗi kết nối máy chủ!' });
    });
});

describe('getAppointments', () => {
    it('returns already-flat appointments untouched', async () => {
        const flat = { id: 'APPT-1000', customerName: 'Nguyen Van A', status: 'pending' };
        reset({ lichhen: [table('lichhen', [flat])] });
        const res = mockRes();

        await getAppointments({}, res);

        expect(res.body.data).toEqual([flat]);
    });

    it('joins relational appointments with users, pets and services', async () => {
        reset({
            lichhen: [table('lichhen', [{
                MaLichHen: '1',
                MaNguoiDung: '1',
                MaThuCung: '1',
                ThoiGianBatDau: '2024-05-20 09:30:00',
                ThoiGianKetThuc: '2024-05-20 10:30:00',
                TrangThai: 'Đã xác nhận'
            }])],
            nguoidung: [table('nguoidung', [{ MaNguoiDung: '1', TenNguoiDung: 'Nguyen Van A', SoDienThoai: '0900000001', Email: 'a@paddy.vn', DiaChi: '1 Le Loi' }])],
            thucung: [table('thucung', [{ MaThuCung: '1', GiongLoai: 'Corgi', LoaiThuCung: 'Mèo' }])],
            chitietlichhen: [table('chitietlichhen', [{ MaChiTiet: '1', MaLichHen: '1', MaDichVu: '3' }])],
            dichvu: [table('dichvu', services)]
        });
        const res = mockRes();

        await getAppointments({}, res);

        expect(res.body.data[0]).toMatchObject({
            id: 'APPT-1',
            customerName: 'Nguyen Van A',
            customerPhone: '0900000001',
            address: '1 Le Loi',
            petName: 'Corgi',
            petType: 'cat',
            services: ['grooming'],
            dateTime: '20/05/2024 09:30',
            price: 200000,
            status: 'confirmed'
        });
    });

    it('falls back to placeholders and the default price estimate', async () => {
        reset({ lichhen: [table('lichhen', [{ MaLichHen: '2', MaNguoiDung: '9', MaThuCung: '8', TrangThai: 'Hoàn thành' }])] });
        const res = mockRes();

        await getAppointments({}, res);

        expect(res.body.data[0]).toMatchObject({
            customerName: 'Khách hàng #9',
            petName: 'Thú cưng #8',
            petType: 'dog',
            price: 150000,
            status: 'completed',
            services: []
        });
    });

    it.each([
        ['Chờ xác nhận', 'pending'],
        ['Đã xác nhận', 'confirmed'],
        ['Hoàn thành', 'completed'],
        ['Đã hủy', 'cancelled']
    ])('maps TrangThai "%s" to status "%s"', async (trangThai, expected) => {
        reset({ lichhen: [table('lichhen', [{ MaLichHen: '1', TrangThai: trangThai }])] });
        const res = mockRes();

        await getAppointments({}, res);

        expect(res.body.data[0].status).toBe(expected);
    });

    it('generates an id when MaLichHen is absent', async () => {
        reset({ lichhen: [table('lichhen', [{ MaNguoiDung: '1' }])] });
        const res = mockRes();

        await getAppointments({}, res);

        expect(res.body.data[0].id).toMatch(/^APPT-\d{4}$/);
    });

    it('returns an empty list when nothing is booked', async () => {
        const res = mockRes();

        await getAppointments({}, res);

        expect(res.body).toEqual({ success: true, data: [] });
    });
});

describe('updateAppointmentStatus', () => {
    beforeEach(() => reset({
        lichhen: [table('lichhen', [{ id: 'APPT-1000', MaLichHen: '1', TrangThai: 'Chờ xác nhận', status: 'pending' }])]
    }));

    it('rejects an unknown status', async () => {
        const res = mockRes();

        await updateAppointmentStatus({ params: { id: 'APPT-1000' }, body: { status: 'archived' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'Trạng thái không hợp lệ!' });
    });

    it.each([
        ['pending', 'Chờ xác nhận'],
        ['confirmed', 'Đã xác nhận'],
        ['completed', 'Hoàn thành'],
        ['cancelled', 'Đã hủy']
    ])('sets status %s and persists TrangThai "%s"', async (status, expected) => {
        const res = mockRes();

        await updateAppointmentStatus({ params: { id: 'APPT-1000' }, body: { status } }, res);

        expect(res.body.success).toBe(true);
        expect(appointments()[0]).toMatchObject({ status, TrangThai: expected });
        expect(appointments()[0].updatedAt).toBeDefined();
    });

    it('finds the appointment by MaLichHen as well', async () => {
        const res = mockRes();

        await updateAppointmentStatus({ params: { id: '1' }, body: { status: 'confirmed' } }, res);

        expect(res.body.success).toBe(true);
        expect(appointments()[0].TrangThai).toBe('Đã xác nhận');
    });

    it('returns 404 for an unknown appointment', async () => {
        const res = mockRes();

        await updateAppointmentStatus({ params: { id: 'APPT-9999' }, body: { status: 'confirmed' } }, res);

        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ success: false, message: 'Không tìm thấy lịch hẹn!' });
    });
});

describe('deleteAppointment', () => {
    beforeEach(() => reset({
        lichhen: [table('lichhen', [
            { id: 'APPT-1000', MaLichHen: '1' },
            { id: 'APPT-2000', MaLichHen: '2' }
        ])],
        chitietlichhen: [table('chitietlichhen', [
            { MaChiTiet: '1', MaLichHen: '1' },
            { MaChiTiet: '2', MaLichHen: '2' }
        ])]
    }));

    it('removes the appointment together with its service details', async () => {
        const res = mockRes();

        await deleteAppointment({ params: { id: 'APPT-1000' } }, res);

        expect(res.body).toEqual({ success: true, message: 'Xóa lịch hẹn thành công!' });
        expect(appointments().map(a => a.MaLichHen)).toEqual(['2']);
        expect(getDocs('chitietlichhen')[0].data.map(d => d.MaLichHen)).toEqual(['2']);
    });

    it('returns 404 for an unknown appointment', async () => {
        const res = mockRes();

        await deleteAppointment({ params: { id: 'APPT-9999' } }, res);

        expect(res.statusCode).toBe(404);
        expect(appointments()).toHaveLength(2);
    });

    it('skips detail cleanup when the appointment has no MaLichHen', async () => {
        reset({
            lichhen: [table('lichhen', [{ id: 'APPT-3000' }])],
            chitietlichhen: [table('chitietlichhen', [{ MaChiTiet: '1', MaLichHen: '1' }])]
        });
        const res = mockRes();

        await deleteAppointment({ params: { id: 'APPT-3000' } }, res);

        expect(res.body.success).toBe(true);
        expect(getDocs('chitietlichhen')[0].data).toHaveLength(1);
    });
});
