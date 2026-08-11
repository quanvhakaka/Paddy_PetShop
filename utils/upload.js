const multer = require('multer');

const IMAGE_DIR = 'img/';

// Upload ảnh vào img/, filename mặc định giữ nguyên tên file gốc
const createImageUpload = (filename) => multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, IMAGE_DIR),
        filename: (req, file, cb) => cb(null, filename ? filename(req, file) : file.originalname)
    })
});

module.exports = {
    IMAGE_DIR,
    createImageUpload
};
