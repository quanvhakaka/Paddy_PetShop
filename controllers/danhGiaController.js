const mongoose = require('mongoose');
const SanPham = require('../models/SanPham');

const getCollectionDataDoc = async (colName, typeName) => {
    const col = mongoose.connection.db.collection(colName);
    let doc = await col.findOne({ type: "table", name: typeName });
    if (!doc) {
        doc = { type: "table", name: typeName, database: "shopthucung", data: [] };
        await col.insertOne(doc);
    }
    return doc;
};

const saveCollectionDataDoc = async (colName, typeName, data) => {
    const col = mongoose.connection.db.collection(colName);
    const result = await col.updateOne(
        { type: "table", name: typeName },
        { $set: { data } },
        { upsert: true }
    );
    if (!result.acknowledged) {
        throw new Error(`Không ghi được dữ liệu vào collection "${colName}"`);
    }
};

exports.createReview = async (req, res) => {
    try {
        const { userId, userName, productId, rating, noiDung, orderId } = req.body;

        if (!userId || !productId || !rating || !noiDung || !orderId) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin đánh giá!' });
        }

        const dgDoc = await getCollectionDataDoc("danhgiasanpham", "danhgiasanpham");
        const allReviews = dgDoc.data || [];

        // Check if user already reviewed this product in this order
        const existing = allReviews.find(r => r.MaNguoiDung === userId.toString() && r.MaSanPham === productId.toString() && r.MaDonHang === orderId.toString());
        if (existing) {
            return res.status(400).json({ success: false, message: 'Bạn đã đánh giá sản phẩm này cho đơn hàng này rồi!' });
        }

        // Generate next MaDanhGia
        const maxDgId = allReviews.reduce((max, r) => Math.max(max, Number(r.MaDanhGia) || 0), 0);
        const nextDgId = (maxDgId + 1).toString();

        const newReview = {
            MaDanhGia: nextDgId,
            MaNguoiDung: userId.toString(),
            MaSanPham: productId.toString(),
            SoSao: rating.toString(),
            NoiDung: noiDung,
            MaDonHang: orderId.toString(), // Include MaDonHang to prevent multiple reviews for the same order item
            NgayDanhGia: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };

        allReviews.push(newReview);
        await saveCollectionDataDoc("danhgiasanpham", "danhgiasanpham", allReviews);

        // Update product average rating
        const productReviews = allReviews.filter(r => r.MaSanPham === productId.toString());
        const avgRating = productReviews.reduce((sum, r) => sum + Number(r.SoSao), 0) / productReviews.length;
        const roundedRating = Math.round(avgRating * 10) / 10;

        // Update products doc
        const sanPhamsDoc = await SanPham.findOne({ type: "table", name: "sanpham" });
        if (sanPhamsDoc && sanPhamsDoc.data) {
            const prodIndex = sanPhamsDoc.data.findIndex(p => (p.id === Number(productId) || p.MaSanPham === productId.toString()));
            if (prodIndex !== -1) {
                sanPhamsDoc.data[prodIndex].rating = roundedRating;
                sanPhamsDoc.markModified('data');
                await sanPhamsDoc.save();
            }
        }

        res.status(201).json({ success: true, message: 'Đánh giá thành công!', data: newReview });

    } catch (err) {
        console.error("Lỗi khi đánh giá:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getProductReviews = async (req, res) => {
    try {
        const { productId } = req.params;
        const dgDoc = await getCollectionDataDoc("danhgiasanpham", "danhgiasanpham");
        const allReviews = dgDoc.data || [];
        const reviews = allReviews.filter(r => r.MaSanPham === productId.toString());
        
        // Map to client format
        const mapped = reviews.map(r => ({
            id: r.MaDanhGia,
            userId: r.MaNguoiDung,
            productId: Number(r.MaSanPham),
            rating: Number(r.SoSao),
            noiDung: r.NoiDung,
            orderId: r.MaDonHang,
            createdAt: r.NgayDanhGia
        }));

        res.status(200).json({ success: true, data: mapped });
    } catch (err) {
        console.error("Lỗi lấy đánh giá sản phẩm:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getUserReviews = async (req, res) => {
    try {
        const { userId } = req.params;
        const dgDoc = await getCollectionDataDoc("danhgiasanpham", "danhgiasanpham");
        const allReviews = dgDoc.data || [];
        const reviews = allReviews.filter(r => r.MaNguoiDung === userId.toString());
        
        // Map to client format
        const mapped = reviews.map(r => ({
            id: r.MaDanhGia,
            userId: r.MaNguoiDung,
            productId: Number(r.MaSanPham),
            rating: Number(r.SoSao),
            noiDung: r.NoiDung,
            orderId: r.MaDonHang,
            createdAt: r.NgayDanhGia
        }));

        res.status(200).json({ success: true, data: mapped });
    } catch (err) {
        console.error("Lỗi lấy đánh giá của người dùng:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};
