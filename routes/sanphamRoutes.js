const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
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
} = require('../controllers/sanphamController');
const { requireAdmin } = require('../utils/auth');

const ALLOWED_IMAGE_TYPES = new Map([
    ['image/jpeg', '.jpg'],
    ['image/png', '.png'],
    ['image/gif', '.gif'],
    ['image/webp', '.webp']
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// Tên file do người dùng gửi không bao giờ được dùng trực tiếp (path traversal / ghi đè file)
const randomFileName = (prefix, mimetype) =>
    `${prefix}-${crypto.randomBytes(16).toString('hex')}${ALLOWED_IMAGE_TYPES.get(mimetype)}`;

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

const imageFileFilter = (req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
        return cb(badRequest('Chỉ hỗ trợ ảnh JPG, PNG, GIF hoặc WEBP'));
    }
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
        return cb(badRequest('Định dạng ảnh không hợp lệ'));
    }
    cb(null, true);
};

const makeUpload = (prefix) => multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, 'img/'),
        filename: (req, file, cb) => cb(null, randomFileName(prefix, file.mimetype))
    }),
    fileFilter: imageFileFilter,
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 }
});

const upload = makeUpload('product');
const brandUpload = makeUpload('brand');

router.get('/', getSanPhams);
router.post('/migrate-data', requireAdmin, migrateProductData);
router.get('/danhmuc', getDanhMucs);
router.get('/thuonghieu', getThuongHieus);
router.post('/thuonghieu', requireAdmin, brandUpload.single('logo'), createThuongHieu);
router.put('/thuonghieu/:id', requireAdmin, brandUpload.single('logo'), updateThuongHieu);
router.delete('/thuonghieu/:id', requireAdmin, deleteThuongHieu);
router.get('/loaithucung', getLoaiThuCungs);
router.post('/', requireAdmin, upload.single('img'), createSanPham);
router.put('/:id', requireAdmin, upload.single('img'), updateSanPham);
router.delete('/:id', requireAdmin, deleteSanPham);

module.exports = router;
