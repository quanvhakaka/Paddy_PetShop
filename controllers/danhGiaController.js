const SanPham = require('../models/SanPham');
const {
    getCollectionDataDoc,
    saveCollectionDataDoc,
    saveModelDataDoc,
    nextId
} = require('../utils/tableDoc');
const { sendSuccess, sendError, sendServerError } = require('../utils/response');
const { toSqlDateTime } = require('../utils/datetime');

const REVIEW_COLLECTION = 'danhgiasanpham';

const mapReview = (r) => ({
    id: r.MaDanhGia,
    userId: r.MaNguoiDung,
    productId: Number(r.MaSanPham),
    rating: Number(r.SoSao),
    noiDung: r.NoiDung,
    orderId: r.MaDonHang,
    createdAt: r.NgayDanhGia
});

// Lấy đánh giá theo một field bất kỳ rồi map về định dạng client
const respondWithReviews = async (res, field, value, context) => {
    try {
        const dgDoc = await getCollectionDataDoc(REVIEW_COLLECTION);
        const reviews = dgDoc.data.filter(r => r[field] === value.toString());
        sendSuccess(res, { data: reviews.map(mapReview) });
    } catch (err) {
        sendServerError(res, context, err, err.message);
    }
};

exports.createReview = async (req, res) => {
    try {
        const { userId, productId, rating, noiDung, orderId } = req.body;

        if (!userId || !productId || !rating || !noiDung || !orderId) {
            return sendError(res, 400, 'Thiếu thông tin đánh giá!');
        }

        const dgDoc = await getCollectionDataDoc(REVIEW_COLLECTION);
        const allReviews = dgDoc.data;

        // Check if user already reviewed this product in this order
        const existing = allReviews.find(r => r.MaNguoiDung === userId.toString() && r.MaSanPham === productId.toString() && r.MaDonHang === orderId.toString());
        if (existing) {
            return sendError(res, 400, 'Bạn đã đánh giá sản phẩm này cho đơn hàng này rồi!');
        }

        const newReview = {
            MaDanhGia: nextId(allReviews, 'MaDanhGia'),
            MaNguoiDung: userId.toString(),
            MaSanPham: productId.toString(),
            SoSao: rating.toString(),
            NoiDung: noiDung,
            MaDonHang: orderId.toString(), // Include MaDonHang to prevent multiple reviews for the same order item
            NgayDanhGia: toSqlDateTime()
        };

        allReviews.push(newReview);
        await saveCollectionDataDoc(REVIEW_COLLECTION, allReviews);

        // Update product average rating
        const productReviews = allReviews.filter(r => r.MaSanPham === productId.toString());
        const avgRating = productReviews.reduce((sum, r) => sum + Number(r.SoSao), 0) / productReviews.length;
        const roundedRating = Math.round(avgRating * 10) / 10;

        // Update products doc
        const sanPhamsDoc = await SanPham.findOne({ type: 'table', name: 'sanpham' });
        if (sanPhamsDoc && sanPhamsDoc.data) {
            const prodIndex = sanPhamsDoc.data.findIndex(p => (p.id === Number(productId) || p.MaSanPham === productId.toString()));
            if (prodIndex !== -1) {
                sanPhamsDoc.data[prodIndex].rating = roundedRating;
                await saveModelDataDoc(sanPhamsDoc);
            }
        }

        sendSuccess(res, { message: 'Đánh giá thành công!', data: newReview }, 201);
    } catch (err) {
        sendServerError(res, 'Lỗi khi đánh giá', err, err.message);
    }
};

exports.getProductReviews = (req, res) =>
    respondWithReviews(res, 'MaSanPham', req.params.productId, 'Lỗi getProductReviews');

exports.getUserReviews = (req, res) =>
    respondWithReviews(res, 'MaNguoiDung', req.params.userId, 'Lỗi getUserReviews');
