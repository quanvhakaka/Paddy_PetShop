const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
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

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'img/');
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    }
});

const brandStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'img/');
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const baseName = (req.body.name || 'brand').trim();
        cb(null, baseName + ext);
    }
});

const upload = multer({ storage });
const brandUpload = multer({ storage: brandStorage });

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
