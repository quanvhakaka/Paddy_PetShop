const DEFAULT_PRODUCT_IMAGE = 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500';

// HinhAnh có thể là tên file trong img/ hoặc URL đầy đủ
const resolveProductImage = (product, fallback = DEFAULT_PRODUCT_IMAGE) => {
    if (!product) return fallback;
    if (product.HinhAnh) {
        return product.HinhAnh.startsWith('http') ? product.HinhAnh : `img/${product.HinhAnh}`;
    }
    return product.img || fallback;
};

const findProductById = (products, productId) =>
    (products || []).find(p => p.MaSanPham === productId || p.id === Number(productId));

const productName = (product, productId) =>
    (product && (product.TenSanPham || product.title)) || `Sản phẩm #${productId}`;

// Dữ liệu cũ/mới dùng nhiều tên field khác nhau: lấy giá trị đầu tiên có nghĩa
const getField = (obj, ...fieldNames) => {
    for (const field of fieldNames) {
        if (obj && obj[field] !== undefined && obj[field] !== null && obj[field] !== '') {
            return obj[field];
        }
    }
    return '';
};

const getIntField = (obj, ...fieldNames) => parseInt(getField(obj, ...fieldNames)) || 0;

const getFloatField = (obj, ...fieldNames) => parseFloat(getField(obj, ...fieldNames)) || 0;

module.exports = {
    DEFAULT_PRODUCT_IMAGE,
    resolveProductImage,
    findProductById,
    productName,
    getField,
    getIntField,
    getFloatField
};
