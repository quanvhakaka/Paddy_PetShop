const { reset, mockRes, table, getDocs } = require('../helpers/dbMock');

jest.mock('mongoose', () => require('../helpers/dbMock').mongooseMock);
jest.mock('../../models/SanPham', () => require('../helpers/dbMock').makeModel('sanpham'));

const SanPham = require('../../models/SanPham');
const {
    getSanPhams,
    createSanPham,
    updateSanPham,
    deleteSanPham,
    getDanhMucs,
    getThuongHieus,
    createThuongHieu,
    updateThuongHieu,
    deleteThuongHieu,
    getLoaiThuCungs,
    migrateProductData
} = require('../../controllers/sanphamController');

const products = () => getDocs('sanpham')[0].data;
const brands = () => getDocs('thuonghieu')[0].data;

beforeEach(() => {
    reset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('getSanPhams', () => {
    it('maps the stored record to the frontend product shape', async () => {
        reset({
            sanpham: [table('sanpham', [{
                MaSanPham: '301',
                TenSanPham: 'Hạt cho chó Pedigree',
                Gia: '250000',
                HinhAnh: 'pedigree.png',
                MaDanhMuc: '1',
                MaLoaiThuCung: '1',
                MaThuongHieu: '2',
                MoTa: 'Thức ăn cho chó',
                SoLuongTon: '12',
                XuatXu: 'Việt Nam',
                TrangThai: '1',
                type: '1',
                sold: '5',
                rating: '4.5'
            }])]
        });
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(1);
        expect(res.body.data[0]).toMatchObject({
            id: 301,
            title: 'Hạt cho chó Pedigree',
            price: 250000,
            img: 'img/pedigree.png',
            rating: 4.5,
            sold: 5,
            category: 'dog',
            brand: 'Pedigree',
            type: 'Thức ăn',
            rawType: '1',
            SoLuongTon: 12,
            TrangThai: 1
        });
    });

    it('prefers category names from the danhmuc table over the built-in fallback', async () => {
        reset({
            sanpham: [table('sanpham', [{ MaSanPham: '1', TenSanPham: 'X', type: '1', MaLoaiThuCung: '1' }])],
            danhmuc: [table('danhmuc', [{ MaDanhMuc: '1', TenDanhMuc: 'Thức ăn hạt của chó', MaLoaiThuCung: '1' }])]
        });
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.body.data[0].type).toBe('Thức ăn hạt của chó');
    });

    it.each([
        ['2', 'Phụ kiện & Mỹ phẩm'],
        ['3', 'Đồ chơi'],
        ['4', 'Vòng cổ / Dây dắt'],
        ['5', 'Cát vệ sinh'],
        ['food', 'Thức ăn'],
        ['accessory', 'Phụ kiện & Mỹ phẩm'],
        ['toy', 'Đồ chơi'],
        ['litter', 'Cát vệ sinh']
    ])('normalises raw type "%s" to "%s"', async (rawType, expected) => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '1', TenSanPham: 'X', type: rawType, MaLoaiThuCung: '1' }])] });
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.body.data[0].type).toBe(expected);
    });

    it('labels a product without a type as "Khác"', async () => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '1', TenSanPham: 'X', MaLoaiThuCung: '1' }])] });
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.body.data[0].type).toBe('Khác');
    });

    it.each([
        [{ MaLoaiThuCung: '2' }, 'cat'],
        [{ MaLoaiThuCung: 'cat' }, 'cat'],
        [{ MaLoaiThuCung: 'dog' }, 'dog'],
        [{ TenSanPham: 'Pate cho mèo trưởng thành' }, 'cat'],
        [{ TenSanPham: 'Hạt cho chó con' }, 'dog'],
        [{ TenSanPham: 'Đồ chơi', MaThuongHieu: '3' }, 'cat'],
        [{ TenSanPham: 'Đồ chơi', MaThuongHieu: '1' }, 'dog']
    ])('derives the pet category %j as %s', async (fields, expected) => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '1', TenSanPham: 'Sản phẩm', ...fields }])] });
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.body.data[0].category).toBe(expected);
    });

    it('applies defaults for missing name, image, rating and brand', async () => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '1' }])] });
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.body.data[0]).toMatchObject({
            title: 'Sản phẩm không tên',
            rating: 5,
            sold: 0,
            brand: 'N/A',
            TrangThai: 1
        });
        expect(res.body.data[0].img).toContain('images.unsplash.com');
    });

    it('returns an empty list when the product table is missing', async () => {
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.body).toEqual({ success: true, count: 0, data: [] });
    });

    it('returns 500 when the lookup fails', async () => {
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await getSanPhams({}, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ success: false, message: 'Lỗi server' });
    });
});

describe('createSanPham', () => {
    it('assigns the next id above 300 and stores the uploaded file name', async () => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '305', id: 305 }])] });
        const res = mockRes();

        await createSanPham({
            body: { title: 'Cát vệ sinh', price: 90000, type: '5', category: '2', brand: 'Me-O', SoLuongTon: '7' },
            file: { filename: 'cat.png' }
        }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data).toMatchObject({
            MaSanPham: '306',
            id: 306,
            TenSanPham: 'Cát vệ sinh',
            HinhAnh: 'cat.png',
            SoLuongTon: 7,
            TrangThai: 1,
            rating: 5
        });
        expect(products()).toHaveLength(2);
    });

    it('starts ids at 301 for an empty catalogue and strips the img/ prefix', async () => {
        const res = mockRes();

        await createSanPham({ body: { title: 'Bát ăn', price: 50000, img: 'img/bat.png' } }, res);

        expect(res.body.data).toMatchObject({ MaSanPham: '301', HinhAnh: 'bat.png' });
        expect(getDocs('sanpham')[0].data).toHaveLength(1);
    });

    it('honours an explicitly supplied id', async () => {
        const res = mockRes();

        await createSanPham({ body: { id: 12, title: 'Vòng cổ', price: 30000 } }, res);

        expect(res.body.data).toMatchObject({ MaSanPham: '12', id: 12 });
    });

    it('returns 500 when saving fails', async () => {
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await createSanPham({ body: { title: 'X' } }, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('updateSanPham', () => {
    const existing = {
        MaSanPham: '301',
        id: 301,
        TenSanPham: 'Cũ',
        HinhAnh: 'cu.png',
        MoTa: 'Mô tả cũ',
        XuatXu: 'Việt Nam',
        ThanhPhan: 'Gà',
        HuongDanSuDung: 'Cho ăn 2 lần',
        sold: 3,
        rating: 4
    };

    it('overwrites the given fields and keeps the untouched ones', async () => {
        reset({ sanpham: [table('sanpham', [existing])] });
        const res = mockRes();

        await updateSanPham({ params: { id: '301' }, body: { title: 'Mới', price: 120000, type: '2', category: '1', brand: 'Pedigree' } }, res);

        expect(res.statusCode).toBe(200);
        expect(products()[0]).toMatchObject({
            TenSanPham: 'Mới',
            Gia: 120000,
            HinhAnh: 'cu.png',
            MoTa: 'Mô tả cũ',
            XuatXu: 'Việt Nam',
            ThanhPhan: 'Gà',
            HuongDanSuDung: 'Cho ăn 2 lần',
            sold: 3,
            rating: 4,
            id: 301
        });
    });

    it('replaces the image when a new file is uploaded', async () => {
        reset({ sanpham: [table('sanpham', [existing])] });
        const res = mockRes();

        await updateSanPham({ params: { id: '301' }, body: { title: 'Mới' }, file: { filename: 'moi.png' } }, res);

        expect(products()[0].HinhAnh).toBe('moi.png');
    });

    it('returns 404 for an unknown product', async () => {
        reset({ sanpham: [table('sanpham', [existing])] });
        const res = mockRes();

        await updateSanPham({ params: { id: '999' }, body: {} }, res);

        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ success: false, message: 'Không tìm thấy sản phẩm' });
    });

    it('returns 404 when the product table is missing', async () => {
        const res = mockRes();

        await updateSanPham({ params: { id: '301' }, body: {} }, res);

        expect(res.statusCode).toBe(404);
    });

    it('returns 500 when the lookup fails', async () => {
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await updateSanPham({ params: { id: '301' }, body: {} }, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('deleteSanPham', () => {
    it('removes only the requested product', async () => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '301', id: 301 }, { MaSanPham: '302', id: 302 }])] });
        const res = mockRes();

        await deleteSanPham({ params: { id: '301' } }, res);

        expect(res.statusCode).toBe(200);
        expect(products().map(p => p.MaSanPham)).toEqual(['302']);
    });

    it('returns 404 for an unknown product', async () => {
        reset({ sanpham: [table('sanpham', [{ MaSanPham: '301', id: 301 }])] });
        const res = mockRes();

        await deleteSanPham({ params: { id: '999' } }, res);

        expect(res.statusCode).toBe(404);
        expect(products()).toHaveLength(1);
    });

    it('returns 404 when the product table is missing', async () => {
        const res = mockRes();

        await deleteSanPham({ params: { id: '301' } }, res);

        expect(res.statusCode).toBe(404);
    });

    it('returns 500 when the lookup fails', async () => {
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await deleteSanPham({ params: { id: '301' } }, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('reference data endpoints', () => {
    it('maps stored categories', async () => {
        reset({ danhmuc: [table('danhmuc', [{ MaDanhMuc: '1', TenDanhMuc: 'Thức ăn hạt của chó', MaLoaiThuCung: '1' }])] });
        const res = mockRes();

        await getDanhMucs({}, res);

        expect(res.body.data).toEqual([{ id: '1', name: 'Thức ăn hạt của chó', MaLoaiThuCung: '1' }]);
    });

    it('falls back to default categories when the table is missing', async () => {
        const res = mockRes();

        await getDanhMucs({}, res);

        expect(res.body.data).toHaveLength(4);
        expect(res.body.data[0]).toEqual({ id: '1', name: 'Thức ăn hạt của chó', MaLoaiThuCung: '1' });
    });

    it('resolves brand logos from HinhAnh, Logo and the name map', async () => {
        reset({
            thuonghieu: [table('thuonghieu', [
                { MaThuongHieu: '1', TenThuongHieu: 'A', HinhAnh: 'a.png' },
                { MaThuongHieu: '2', TenThuongHieu: 'B', Logo: 'b.png' },
                { MaThuongHieu: '3', TenThuongHieu: 'Whiskas' },
                { MaThuongHieu: '4', TenThuongHieu: 'Không rõ' }
            ])]
        });
        const res = mockRes();

        await getThuongHieus({}, res);

        expect(res.body.data.map(b => b.logo)).toEqual(['img/a.png', 'img/b.png', 'img/Whiskas.png', '']);
    });

    it('falls back to default brands when the table is missing', async () => {
        const res = mockRes();

        await getThuongHieus({}, res);

        expect(res.body.data).toHaveLength(5);
        expect(res.body.data[0]).toEqual({ id: '1', name: 'Royal Canin', logo: 'img/Royal Canin.png' });
    });

    it('maps stored pet types and falls back to dog/cat', async () => {
        reset({ loaithucung: [table('loaithucung', [{ MaLoaiThuCung: '3', TenLoaiThuCung: 'Thỏ' }])] });
        const withTable = mockRes();

        await getLoaiThuCungs({}, withTable);
        expect(withTable.body.data).toEqual([{ id: '3', name: 'Thỏ' }]);

        reset();
        const fallback = mockRes();

        await getLoaiThuCungs({}, fallback);
        expect(fallback.body.data).toEqual([{ id: '1', name: 'Chó' }, { id: '2', name: 'Mèo' }]);
    });
});

describe('createThuongHieu', () => {
    it('creates a brand with the next id and the uploaded logo', async () => {
        reset({ thuonghieu: [table('thuonghieu', [{ MaThuongHieu: '4', TenThuongHieu: 'Catsrang' }])] });
        const res = mockRes();

        await createThuongHieu({ body: { name: '  Me-O ' }, file: { filename: 'Me-O.jpg' } }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data).toEqual({ MaThuongHieu: '5', TenThuongHieu: 'Me-O', Logo: 'Me-O.jpg' });
        expect(brands()).toHaveLength(2);
    });

    it('creates the brand table on first use', async () => {
        const res = mockRes();

        await createThuongHieu({ body: { name: 'Royal Canin' } }, res);

        expect(res.statusCode).toBe(201);
        expect(res.body.data).toEqual({ MaThuongHieu: '1', TenThuongHieu: 'Royal Canin', Logo: '' });
        expect(brands()).toHaveLength(1);
    });

    it('rejects an empty name', async () => {
        const res = mockRes();

        await createThuongHieu({ body: { name: '   ' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'Tên thương hiệu không được để trống' });
    });

    it('rejects a duplicate name regardless of case', async () => {
        reset({ thuonghieu: [table('thuonghieu', [{ MaThuongHieu: '1', TenThuongHieu: 'Whiskas' }])] });
        const res = mockRes();

        await createThuongHieu({ body: { name: 'whiskas' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'Thương hiệu đã tồn tại' });
        expect(brands()).toHaveLength(1);
    });

    it('returns 500 when the body is missing', async () => {
        const res = mockRes();

        await createThuongHieu({}, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ success: false, message: 'Lỗi server' });
    });
});

describe('updateThuongHieu', () => {
    const seed = (productsData = []) => reset({
        thuonghieu: [table('thuonghieu', [
            { MaThuongHieu: '1', TenThuongHieu: 'Whiskas', Logo: 'Whiskas.png' },
            { MaThuongHieu: '2', TenThuongHieu: 'Me-O' }
        ])],
        sanpham: [table('sanpham', productsData)]
    });

    it('renames the brand and keeps the existing logo', async () => {
        seed();
        const res = mockRes();

        await updateThuongHieu({ params: { id: '1' }, body: { name: 'Whiskas Plus' } }, res);

        expect(res.statusCode).toBe(200);
        expect(brands()[0]).toEqual({ MaThuongHieu: '1', TenThuongHieu: 'Whiskas Plus', Logo: 'Whiskas.png' });
    });

    it('propagates the new name to products referencing the brand', async () => {
        seed([
            { MaSanPham: '1', MaThuongHieu: 'Whiskas', ThuongHieuId: 'Whiskas', brand: 'Whiskas' },
            { MaSanPham: '2', MaThuongHieu: 'Me-O', ThuongHieuId: 'Me-O', brand: 'Me-O' }
        ]);
        const res = mockRes();

        await updateThuongHieu({ params: { id: '1' }, body: { name: 'Whiskas Plus' }, file: { filename: 'new.png' } }, res);

        expect(products()[0]).toMatchObject({ MaThuongHieu: 'Whiskas Plus', ThuongHieuId: 'Whiskas Plus', brand: 'Whiskas Plus' });
        expect(products()[1]).toMatchObject({ brand: 'Me-O' });
        expect(brands()[0].Logo).toBe('new.png');
    });

    it('rejects an empty name', async () => {
        seed();
        const res = mockRes();

        await updateThuongHieu({ params: { id: '1' }, body: { name: '' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Tên thương hiệu không được để trống');
    });

    it('rejects renaming onto another existing brand', async () => {
        seed();
        const res = mockRes();

        await updateThuongHieu({ params: { id: '1' }, body: { name: 'me-o' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Thương hiệu đã tồn tại');
    });

    it('accepts saving a brand under its own unchanged name', async () => {
        seed();
        const res = mockRes();

        await updateThuongHieu({ params: { id: '1' }, body: { name: 'Whiskas' } }, res);

        expect(res.statusCode).toBe(200);
    });

    it('returns 404 for an unknown brand', async () => {
        seed();
        const res = mockRes();

        await updateThuongHieu({ params: { id: '99' }, body: { name: 'Mới' } }, res);

        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe('Không tìm thấy thương hiệu');
    });

    it('returns 500 when the lookup fails', async () => {
        seed();
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await updateThuongHieu({ params: { id: '1' }, body: { name: 'Whiskas Plus' } }, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('deleteThuongHieu', () => {
    const seed = (productsData = []) => reset({
        thuonghieu: [table('thuonghieu', [{ MaThuongHieu: '1', TenThuongHieu: 'Whiskas' }, { MaThuongHieu: '2', TenThuongHieu: 'Me-O' }])],
        sanpham: [table('sanpham', productsData)]
    });

    it('deletes an unused brand', async () => {
        seed([{ MaSanPham: '1', MaThuongHieu: 'Me-O' }]);
        const res = mockRes();

        await deleteThuongHieu({ params: { id: '1' } }, res);

        expect(res.statusCode).toBe(200);
        expect(brands().map(b => b.MaThuongHieu)).toEqual(['2']);
    });

    it.each([
        [{ MaThuongHieu: 'Whiskas' }],
        [{ MaThuongHieu: '1' }],
        [{ ThuongHieuId: 'Whiskas' }],
        [{ brand: 'Whiskas' }]
    ])('refuses to delete a brand still referenced by %j', async (productFields) => {
        seed([{ MaSanPham: '1', ...productFields }]);
        const res = mockRes();

        await deleteThuongHieu({ params: { id: '1' } }, res);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Không thể xóa: thương hiệu đang được sử dụng bởi sản phẩm');
        expect(brands()).toHaveLength(2);
    });

    it('returns 404 for an unknown brand', async () => {
        seed();
        const res = mockRes();

        await deleteThuongHieu({ params: { id: '99' } }, res);

        expect(res.statusCode).toBe(404);
    });

    it('returns 500 when the lookup fails', async () => {
        seed();
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await deleteThuongHieu({ params: { id: '1' } }, res);

        expect(res.statusCode).toBe(500);
    });
});

describe('migrateProductData', () => {
    it('backfills the newer fields and reports the number of products touched', async () => {
        reset({
            sanpham: [table('sanpham', [
                { MaSanPham: '1', mota: 'Mô tả', stock: 5, xuatxu: 'Thái Lan', trangthai: 2 },
                { MaSanPham: '2', SoLuongTon: 0, TrangThai: 1, CreatedAt: '2023-01-01T00:00:00.000Z' }
            ])]
        });
        const res = mockRes();

        await migrateProductData({}, res);

        expect(res.statusCode).toBe(200);
        expect(res.body).toMatchObject({ success: true, count: 2 });
        expect(products()[0]).toMatchObject({ MoTa: 'Mô tả', SoLuongTon: 5, XuatXu: 'Thái Lan', ThanhPhan: '', TrangThai: 2 });
        expect(products()[1]).toMatchObject({ SoLuongTon: 0, XuatXu: 'Việt Nam', TrangThai: 1, CreatedAt: '2023-01-01T00:00:00.000Z' });
        expect(products()[0].UpdatedAt).toBeDefined();
    });

    it('returns 404 when there is nothing to migrate', async () => {
        const res = mockRes();

        await migrateProductData({}, res);

        expect(res.statusCode).toBe(404);
        expect(res.body).toEqual({ success: false, message: 'Không tìm thấy dữ liệu sản phẩm' });
    });

    it('returns 500 when the lookup fails', async () => {
        SanPham.findOne.mockRejectedValueOnce(new Error('db down'));
        const res = mockRes();

        await migrateProductData({}, res);

        expect(res.statusCode).toBe(500);
    });
});
