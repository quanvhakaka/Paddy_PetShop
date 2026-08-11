const express = require('express');
const router = express.Router();
const path = require('path');
const { createImageUpload } = require('../utils/upload');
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

const upload = createImageUpload();

// Logo thương hiệu được lưu theo tên thương hiệu
const brandUpload = createImageUpload((req, file) =>
    (req.body.name || 'brand').trim() + path.extname(file.originalname));

router.get('/', getSanPhams);
router.post('/migrate-data', migrateProductData);
router.get('/danhmuc', getDanhMucs);
router.get('/thuonghieu', getThuongHieus);
router.post('/thuonghieu', brandUpload.single('logo'), createThuongHieu);
router.put('/thuonghieu/:id', brandUpload.single('logo'), updateThuongHieu);
router.delete('/thuonghieu/:id', deleteThuongHieu);
router.get('/loaithucung', getLoaiThuCungs);
router.post('/', upload.single('img'), createSanPham);
router.put('/:id', upload.single('img'), updateSanPham);
router.delete('/:id', deleteSanPham);

module.exports = router;
