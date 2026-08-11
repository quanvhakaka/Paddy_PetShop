const { reset, mockRes, table, getDocs } = require('../helpers/dbMock');

jest.mock('mongoose', () => require('../helpers/dbMock').mongooseMock);
jest.mock('../../models/SanPham', () => require('../helpers/dbMock').makeModel('sanpham'));

const SanPham = require('../../models/SanPham');
const { createReview, getProductReviews, getUserReviews } = require('../../controllers/danhGiaController');

const review = (overrides = {}) => ({
    MaDanhGia: '1',
    MaNguoiDung: '1',
    MaSanPham: '10',
    SoSao: '4',
    NoiDung: 'Sản phẩm tốt',
    MaDonHang: '5',
    NgayDanhGia: '2024-01-01 10:00:00',
    ...overrides
});

const validBody = {
    userId: 1,
    userName: 'Nguyen Van A',
    productId: 10,
    rating: 5,
    noiDung: 'Rất tốt',
    orderId: 5
};

beforeEach(() => {
    reset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('createReview', () => {
    it.each([
        ['userId', 'userId'],
        ['productId', 'productId'],
        ['rating', 'rating'],
        ['noiDung', 'noiDung'],
        ['orderId', 'orderId']
    ])('returns 400 when %s is missing', async (_label, field) => {
        const body = { ...validBody, [field]: undefined };
        const res = mockRes();

        await createReview({ body }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'Thiếu thông tin đánh giá!' });
    });

    it('stores the review with an incremented id and stringified fields', async () => {
        reset({ danhgiasanpham: [table('danhgiasanpham', [review({ MaDanhGia: '7' })])] });
        const res = mockRes();

        await createReview({ body: { ...validBody, orderId: 6 } }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data).toMatchObject({
            MaDanhGia: '8',
            MaNguoiDung: '1',
            MaSanPham: '10',
            SoSao: '5',
            NoiDung: 'Rất tốt',
            MaDonHang: '6'
        });
        expect(getDocs('danhgiasanpham')[0].data).toHaveLength(2);
    });

    it('creates the review table when it does not exist', async () => {
        const res = mockRes();

        await createReview({ body: validBody }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data.MaDanhGia).toBe('1');
        expect(getDocs('danhgiasanpham')[0].data).toHaveLength(1);
    });

    it('rejects a second review for the same product in the same order', async () => {
        reset({ danhgiasanpham: [table('danhgiasanpham', [review()])] });
        const res = mockRes();

        await createReview({ body: validBody }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'Bạn đã đánh giá sản phẩm này cho đơn hàng này rồi!' });
        expect(getDocs('danhgiasanpham')[0].data).toHaveLength(1);
    });

    it('recomputes the product average rating rounded to one decimal', async () => {
        reset({
            danhgiasanpham: [table('danhgiasanpham', [review({ SoSao: '4' }), review({ MaDanhGia: '2', SoSao: '3', MaNguoiDung: '2' })])],
            sanpham: [table('sanpham', [{ MaSanPham: '10', id: 10, rating: 5 }])]
        });
        const res = mockRes();

        // Existing ratings 4 and 3 plus the new 5 => 4 exactly
        await createReview({ body: { ...validBody, orderId: 9 } }, res);

        expect(res.statusCode).toBe(201);
        expect(getDocs('sanpham')[0].data[0].rating).toBe(4);
    });

    it('rounds a fractional average to one decimal place', async () => {
        reset({
            danhgiasanpham: [table('danhgiasanpham', [review({ SoSao: '4' })])],
            sanpham: [table('sanpham', [{ MaSanPham: '10', id: 10, rating: 5 }])]
        });
        const res = mockRes();

        // Ratings 4 and 5 => 4.5
        await createReview({ body: { ...validBody, orderId: 9 } }, res);

        expect(getDocs('sanpham')[0].data[0].rating).toBe(4.5);
    });

    it('still succeeds when the product is not found', async () => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '99', id: 99, rating: 5 }])] });
        const res = mockRes();

        await createReview({ body: validBody }, res);

        expect(res.statusCode).toBe(201);
        expect(getDocs('sanpham')[0].data[0].rating).toBe(5);
    });

    it('returns 500 with the error message when persisting fails', async () => {
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await createReview({ body: validBody }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ success: false, message: 'db down' });
    });
});

describe('getProductReviews', () => {
    it('returns only the reviews of the requested product in client format', async () => {
        reset({
            danhgiasanpham: [table('danhgiasanpham', [
                review(),
                review({ MaDanhGia: '2', MaSanPham: '11' })
            ])]
        });
        const res = mockRes();

        await getProductReviews({ params: { productId: 10 } }, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.data).toEqual([{
            id: '1',
            userId: '1',
            productId: 10,
            rating: 4,
            noiDung: 'Sản phẩm tốt',
            orderId: '5',
            createdAt: '2024-01-01 10:00:00'
        }]);
    });

    it('returns an empty list when the product has no reviews', async () => {
        const res = mockRes();

        await getProductReviews({ params: { productId: '10' } }, res);

        expect(res.body).toEqual({ success: true, data: [] });
    });

    it('returns 500 when the product id is missing', async () => {
        reset({ danhgiasanpham: [table('danhgiasanpham', [review()])] });
        const res = mockRes();

        await getProductReviews({ params: {} }, res);

        expect(res.statusCode).toBe(500);
        expect(res.body.success).toBe(false);
    });
});

describe('getUserReviews', () => {
    it('returns only the reviews written by the requested user', async () => {
        reset({
            danhgiasanpham: [table('danhgiasanpham', [
                review(),
                review({ MaDanhGia: '2', MaNguoiDung: '2' })
            ])]
        });
        const res = mockRes();

        await getUserReviews({ params: { userId: '1' } }, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0]).toMatchObject({ id: '1', userId: '1', productId: 10, rating: 4 });
    });

    it('returns 500 when the user id is missing', async () => {
        reset({ danhgiasanpham: [table('danhgiasanpham', [review()])] });
        const res = mockRes();

        await getUserReviews({ params: {} }, res);

        expect(res.statusCode).toBe(500);
    });
});
