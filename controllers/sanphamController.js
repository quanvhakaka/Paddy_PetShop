const mongoose = require('mongoose');
const SanPham = require('../models/SanPham');

// Hardcoded brand mapping (MaThuongHieu => TenThuongHieu)
const BRAND_MAP = {
    '1': 'Royal Canin',
    '2': 'Pedigree',
    '3': 'Whiskas',
    '4': 'Catsrang',
    '5': 'Me-O'
};

const getSanPhams = async (req, res) => {
    try {
        // Lấy document chứa mảng data từ export
        const sanPhamsDoc = await SanPham.findOne({ type: "table", name: "sanpham" });
        
        // Lấy danh mục để map tên loại sản phẩm
        const danhMucCol = mongoose.connection.db.collection('danhmuc');
        const dmDoc = await danhMucCol.findOne({ type: "table", name: "danhmuc" });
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
                // Helper function để lấy giá trị từ nhiều tên field khác nhau
                const getField = (obj, ...fieldNames) => {
                    for (let field of fieldNames) {
                        if (obj && obj[field] !== undefined && obj[field] !== null && obj[field] !== '') {
                            return obj[field];
                        }
                    }
                    return '';
                };
                
                const getIntField = (obj, ...fieldNames) => {
                    const val = getField(obj, ...fieldNames);
                    return parseInt(val) || 0;
                };
                
                const getFloatField = (obj, ...fieldNames) => {
                    const val = getField(obj, ...fieldNames);
                    return parseFloat(val) || 0;
                };
                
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
                    img: (p.HinhAnh ? `img/${p.HinhAnh}` : (p.img || "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500&auto=format&fit=crop&q=80")),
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

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        console.error("Lỗi lấy sản phẩm:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const createSanPham = async (req, res) => {
    try {
        let sanPhamsDoc = await SanPham.findOne({ type: "table", name: "sanpham" });
        if (!sanPhamsDoc) {
            sanPhamsDoc = new SanPham({ type: "table", name: "sanpham", database: "shopthucung", data: [] });
        }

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
            TenSanPham: data.title,
            Gia: data.price,
            HinhAnh: req.file ? req.file.filename : (data.img ? data.img.replace(/^img\//, '') : ''),
            MaDanhMuc: data.type,
            MaLoaiThuCung: data.category,
            ThuongHieuId: data.brand,
            MaThuongHieu: data.brand,
            MoTa: data.MoTa || data.mota || '',
            SoLuongTon: parseInt(data.SoLuongTon) || 0,
            XuatXu: data.XuatXu || data.xuatxu || '',
            ThanhPhan: data.ThanhPhan || data.thanhphan || '',
            HuongDanSuDung: data.HuongDanSuDung || data.huongdansudung || '',
            TrangThai: parseInt(data.TrangThai) || 1,
            // Keep legacy fields for frontend
            oldPrice: data.oldPrice,
            sold: parseInt(data.sold) || 0,
            rating: parseFloat(data.rating) || 5,
            tagSale: data.tagSale,
            type: data.type,
            category: data.category,
            id: newId,
            CreatedAt: new Date().toISOString(),
            UpdatedAt: new Date().toISOString()
        };

        sanPhamsDoc.data.push(newProduct);
        sanPhamsDoc.markModified('data');
        await sanPhamsDoc.save();

        res.status(201).json({ success: true, message: 'Thêm sản phẩm thành công', data: newProduct });
    } catch (error) {
        console.error("Lỗi thêm sản phẩm:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const updateSanPham = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const data = req.body;

        let sanPhamsDoc = await SanPham.findOne({ type: "table", name: "sanpham" });
        if (!sanPhamsDoc || !sanPhamsDoc.data) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        const index = sanPhamsDoc.data.findIndex(p => (parseInt(p.MaSanPham) || p.id) === id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        sanPhamsDoc.data[index] = {
            ...sanPhamsDoc.data[index],
            TenSanPham: data.title,
            Gia: data.price,
            HinhAnh: req.file ? req.file.filename : (data.img ? data.img.replace(/^img\//, '') : sanPhamsDoc.data[index].HinhAnh),
            MaDanhMuc: data.type,
            MaLoaiThuCung: data.category,
            ThuongHieuId: data.brand,
            MaThuongHieu: data.brand,
            MoTa: data.MoTa || data.mota || sanPhamsDoc.data[index].MoTa || '',
            SoLuongTon: parseInt(data.SoLuongTon) || 0,
            XuatXu: data.XuatXu || data.xuatxu || sanPhamsDoc.data[index].XuatXu || '',
            ThanhPhan: data.ThanhPhan || data.thanhphan || sanPhamsDoc.data[index].ThanhPhan || '',
            HuongDanSuDung: data.HuongDanSuDung || data.huongdansudung || sanPhamsDoc.data[index].HuongDanSuDung || '',
            TrangThai: parseInt(data.TrangThai) || 1,
            oldPrice: data.oldPrice,
            sold: data.sold !== undefined ? data.sold : sanPhamsDoc.data[index].sold,
            rating: data.rating !== undefined ? data.rating : sanPhamsDoc.data[index].rating,
            tagSale: data.tagSale,
            type: data.type,
            category: data.category,
            id: id,
            UpdatedAt: new Date().toISOString()
        };

        sanPhamsDoc.markModified('data');
        await sanPhamsDoc.save();

        res.status(200).json({ success: true, message: 'Cập nhật sản phẩm thành công', data: sanPhamsDoc.data[index] });
    } catch (error) {
        console.error("Lỗi cập nhật sản phẩm:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const deleteSanPham = async (req, res) => {
    try {
        const id = parseInt(req.params.id);

        let sanPhamsDoc = await SanPham.findOne({ type: "table", name: "sanpham" });
        if (!sanPhamsDoc || !sanPhamsDoc.data) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        const initialLength = sanPhamsDoc.data.length;
        sanPhamsDoc.data = sanPhamsDoc.data.filter(p => (parseInt(p.MaSanPham) || p.id) !== id);

        if (sanPhamsDoc.data.length === initialLength) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        sanPhamsDoc.markModified('data');
        await sanPhamsDoc.save();

        res.status(200).json({ success: true, message: 'Xóa sản phẩm thành công' });
    } catch (error) {
        console.error("Lỗi xóa sản phẩm:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const getDanhMucs = async (req, res) => {
    try {
        const danhMucCol = mongoose.connection.db.collection('danhmuc');
        const doc = await danhMucCol.findOne({ type: "table", name: "danhmuc" });
        
        let data = [];
        if (doc && doc.data) {
            data = doc.data.map(dm => ({
                id: dm.MaDanhMuc,
                name: dm.TenDanhMuc,
                MaLoaiThuCung: dm.MaLoaiThuCung
            }));
        } else {
            // Mock data if not found
            data = [
                { id: "1", name: "Thức ăn hạt của chó", MaLoaiThuCung: "1" },
                { id: "2", name: "Thức ăn hạt của mèo", MaLoaiThuCung: "2" },
                { id: "3", name: "Bánh thưởng mèo", MaLoaiThuCung: "2" },
                { id: "4", name: "Đồ chơi của mèo", MaLoaiThuCung: "2" }
            ];
        }
        res.status(200).json({ success: true, data: data });
    } catch (error) {
        console.error("Lỗi getDanhMucs:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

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

const getThuongHieus = async (req, res) => {
    try {
        const thuongHieuCol = mongoose.connection.db.collection('thuonghieu');
        const doc = await thuongHieuCol.findOne({ type: "table", name: "thuonghieu" });
        
        let data = [];
        if (doc && doc.data) {
            data = doc.data.map(th => ({
                id: th.MaThuongHieu || th.TenThuongHieu,
                name: th.TenThuongHieu,
                logo: resolveBrandLogo(th)
            }));
        } else {
            data = [
                { id: "1", name: "Royal Canin", logo: "img/Royal Canin.png" },
                { id: "2", name: "Pedigree", logo: "img/Pedigree.jpg" },
                { id: "3", name: "Whiskas", logo: "img/Whiskas.png" },
                { id: "4", name: "Catsrang", logo: "img/Catsrang.jpg" },
                { id: "5", name: "Me-O", logo: "img/Me-O.jpg" }
            ];
        }
        res.status(200).json({ success: true, data: data });
    } catch (error) {
        console.error("Lỗi getThuongHieus:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const getLoaiThuCungs = async (req, res) => {
    try {
        const loaiThuCungCol = mongoose.connection.db.collection('loaithucung');
        const doc = await loaiThuCungCol.findOne({ type: "table", name: "loaithucung" });
        
        let data = [];
        if (doc && doc.data) {
            data = doc.data.map(ltc => ({
                id: ltc.MaLoaiThuCung,
                name: ltc.TenLoaiThuCung
            }));
        } else {
            // Mock data if not found
            data = [
                { id: "1", name: "Chó" },
                { id: "2", name: "Mèo" }
            ];
        }
        res.status(200).json({ success: true, data: data });
    } catch (error) {
        console.error("Lỗi getLoaiThuCungs:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const getThuongHieuCollection = async () => {
    const col = mongoose.connection.db.collection('thuonghieu');
    let doc = await col.findOne({ type: 'table', name: 'thuonghieu' });
    if (!doc) {
        const empty = { type: 'table', name: 'thuonghieu', database: 'shopthucung', data: [] };
        const result = await col.insertOne(empty);
        doc = { ...empty, _id: result.insertedId };
    }
    if (!doc.data) doc.data = [];
    return { col, doc };
};

const createThuongHieu = async (req, res) => {
    try {
        const name = (req.body.name || '').trim();
        if (!name) {
            return res.status(400).json({ success: false, message: 'Tên thương hiệu không được để trống' });
        }

        const { col, doc } = await getThuongHieuCollection();
        const data = doc.data;

        if (data.some(th => (th.TenThuongHieu || '').toLowerCase() === name.toLowerCase())) {
            return res.status(400).json({ success: false, message: 'Thương hiệu đã tồn tại' });
        }

        const maxId = data.length > 0
            ? Math.max(...data.map(t => parseInt(t.MaThuongHieu) || 0))
            : 0;
        const newId = (maxId + 1).toString();
        const newBrand = {
            MaThuongHieu: newId,
            TenThuongHieu: name,
            Logo: req.file ? req.file.filename : ''
        };

        data.push(newBrand);
        await col.updateOne({ _id: doc._id }, { $set: { data } });

        res.status(201).json({ success: true, message: 'Thêm thương hiệu thành công', data: newBrand });
    } catch (error) {
        console.error('Lỗi createThuongHieu:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const updateThuongHieu = async (req, res) => {
    try {
        const id = req.params.id;
        const name = (req.body.name || '').trim();
        if (!name) {
            return res.status(400).json({ success: false, message: 'Tên thương hiệu không được để trống' });
        }

        const { col, doc } = await getThuongHieuCollection();
        const index = doc.data.findIndex(th => th.MaThuongHieu?.toString() === id.toString());
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thương hiệu' });
        }

        const duplicate = doc.data.some(
            (th, i) => i !== index && (th.TenThuongHieu || '').toLowerCase() === name.toLowerCase()
        );
        if (duplicate) {
            return res.status(400).json({ success: false, message: 'Thương hiệu đã tồn tại' });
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
            const sanPhamsDoc = await SanPham.findOne({ type: 'table', name: 'sanpham' });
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
                sanPhamsDoc.markModified('data');
                await sanPhamsDoc.save();
            }
        }

        res.status(200).json({ success: true, message: 'Cập nhật thương hiệu thành công', data: doc.data[index] });
    } catch (error) {
        console.error('Lỗi updateThuongHieu:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const deleteThuongHieu = async (req, res) => {
    try {
        const id = req.params.id;
        const { col, doc } = await getThuongHieuCollection();
        const brand = doc.data.find(th => th.MaThuongHieu?.toString() === id.toString());
        if (!brand) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thương hiệu' });
        }

        const sanPhamsDoc = await SanPham.findOne({ type: 'table', name: 'sanpham' });
        if (sanPhamsDoc && sanPhamsDoc.data) {
            const inUse = sanPhamsDoc.data.some(p =>
                p.MaThuongHieu === brand.TenThuongHieu ||
                p.MaThuongHieu === id.toString() ||
                p.ThuongHieuId === brand.TenThuongHieu ||
                p.brand === brand.TenThuongHieu
            );
            if (inUse) {
                return res.status(400).json({
                    success: false,
                    message: 'Không thể xóa: thương hiệu đang được sử dụng bởi sản phẩm'
                });
            }
        }

        const newData = doc.data.filter(th => th.MaThuongHieu?.toString() !== id.toString());
        await col.updateOne({ _id: doc._id }, { $set: { data: newData } });

        res.status(200).json({ success: true, message: 'Xóa thương hiệu thành công' });
    } catch (error) {
        console.error('Lỗi deleteThuongHieu:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// Migrate/Update data với các field mới
const migrateProductData = async (req, res) => {
    try {
        let sanPhamsDoc = await SanPham.findOne({ type: "table", name: "sanpham" });
        if (!sanPhamsDoc || !sanPhamsDoc.data) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy dữ liệu sản phẩm' });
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

        sanPhamsDoc.markModified('data');
        await sanPhamsDoc.save();

        res.status(200).json({ 
            success: true, 
            message: `Đã cập nhật ${sanPhamsDoc.data.length} sản phẩm với các field mới`, 
            count: sanPhamsDoc.data.length 
        });
    } catch (error) {
        console.error("Lỗi migrate data:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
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
