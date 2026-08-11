const DanhGia = require('../../models/DanhGia');
const DonHang = require('../../models/DonHang');
const LichHen = require('../../models/LichHen');
const NguoiDung = require('../../models/NguoiDung');
const SanPham = require('../../models/SanPham');

describe('table-style models', () => {
    it.each([
        [DonHang, 'donhang'],
        [LichHen, 'lichhen'],
        [NguoiDung, 'nguoidung'],
        [SanPham, 'sanpham']
    ])('%# stores the shop table document in the %s collection', (Model, collectionName) => {
        expect(Model.collection.collectionName).toBe(collectionName);
        expect(Model.schema.options.strict).toBe(false);
        expect(Model.schema.options.timestamps).toBe(true);
        expect(Object.keys(Model.schema.paths)).toEqual(expect.arrayContaining(['type', 'name', 'database', 'data']));
    });

    it('defaults a new LichHen document to an empty shop table', () => {
        const doc = new LichHen();

        expect(doc.type).toBe('table');
        expect(doc.name).toBe('lichhen');
        expect(doc.database).toBe('shopthucung');
        expect(doc.data).toEqual([]);
    });

    it('keeps unknown keys on non-strict models', () => {
        const doc = new SanPham({ type: 'table', name: 'sanpham', data: [{ MaSanPham: '1' }] });

        expect(doc.data).toHaveLength(1);
        expect(doc.validateSync()).toBeUndefined();
    });
});

describe('DanhGia', () => {
    const validReview = { userId: '1', userName: 'Nguyen Van A', productId: 10, rating: 5, noiDung: 'Tốt', orderId: '5' };

    it('uses the danhgia collection with timestamps', () => {
        expect(DanhGia.collection.collectionName).toBe('danhgia');
        expect(DanhGia.schema.options.timestamps).toBe(true);
    });

    it('accepts a complete review', () => {
        expect(new DanhGia(validReview).validateSync()).toBeUndefined();
    });

    it.each(['userId', 'userName', 'productId', 'rating', 'noiDung', 'orderId'])('requires %s', (field) => {
        const doc = new DanhGia({ ...validReview, [field]: undefined });

        expect(doc.validateSync().errors[field]).toBeDefined();
    });

    it.each([0, 6])('rejects a rating of %s', (rating) => {
        const doc = new DanhGia({ ...validReview, rating });

        expect(doc.validateSync().errors.rating).toBeDefined();
    });

    it('casts a numeric string productId', () => {
        const doc = new DanhGia({ ...validReview, productId: '10' });

        expect(doc.productId).toBe(10);
    });
});
