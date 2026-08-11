const SanPham = require('../models/SanPham');
const {
    getCollection,
    findCollectionDataDoc,
    getModelDataDoc,
    saveModelDataDoc,
    nextId
} = require('../utils/tableDoc');
const { sendSuccess, sendError, sendServerError } = require('../utils/response');
const { resolveProductImage, getField, getIntField, getFloatField } = require('../utils/product');

// Hardcoded brand mapping (MaThuongHieu => TenThuongHieu)
const BRAND_MAP = {
    '1': 'Royal Canin',
    '2': 'Pedigree',
    '3': 'Whiskas',
    '4': 'Catsrang',
    '5': 'Me-O'
};

const PRODUCT_TABLE = 'sanpham';

// Trả về danh sách tra cứu (danh mục / thương hiệu / loại thú cưng), dùng mock khi chưa có dữ liệu
const respondWithLookup = async (res, colName, mapRow, mockData, context) => {
    try {
        const doc = await findCollectionDataDoc(colName);
        sendSuccess(res, { data: doc && doc.data ? doc.data.map(mapRow) : mockData });
    } catch (error) {
        sendServerError(res, context, error);
    }
};

// Các field của sản phẩm dùng chung cho thêm và sửa (existing dùng làm giá trị mặc định khi sửa)
const buildProductFields = (data, file, existing = {}) => ({
    TenSanPham: data.title,
    Gia: data.price,
    HinhAnh: file ? file.filename : (data.img ? data.img.replace(/^img\//, '') : (existing.HinhAnh || '')),
    MaDanhMuc: data.type,
    MaLoaiThuCung: data.category,
    ThuongHieuId: data.brand,
    MaThuongHieu: data.brand,
    MoTa: data.MoTa || data.mota || existing.MoTa || '',
    SoLuongTon: parseInt(data.SoLuongTon) || 0,
    XuatXu: data.XuatXu || data.xuatxu || existing.XuatXu || '',
    ThanhPhan: data.ThanhPhan || data.thanhphan || existing.ThanhPhan || '',
    HuongDanSuDung: data.HuongDanSuDung || data.huongdansudung || existing.HuongDanSuDung || '',
    TrangThai: parseInt(data.TrangThai) || 1,
    // Keep legacy fields for frontend
    oldPrice: data.oldPrice,
    tagSale: data.tagSale,
    type: data.type,
    category: data.category,
    UpdatedAt: new Date().toISOString()
});

const getSanPhams = async (req, res) => {
    try {
        // Lấy document chứa mảng data từ export
        const sanPhamsDoc = await SanPham.findOne({ type: "table", name: PRODUCT_TABLE });

        // Lấy danh mục để map tên loại sản phẩm
        const dmDoc = await findCollectionDataDoc('danhmuc');
        const dmMap = {};
        if (dmDoc && dmDoc.data) {
            dmDoc.data.forEach(dm => {
                if (dm.MaDanhMuc && dm.TenDanhMuc) {
                    dmMap[dm.MaDanhMuc.toString()] = dm.TenDanhMuc;
                }
            });
        }
        
        let products = [];
        if (sanPhamsDoc && sanPhamsDoc.data) {
            products = sanPhamsDoc.data;
            // Map dữ liệu để khớp với định dạng hiển thị của frontend
            products = products.map(p => {
                // Xác định thương hiệu trước để hỗ trợ phân loại chó/mèo
                const maThuongHieu = getField(p, 'MaThuongHieu', 'ThuongHieuId');
                let brand = getField(p, 'ThuongHieuId', 'brand');

                if (brand && BRAND_MAP[brand.toString()]) {
                    brand = BRAND_MAP[brand.toString()];
                } else if (!brand && maThuongHieu && BRAND_MAP[maThuongHieu.toString()]) {
                    brand = BRAND_MAP[maThuongHieu.toString()];
                } else if (!brand) {
                    brand = maThuongHieu || 'N/A';
                }

                // Xác định loại thú cưng (chó / mèo)
                let category = getField(p, 'MaLoaiThuCung', 'category');
                const title = (getField(p, 'TenSanPham', 'title') || '').toLowerCase();
                const moTa = (getField(p, 'MoTa', 'mota') || '').toLowerCase();
                const petText = `${title} ${moTa}`;

                if (category === 'dog' || category === 'cat') {
                    // giữ nguyên
                } else if (category === '1' || category === 1) {
                    category = 'dog';
                } else if (category === '2' || category === 2) {
                    category = 'cat';
                } else if (/mèo|(?:\bmeo\b)|cho mèo|dành cho mèo|mèo trưởng|mèo con/i.test(petText)) {
                    category = 'cat';
                } else if (/chó|cho chó|dành cho chó|chó con|chó trưởng/i.test(petText)) {
                    category = 'dog';
                } else {
                    const catBrands = ['whiskas', 'catsrang', 'me-o'];
                    category = catBrands.includes(brand.toLowerCase()) ? 'cat' : 'dog';
                }
                
                const rawType = getField(p, 'type');
                const typeValue = rawType !== '' && rawType !== undefined ? rawType.toString() : '';
                const normalizedType = (() => {
                    if (dmMap[typeValue]) {
                        return dmMap[typeValue];
                    }
                    switch (typeValue) {
                        case '1': return 'Thức ăn';
                        case '2': return 'Phụ kiện & Mỹ phẩm';
                        case '3': return 'Đồ chơi';
                        case '4': return 'Vòng cổ / Dây dắt';
                        case '5': return 'Cát vệ sinh';
                        case 'food': return 'Thức ăn';
                        case 'accessory': return 'Phụ kiện & Mỹ phẩm';
                        case 'toy': return 'Đồ chơi';
                        case 'litter': return 'Cát vệ sinh';
                        default: return typeValue || 'Khác';
                    }
                })();


                return {
                    id: getIntField(p, 'MaSanPham', 'id'),
                    title: getField(p, 'TenSanPham', 'title') || 'Sản phẩm không tên',
                    price: getFloatField(p, 'Gia', 'price'),
                    img: resolveProductImage(p, "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500&auto=format&fit=crop&q=80"),
                    rating: getFloatField(p, 'rating') || 5,
                    sold: getIntField(p, 'sold') || 0,
                    category: category,

                    MaDanhMuc: getField(p, 'MaDanhMuc', 'danhMuc'),
                    MaThuongHieu: getField(p, 'MaThuongHieu'),
                    ThuongHieuId: brand,
                    brand: brand || 'N/A',
                    type: normalizedType,
                    rawType: typeValue,
                    // Các field mới từ database
                    MoTa: getField(p, 'MoTa', 'mota'),
                    mota: getField(p, 'MoTa', 'mota'),
                    SoLuongTon: getIntField(p, 'SoLuongTon', 'stock'),
                    stock: getIntField(p, 'SoLuongTon', 'stock'),
                    XuatXu: getField(p, 'XuatXu', 'xuatxu'),
                    xuatxu: getField(p, 'XuatXu', 'xuatxu'),
                    ThanhPhan: getField(p, 'ThanhPhan', 'thanhphan'),
                    thanhphan: getField(p, 'ThanhPhan', 'thanhphan'),
                    HuongDanSuDung: getField(p, 'HuongDanSuDung', 'huongdansudung'),
                    huongdansudung: getField(p, 'HuongDanSuDung', 'huongdansudung'),
                    TrangThai: getIntField(p, 'TrangThai', 'trangthai') || 1,
                    trangthai: getIntField(p, 'TrangThai', 'trangthai') || 1,
                    oldPrice: p.oldPrice ? getFloatField(p, 'oldPrice') : undefined,
                    tagSale: getField(p, 'tagSale'),
                    CreatedAt: getField(p, 'CreatedAt', 'createdAt'),
                    UpdatedAt: getField(p, 'UpdatedAt', 'updatedAt')
                };
            });
        }

        sendSuccess(res, { count: products.length, data: products });
    } catch (error) {
        sendServerError(res, 'Lỗi lấy sản phẩm', error);
    }
};

const createSanPham = async (req, res) => {
    try {
        const sanPhamsDoc = await getModelDataDoc(SanPham, PRODUCT_TABLE);
        const data = req.body;

        // Generate new ID if not provided
        let newId = data.id;
        if (!newId) {
            const maxId = sanPhamsDoc.data.length > 0
                ? Math.max(...sanPhamsDoc.data.map(p => parseInt(p.MaSanPham) || p.id || 0))
                : 300;
            newId = maxId >= 300 ? maxId + 1 : 301;
        }

        const newProduct = {
            MaSanPham: newId.toString(),
            ...buildProductFields(data, req.file),
            sold: parseInt(data.sold) || 0,
            rating: parseFloat(data.rating) || 5,
            id: newId,
            CreatedAt: new Date().toISOString()
        };

        sanPhamsDoc.data.push(newProduct);
        await saveModelDataDoc(sanPhamsDoc);

        sendSuccess(res, { message: 'Thêm sản phẩm thành công', data: newProduct }, 201);
    } catch (error) {
        sendServerError(res, 'Lỗi thêm sản phẩm', error);
    }
};

const updateSanPham = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const data = req.body;

        const sanPhamsDoc = await SanPham.findOne({ type: "table", name: PRODUCT_TABLE });
        if (!sanPhamsDoc || !sanPhamsDoc.data) {
            return sendError(res, 404, 'Không tìm thấy sản phẩm');
        }

        const index = sanPhamsDoc.data.findIndex(p => (parseInt(p.MaSanPham) || p.id) === id);
        if (index === -1) {
            return sendError(res, 404, 'Không tìm thấy sản phẩm');
        }

        const existing = sanPhamsDoc.data[index];
        sanPhamsDoc.data[index] = {
            ...existing,
            ...buildProductFields(data, req.file, existing),
            sold: data.sold !== undefined ? data.sold : existing.sold,
            rating: data.rating !== undefined ? data.rating : existing.rating,
            id: id
        };

        await saveModelDataDoc(sanPhamsDoc);

        sendSuccess(res, { message: 'Cập nhật sản phẩm thành công', data: sanPhamsDoc.data[index] }, 200);
    } catch (error) {
        sendServerError(res, 'Lỗi cập nhật sản phẩm', error);
    }
};

const deleteSanPham = async (req, res) => {
    try {
        const id = parseInt(req.params.id);

        const sanPhamsDoc = await SanPham.findOne({ type: "table", name: PRODUCT_TABLE });
        if (!sanPhamsDoc || !sanPhamsDoc.data) {
            return sendError(res, 404, 'Không tìm thấy sản phẩm');
        }

        const initialLength = sanPhamsDoc.data.length;
        sanPhamsDoc.data = sanPhamsDoc.data.filter(p => (parseInt(p.MaSanPham) || p.id) !== id);

        if (sanPhamsDoc.data.length === initialLength) {
            return sendError(res, 404, 'Không tìm thấy sản phẩm');
        }

        await saveModelDataDoc(sanPhamsDoc);

        sendSuccess(res, { message: 'Xóa sản phẩm thành công' }, 200);
    } catch (error) {
        sendServerError(res, 'Lỗi xóa sản phẩm', error);
    }
};

// Mock data if not found
const DANH_MUC_MOCK = [
    { id: "1", name: "Thức ăn hạt của chó", MaLoaiThuCung: "1" },
    { id: "2", name: "Thức ăn hạt của mèo", MaLoaiThuCung: "2" },
    { id: "3", name: "Bánh thưởng mèo", MaLoaiThuCung: "2" },
    { id: "4", name: "Đồ chơi của mèo", MaLoaiThuCung: "2" }
];

const getDanhMucs = (req, res) => respondWithLookup(
    res,
    'danhmuc',
    dm => ({ id: dm.MaDanhMuc, name: dm.TenDanhMuc, MaLoaiThuCung: dm.MaLoaiThuCung }),
    DANH_MUC_MOCK,
    'Lỗi getDanhMucs'
);

const BRAND_LOGO_MAP = {
    'Royal Canin': 'Royal Canin.png',
    'Pedigree': 'Pedigree.jpg',
    'Whiskas': 'Whiskas.png',
    'Me-O': 'Me-O.jpg',
    'Catsrang': 'Catsrang.jpg'
};

const resolveBrandLogo = (th) => {
    const name = th.TenThuongHieu || '';
    if (th.HinhAnh) return `img/${th.HinhAnh}`;
    if (th.Logo) return `img/${th.Logo}`;
    if (BRAND_LOGO_MAP[name]) return `img/${BRAND_LOGO_MAP[name]}`;
    return '';
};

const THUONG_HIEU_MOCK = Object.entries(BRAND_MAP).map(([id, name]) => ({
    id,
    name,
    logo: `img/${BRAND_LOGO_MAP[name]}`
}));

const getThuongHieus = (req, res) => respondWithLookup(
    res,
    'thuonghieu',
    th => ({
        id: th.MaThuongHieu || th.TenThuongHieu,
        name: th.TenThuongHieu,
        logo: resolveBrandLogo(th)
    }),
    THUONG_HIEU_MOCK,
    'Lỗi getThuongHieus'
);

// Mock data if not found
const LOAI_THU_CUNG_MOCK = [
    { id: "1", name: "Chó" },
    { id: "2", name: "Mèo" }
];

const getLoaiThuCungs = (req, res) => respondWithLookup(
    res,
    'loaithucung',
    ltc => ({ id: ltc.MaLoaiThuCung, name: ltc.TenLoaiThuCung }),
    LOAI_THU_CUNG_MOCK,
    'Lỗi getLoaiThuCungs'
);

const getThuongHieuCollection = () => getCollection('thuonghieu');

const createThuongHieu = async (req, res) => {
    try {
        const name = (req.body.name || '').trim();
        if (!name) {
            return sendError(res, 400, 'Tên thương hiệu không được để trống');
        }

        const { col, doc } = await getThuongHieuCollection();
        const data = doc.data;

        if (data.some(th => (th.TenThuongHieu || '').toLowerCase() === name.toLowerCase())) {
            return sendError(res, 400, 'Thương hiệu đã tồn tại');
        }

        const newBrand = {
            MaThuongHieu: nextId(data, 'MaThuongHieu'),
            TenThuongHieu: name,
            Logo: req.file ? req.file.filename : ''
        };

        data.push(newBrand);
        await col.updateOne({ _id: doc._id }, { $set: { data } });

        sendSuccess(res, { message: 'Thêm thương hiệu thành công', data: newBrand }, 201);
    } catch (error) {
        sendServerError(res, 'Lỗi createThuongHieu', error);
    }
};

const updateThuongHieu = async (req, res) => {
    try {
        const id = req.params.id;
        const name = (req.body.name || '').trim();
        if (!name) {
            return sendError(res, 400, 'Tên thương hiệu không được để trống');
        }

        const { col, doc } = await getThuongHieuCollection();
        const index = doc.data.findIndex(th => th.MaThuongHieu?.toString() === id.toString());
        if (index === -1) {
            return sendError(res, 404, 'Không tìm thấy thương hiệu');
        }

        const duplicate = doc.data.some(
            (th, i) => i !== index && (th.TenThuongHieu || '').toLowerCase() === name.toLowerCase()
        );
        if (duplicate) {
            return sendError(res, 400, 'Thương hiệu đã tồn tại');
        }

        const oldName = doc.data[index].TenThuongHieu;
        doc.data[index] = {
            ...doc.data[index],
            TenThuongHieu: name,
            Logo: req.file ? req.file.filename : (doc.data[index].Logo || '')
        };

        await col.updateOne({ _id: doc._id }, { $set: { data: doc.data } });

        // Cập nhật tên thương hiệu trong sản phẩm nếu đổi tên
        if (oldName !== name) {
            const sanPhamsDoc = await SanPham.findOne({ type: 'table', name: PRODUCT_TABLE });
            if (sanPhamsDoc && sanPhamsDoc.data) {
                sanPhamsDoc.data = sanPhamsDoc.data.map(p => {
                    const brandFields = [p.MaThuongHieu, p.ThuongHieuId, p.brand];
                    if (brandFields.some(b => b === oldName || b === id.toString())) {
                        return {
                            ...p,
                            MaThuongHieu: name,
                            ThuongHieuId: name,
                            brand: name
                        };
                    }
                    return p;
                });
                await saveModelDataDoc(sanPhamsDoc);
            }
        }

        sendSuccess(res, { message: 'Cập nhật thương hiệu thành công', data: doc.data[index] }, 200);
    } catch (error) {
        sendServerError(res, 'Lỗi updateThuongHieu', error);
    }
};

const deleteThuongHieu = async (req, res) => {
    try {
        const id = req.params.id;
        const { col, doc } = await getThuongHieuCollection();
        const brand = doc.data.find(th => th.MaThuongHieu?.toString() === id.toString());
        if (!brand) {
            return sendError(res, 404, 'Không tìm thấy thương hiệu');
        }

        const sanPhamsDoc = await SanPham.findOne({ type: 'table', name: PRODUCT_TABLE });
        if (sanPhamsDoc && sanPhamsDoc.data) {
            const inUse = sanPhamsDoc.data.some(p =>
                p.MaThuongHieu === brand.TenThuongHieu ||
                p.MaThuongHieu === id.toString() ||
                p.ThuongHieuId === brand.TenThuongHieu ||
                p.brand === brand.TenThuongHieu
            );
            if (inUse) {
                return sendError(res, 400, 'Không thể xóa: thương hiệu đang được sử dụng bởi sản phẩm');
            }
        }

        const newData = doc.data.filter(th => th.MaThuongHieu?.toString() !== id.toString());
        await col.updateOne({ _id: doc._id }, { $set: { data: newData } });

        sendSuccess(res, { message: 'Xóa thương hiệu thành công' }, 200);
    } catch (error) {
        sendServerError(res, 'Lỗi deleteThuongHieu', error);
    }
};

// Migrate/Update data với các field mới
const migrateProductData = async (req, res) => {
    try {
        const sanPhamsDoc = await SanPham.findOne({ type: "table", name: PRODUCT_TABLE });
        if (!sanPhamsDoc || !sanPhamsDoc.data) {
            return sendError(res, 404, 'Không tìm thấy dữ liệu sản phẩm');
        }

        // Update tất cả các sản phẩm với các field mới
        sanPhamsDoc.data = sanPhamsDoc.data.map(p => ({
            ...p,
            // Thêm các field mới nếu chưa có
            MoTa: p.MoTa || p.mota || '',
            SoLuongTon: p.SoLuongTon !== undefined ? p.SoLuongTon : (p.stock || 0),
            XuatXu: p.XuatXu || p.xuatxu || 'Việt Nam',
            ThanhPhan: p.ThanhPhan || p.thanhphan || '',
            TrangThai: p.TrangThai !== undefined ? p.TrangThai : (p.trangthai || 1),
            CreatedAt: p.CreatedAt || new Date().toISOString(),
            UpdatedAt: new Date().toISOString()
        }));

        await saveModelDataDoc(sanPhamsDoc);

        sendSuccess(res, {
            message: `Đã cập nhật ${sanPhamsDoc.data.length} sản phẩm với các field mới`,
            count: sanPhamsDoc.data.length
        });
    } catch (error) {
        sendServerError(res, 'Lỗi migrate data', error);
    }
};

module.exports = {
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
};
