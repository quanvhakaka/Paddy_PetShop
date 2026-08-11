const mongoose = require('mongoose');
const DonHang = require("../models/DonHang");

// Helper to get collection directly using connection db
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
    await col.updateOne(
        { type: "table", name: typeName },
        { $set: { data } }
    );
};

exports.getOrdersByUser = async (req, res) => {
    try {
        const { userId } = req.params;

        // Load tables
        const donHangsDoc = await getCollectionDataDoc("donhang", "donhang");
        const chitietDoc = await getCollectionDataDoc("chitietdonhang", "chitietdonhang");
        const sanphamDoc = await getCollectionDataDoc("sanpham", "sanpham");

        const allOrders = donHangsDoc.data || [];
        const allDetails = chitietDoc.data || [];
        const allProducts = sanphamDoc.data || [];

        // Filter user orders
        let userOrders = allOrders.filter(o => o.MaNguoiDung === userId.toString());

        // Join products for each order
        let orders = userOrders.map(order => {
            const orderId = order.MaDonHang;
            
            // Find details
            const details = allDetails.filter(d => d.MaDonHang === orderId);
            
            // Map details to products list
            const sanPham = details.map(d => {
                const prod = allProducts.find(p => (p.MaSanPham === d.MaSanPham || p.id === Number(d.MaSanPham)));
                return {
                    id: Number(d.MaSanPham),
                    ten: prod ? prod.TenSanPham || prod.title : "Sản phẩm #" + d.MaSanPham,
                    gia: Number(d.DonGia),
                    soLuong: Number(d.SoLuong),
                    hinhAnh: prod ? (prod.HinhAnh ? (prod.HinhAnh.startsWith('http') ? prod.HinhAnh : `img/${prod.HinhAnh}`) : prod.img) : "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500"
                };
            });

            return {
                _id: orderId, // using MaDonHang as _id/id
                id: orderId,
                userId: order.MaNguoiDung,
                sanPham,
                tongTien: Number(order.TongTien),
                trangThai: order.TrangThai || "Đang xử lý",
                diaChi: order.DiaChiNhan || "Chưa cập nhật",
                phuongThucThanhToan: order.GhiChu && order.GhiChu.includes("Banking") ? "Chuyển khoản Ngân hàng (Ví/ATM)" : "Thanh toán khi nhận hàng (COD)",
                createdAt: order.NgayDat || new Date().toISOString()
            };
        });

        // Seed mock orders if none exist
        if (orders.length === 0) {
            // Find some products from DB to use
            const prod1 = allProducts[0] || { MaSanPham: "1", TenSanPham: "Sản phẩm test 1", Gia: 100000 };
            const prod2 = allProducts[1] || { MaSanPham: "2", TenSanPham: "Sản phẩm test 2", Gia: 50000 };

            const nextOrderId = (allOrders.length + 1).toString();
            const nextOrderId2 = (allOrders.length + 2).toString();

            const mockOrders = [
                {
                    MaDonHang: nextOrderId,
                    MaNguoiDung: userId.toString(),
                    TongTien: "235000.00",
                    DiaChiNhan: "123 Đường Ba Tháng Hai, Quận 10, TP. Hồ Chí Minh",
                    SoDienThoai: "0369453583",
                    TrangThai: "đã nhận hàng",
                    GhiChu: "COD",
                    NgayDat: new Date().toISOString().replace('T', ' ').substring(0, 19),
                    NgayCapNhat: new Date().toISOString().replace('T', ' ').substring(0, 19)
                },
                {
                    MaDonHang: nextOrderId2,
                    MaNguoiDung: userId.toString(),
                    TongTien: "320000.00",
                    DiaChiNhan: "123 Đường Ba Tháng Hai, Quận 10, TP. Hồ Chí Minh",
                    SoDienThoai: "0369453583",
                    TrangThai: "Đang xử lý",
                    GhiChu: "Banking",
                    NgayDat: new Date().toISOString().replace('T', ' ').substring(0, 19),
                    NgayCapNhat: new Date().toISOString().replace('T', ' ').substring(0, 19)
                }
            ];

            // Add details
            const nextDetailId = allDetails.length + 1;
            const mockDetails = [
                {
                    MaChiTiet: nextDetailId.toString(),
                    MaDonHang: nextOrderId,
                    MaSanPham: prod1.MaSanPham || prod1.id.toString(),
                    SoLuong: "2",
                    DonGia: (prod1.Gia || prod1.price || 100000).toString(),
                    ThanhTien: ((prod1.Gia || prod1.price || 100000) * 2).toString()
                },
                {
                    MaChiTiet: (nextDetailId + 1).toString(),
                    MaDonHang: nextOrderId,
                    MaSanPham: prod2.MaSanPham || prod2.id.toString(),
                    SoLuong: "1",
                    DonGia: (prod2.Gia || prod2.price || 35000).toString(),
                    ThanhTien: (prod2.Gia || prod2.price || 35000).toString()
                },
                {
                    MaChiTiet: (nextDetailId + 2).toString(),
                    MaDonHang: nextOrderId2,
                    MaSanPham: prod1.MaSanPham || prod1.id.toString(),
                    SoLuong: "1",
                    DonGia: (prod1.Gia || prod1.price || 100000).toString(),
                    ThanhTien: (prod1.Gia || prod1.price || 100000).toString()
                }
            ];

            // Push to memory and database
            allOrders.push(...mockOrders);
            allDetails.push(...mockDetails);

            await saveCollectionDataDoc("donhang", "donhang", allOrders);
            await saveCollectionDataDoc("chitietdonhang", "chitietdonhang", allDetails);

            // Re-run mapping
            userOrders = allOrders.filter(o => o.MaNguoiDung === userId.toString());
            orders = userOrders.map(order => {
                const orderId = order.MaDonHang;
                const details = allDetails.filter(d => d.MaDonHang === orderId);
                const sanPham = details.map(d => {
                    const prod = allProducts.find(p => (p.MaSanPham === d.MaSanPham || p.id === Number(d.MaSanPham)));
                    return {
                        id: Number(d.MaSanPham),
                        ten: prod ? prod.TenSanPham || prod.title : "Sản phẩm #" + d.MaSanPham,
                        gia: Number(d.DonGia),
                        soLuong: Number(d.SoLuong),
                        hinhAnh: prod ? (prod.HinhAnh ? (prod.HinhAnh.startsWith('http') ? prod.HinhAnh : `img/${prod.HinhAnh}`) : prod.img) : "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500"
                    };
                });

                return {
                    _id: orderId,
                    id: orderId,
                    userId: order.MaNguoiDung,
                    sanPham,
                    tongTien: Number(order.TongTien),
                    trangThai: order.TrangThai || "Đang xử lý",
                    diaChi: order.DiaChiNhan || "Chưa cập nhật",
                    phuongThucThanhToan: order.GhiChu && order.GhiChu.includes("Banking") ? "Chuyển khoản Ngân hàng (Ví/ATM)" : "Thanh toán khi nhận hàng (COD)",
                    createdAt: order.NgayDat || new Date().toISOString()
                };
            });
        }

        // Sort descending by date/id
        orders.sort((a, b) => Number(b.id) - Number(a.id));

        res.json({
            success: true,
            data: orders
        });

    } catch (err) {
        console.error("Lỗi getOrdersByUser:", err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.createOrder = async (req, res) => {
    try {
        const { sanPham, diaChi, soDienThoai, phuongThucThanhToan } = req.body;
        // Danh tính luôn lấy từ token, không tin userId do client gửi
        const userId = req.user ? req.user.id : "guest";

        if (!Array.isArray(sanPham) || sanPham.length === 0 || sanPham.length > 100) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng không hợp lệ!' });
        }
        const items = sanPham.map(sp => ({
            id: sp && sp.id !== undefined ? String(sp.id) : '',
            soLuong: Number(sp && sp.soLuong),
            gia: Number(sp && sp.gia)
        }));
        const invalidItem = items.some(sp =>
            !sp.id ||
            !Number.isInteger(sp.soLuong) || sp.soLuong < 1 || sp.soLuong > 1000 ||
            !Number.isFinite(sp.gia) || sp.gia < 0
        );
        if (invalidItem) {
            return res.status(400).json({ success: false, message: 'Sản phẩm trong giỏ hàng không hợp lệ!' });
        }
        const total = items.reduce((sum, sp) => sum + sp.gia * sp.soLuong, 0);
        if (typeof diaChi !== 'string' || diaChi.trim().length === 0 || diaChi.length > 500) {
            return res.status(400).json({ success: false, message: 'Địa chỉ nhận hàng không hợp lệ!' });
        }

        const donHangsDoc = await getCollectionDataDoc("donhang", "donhang");
        const chitietDoc = await getCollectionDataDoc("chitietdonhang", "chitietdonhang");

        const allOrders = donHangsDoc.data || [];
        const allDetails = chitietDoc.data || [];

        // Generate next MaDonHang
        const maxOrderId = allOrders.reduce((max, o) => Math.max(max, Number(o.MaDonHang) || 0), 0);
        const nextOrderId = (maxOrderId + 1).toString();

        const newOrder = {
            MaDonHang: nextOrderId,
            MaNguoiDung: userId.toString(),
            TongTien: total.toFixed(2),
            DiaChiNhan: diaChi.trim(),
            SoDienThoai: typeof soDienThoai === 'string' ? soDienThoai.slice(0, 20) : "",
            TrangThai: "Đang xử lý",
            GhiChu: typeof phuongThucThanhToan === 'string' ? phuongThucThanhToan.slice(0, 200) : "",
            NgayDat: new Date().toISOString().replace('T', ' ').substring(0, 19),
            NgayCapNhat: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };

        allOrders.push(newOrder);

        // Add details
        let detailId = allDetails.reduce((max, d) => Math.max(max, Number(d.MaChiTiet) || 0), 0) + 1;
        
        const details = items.map(sp => {
            const newDetail = {
                MaChiTiet: (detailId++).toString(),
                MaDonHang: nextOrderId,
                MaSanPham: sp.id,
                SoLuong: sp.soLuong.toString(),
                DonGia: sp.gia.toFixed(2),
                ThanhTien: (sp.gia * sp.soLuong).toFixed(2)
            };
            return newDetail;
        });

        allDetails.push(...details);

        await saveCollectionDataDoc("donhang", "donhang", allOrders);
        await saveCollectionDataDoc("chitietdonhang", "chitietdonhang", allDetails);

        res.status(201).json({
            success: true,
            data: {
                id: nextOrderId,
                userId,
                sanPham: items,
                tongTien: total,
                trangThai: "Đang xử lý",
                diaChi,
                phuongThucThanhToan
            }
        });

    } catch (err) {
        console.error("Lỗi createOrder:", err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.getAllOrders = async (req, res) => {
    try {
        const donHangsDoc = await getCollectionDataDoc("donhang", "donhang");
        const chitietDoc = await getCollectionDataDoc("chitietdonhang", "chitietdonhang");
        const sanphamDoc = await getCollectionDataDoc("sanpham", "sanpham");
        const nguoiDungDoc = await getCollectionDataDoc("nguoidung", "nguoidung");

        const allOrders = donHangsDoc.data || [];
        const allDetails = chitietDoc.data || [];
        const allProducts = sanphamDoc.data || [];
        const allUsers = nguoiDungDoc.data || [];

        const orders = allOrders.map(order => {
            const orderId = order.MaDonHang;
            const details = allDetails.filter(d => d.MaDonHang === orderId);
            
            const items = details.map(d => {
                const prod = allProducts.find(p => (p.MaSanPham === d.MaSanPham || p.id === Number(d.MaSanPham)));
                return {
                    id: Number(d.MaSanPham),
                    title: prod ? prod.TenSanPham || prod.title : "Sản phẩm #" + d.MaSanPham,
                    price: Number(d.DonGia),
                    quantity: Number(d.SoLuong),
                    img: prod ? (prod.HinhAnh ? (prod.HinhAnh.startsWith('http') ? prod.HinhAnh : `img/${prod.HinhAnh}`) : prod.img) : "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500"
                };
            });

            const user = allUsers.find(u => u.MaNguoiDung === order.MaNguoiDung);

            // Map payment method
            let paymentMethod = "cod";
            if (order.GhiChu && (order.GhiChu.toLowerCase().includes("banking") || order.GhiChu.toLowerCase().includes("chuyển khoản"))) {
                paymentMethod = "banking";
            }

            // Map status
            let status = "pending";
            if (order.TrangThai) {
                const statusLower = order.TrangThai.toLowerCase();
                if (statusLower === "đang giao") status = "shipping";
                else if (statusLower === "đã giao" || statusLower === "đã nhận hàng") status = "completed";
                else if (statusLower === "đã hủy") status = "cancelled";
            }

            return {
                id: orderId,
                customerName: user ? user.TenNguoiDung : "Khách hàng #" + order.MaNguoiDung,
                customerEmail: user ? user.Email : "guest@paddy.vn",
                customerPhone: order.SoDienThoai || (user ? user.SoDienThoai : "N/A"),
                shippingAddress: order.DiaChiNhan || "Chưa cập nhật",
                paymentMethod,
                orderDate: order.NgayDat || new Date().toISOString(),
                items,
                totalPrice: Number(order.TongTien),
                status
            };
        });

        // Sort descending by id
        orders.sort((a, b) => Number(b.id) - Number(a.id));

        res.json({
            success: true,
            data: orders
        });
    } catch (err) {
        console.error("Lỗi getAllOrders:", err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.updateOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, customerName, customerPhone, shippingAddress, paymentMethod, items } = req.body;

        const donHangsDoc = await getCollectionDataDoc("donhang", "donhang");
        const allOrders = donHangsDoc.data || [];

        const orderIndex = allOrders.findIndex(o => o.MaDonHang === id);
        if (orderIndex === -1) {
            return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng!" });
        }

        const currentOrder = allOrders[orderIndex];

        // 1. Enforce Status Flow Business Logic
        if (status) {
            const currentStatusLower = (currentOrder.TrangThai || "Đang xử lý").toLowerCase();
            const newStatusLower = status.toLowerCase();

            // Mapping external status ('pending', 'shipping', 'completed', 'cancelled') to Vietnamese
            let newTrangThai = "Đang xử lý";
            if (newStatusLower === "shipping" || newStatusLower === "đang giao") newTrangThai = "Đang giao";
            else if (newStatusLower === "completed" || newStatusLower === "đã giao") newTrangThai = "Đã giao";
            else if (newStatusLower === "cancelled" || newStatusLower === "đã hủy") newTrangThai = "Đã hủy";

            // If current status is terminal, no changes allowed
            if (currentStatusLower === "đã giao" || currentStatusLower === "đã nhận hàng") {
                if (newTrangThai.toLowerCase() !== "đã giao" && newTrangThai.toLowerCase() !== "đã nhận hàng") {
                    return res.status(400).json({ success: false, message: "Đơn hàng đã giao, không thể thay đổi trạng thái!" });
                }
            }
            if (currentStatusLower === "đã hủy") {
                if (newTrangThai.toLowerCase() !== "đã hủy") {
                    return res.status(400).json({ success: false, message: "Đơn hàng đã hủy, không thể thay đổi trạng thái!" });
                }
            }

            // Flow logic transitions:
            // "Đang xử lý" can transition to: "Đang giao", "Đã hủy"
            // "Đang giao" can transition to: "Đã giao", "Đã hủy"
            if (currentStatusLower === "đang xử lý") {
                // valid transitions: "đang xử lý", "đang giao", "đã hủy"
                const valid = ["đang xử lý", "đang giao", "đã hủy"];
                if (!valid.includes(newTrangThai.toLowerCase())) {
                    return res.status(400).json({ success: false, message: "Đơn hàng đang xử lý chỉ có thể chuyển sang Đang giao hoặc Đã hủy!" });
                }
            }
            if (currentStatusLower === "đang giao") {
                // valid transitions: "đang giao", "đã giao", "đã hủy"
                const valid = ["đang giao", "đã giao", "đã hủy"];
                if (!valid.includes(newTrangThai.toLowerCase())) {
                    return res.status(400).json({ success: false, message: "Đơn hàng đang giao chỉ có thể chuyển sang Đã giao hoặc Đã hủy!" });
                }
            }

            currentOrder.TrangThai = newTrangThai;
        }

        // 2. Update other fields if provided
        if (shippingAddress) currentOrder.DiaChiNhan = shippingAddress;
        if (customerPhone) currentOrder.SoDienThoai = customerPhone;
        if (paymentMethod) {
            currentOrder.GhiChu = paymentMethod === "banking" ? "Chuyển khoản Ngân hàng (Ví/ATM)" : "Thanh toán khi nhận hàng (COD)";
        }

        currentOrder.NgayCapNhat = new Date().toISOString().replace('T', ' ').substring(0, 19);

        // If items are modified, we need to update chitietdonhang
        if (items && Array.isArray(items)) {
            const chitietDoc = await getCollectionDataDoc("chitietdonhang", "chitietdonhang");
            let allDetails = chitietDoc.data || [];

            // Remove existing items for this order
            allDetails = allDetails.filter(d => d.MaDonHang !== id);

            // Add new items
            let detailId = allDetails.reduce((max, d) => Math.max(max, Number(d.MaChiTiet) || 0), 0) + 1;
            const newDetails = items.map(sp => ({
                MaChiTiet: (detailId++).toString(),
                MaDonHang: id,
                MaSanPham: sp.id.toString(),
                SoLuong: sp.quantity.toString(),
                DonGia: sp.price.toFixed(2),
                ThanhTien: (sp.price * sp.quantity).toFixed(2)
            }));

            allDetails.push(...newDetails);
            await saveCollectionDataDoc("chitietdonhang", "chitietdonhang", allDetails);

            // Recalculate total price
            const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            currentOrder.TongTien = total.toFixed(2);
        }

        await saveCollectionDataDoc("donhang", "donhang", allOrders);

        res.json({
            success: true,
            message: "Cập nhật đơn hàng thành công!",
            data: currentOrder
        });
    } catch (err) {
        console.error("Lỗi updateOrder:", err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};