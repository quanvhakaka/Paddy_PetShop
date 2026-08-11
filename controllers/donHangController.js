const {
    getCollectionDataDoc,
    saveCollectionDataDoc,
    nextId
} = require('../utils/tableDoc');
const { sendSuccess, sendError, sendServerError } = require('../utils/response');
const { toSqlDateTime } = require('../utils/datetime');
const { toOrderStatusVn, toPaymentLabel } = require('../utils/mappings');
const {
    mapOrderForUser,
    mapOrderForAdmin,
    buildOrderDetails,
    sortByIdDesc
} = require('../utils/order');

exports.getOrdersByUser = async (req, res) => {
    try {
        const { userId } = req.params;

        // Load tables
        const donHangsDoc = await getCollectionDataDoc('donhang');
        const chitietDoc = await getCollectionDataDoc('chitietdonhang');
        const sanphamDoc = await getCollectionDataDoc('sanpham');

        const allOrders = donHangsDoc.data;
        const allDetails = chitietDoc.data;
        const allProducts = sanphamDoc.data;

        const ordersOfUser = () => allOrders
            .filter(o => o.MaNguoiDung === userId.toString())
            .map(order => mapOrderForUser(order, allDetails, allProducts));

        let orders = ordersOfUser();

        // Seed mock orders if none exist
        if (orders.length === 0) {
            // Find some products from DB to use
            const prod1 = allProducts[0] || { MaSanPham: '1', TenSanPham: 'Sản phẩm test 1', Gia: 100000 };
            const prod2 = allProducts[1] || { MaSanPham: '2', TenSanPham: 'Sản phẩm test 2', Gia: 50000 };

            const nextOrderId = (allOrders.length + 1).toString();
            const nextOrderId2 = (allOrders.length + 2).toString();
            const now = toSqlDateTime();

            const mockOrders = [
                {
                    MaDonHang: nextOrderId,
                    MaNguoiDung: userId.toString(),
                    TongTien: '235000.00',
                    DiaChiNhan: '123 Đường Ba Tháng Hai, Quận 10, TP. Hồ Chí Minh',
                    SoDienThoai: '0369453583',
                    TrangThai: 'đã nhận hàng',
                    GhiChu: 'COD',
                    NgayDat: now,
                    NgayCapNhat: now
                },
                {
                    MaDonHang: nextOrderId2,
                    MaNguoiDung: userId.toString(),
                    TongTien: '320000.00',
                    DiaChiNhan: '123 Đường Ba Tháng Hai, Quận 10, TP. Hồ Chí Minh',
                    SoDienThoai: '0369453583',
                    TrangThai: 'Đang xử lý',
                    GhiChu: 'Banking',
                    NgayDat: now,
                    NgayCapNhat: now
                }
            ];

            const mockItems = [
                { orderId: nextOrderId, product: prod1, quantity: 2, fallbackPrice: 100000 },
                { orderId: nextOrderId, product: prod2, quantity: 1, fallbackPrice: 35000 },
                { orderId: nextOrderId2, product: prod1, quantity: 1, fallbackPrice: 100000 }
            ];
            let mockDetailId = Number(nextId(allDetails, 'MaChiTiet'));
            const mockDetails = mockItems.map(mock => {
                const price = mock.product.Gia || mock.product.price || mock.fallbackPrice;
                return {
                    MaChiTiet: (mockDetailId++).toString(),
                    MaDonHang: mock.orderId,
                    MaSanPham: (mock.product.MaSanPham || mock.product.id).toString(),
                    SoLuong: mock.quantity.toString(),
                    DonGia: price.toString(),
                    ThanhTien: (price * mock.quantity).toString()
                };
            });

            // Push to memory and database
            allOrders.push(...mockOrders);
            allDetails.push(...mockDetails);

            await saveCollectionDataDoc('donhang', allOrders);
            await saveCollectionDataDoc('chitietdonhang', allDetails);

            orders = ordersOfUser();
        }

        // Sort descending by date/id
        sortByIdDesc(orders);

        sendSuccess(res, { data: orders });
    } catch (err) {
        sendServerError(res, 'Lỗi getOrdersByUser', err, err.message);
    }
};

exports.createOrder = async (req, res) => {
    try {
        const { userId, sanPham, tongTien, diaChi, soDienThoai, phuongThucThanhToan } = req.body;

        const donHangsDoc = await getCollectionDataDoc('donhang');
        const chitietDoc = await getCollectionDataDoc('chitietdonhang');

        const allOrders = donHangsDoc.data;
        const allDetails = chitietDoc.data;

        const nextOrderId = nextId(allOrders, 'MaDonHang');
        const now = toSqlDateTime();

        const newOrder = {
            MaDonHang: nextOrderId,
            MaNguoiDung: userId.toString(),
            TongTien: tongTien.toFixed(2),
            DiaChiNhan: diaChi,
            SoDienThoai: soDienThoai || '',
            TrangThai: 'Đang xử lý',
            GhiChu: phuongThucThanhToan,
            NgayDat: now,
            NgayCapNhat: now
        };

        allOrders.push(newOrder);

        const details = buildOrderDetails(
            sanPham,
            nextOrderId,
            allDetails,
            sp => ({ id: sp.id, quantity: sp.soLuong, price: sp.gia })
        );

        allDetails.push(...details);

        await saveCollectionDataDoc('donhang', allOrders);
        await saveCollectionDataDoc('chitietdonhang', allDetails);

        sendSuccess(res, {
            data: {
                id: nextOrderId,
                userId,
                sanPham,
                tongTien,
                trangThai: 'Đang xử lý',
                diaChi,
                phuongThucThanhToan
            }
        }, 201);
    } catch (err) {
        sendServerError(res, 'Lỗi createOrder', err, err.message);
    }
};

exports.getAllOrders = async (req, res) => {
    try {
        const donHangsDoc = await getCollectionDataDoc('donhang');
        const chitietDoc = await getCollectionDataDoc('chitietdonhang');
        const sanphamDoc = await getCollectionDataDoc('sanpham');
        const nguoiDungDoc = await getCollectionDataDoc('nguoidung');

        const orders = donHangsDoc.data.map(order =>
            mapOrderForAdmin(order, chitietDoc.data, sanphamDoc.data, nguoiDungDoc.data)
        );

        // Sort descending by id
        sortByIdDesc(orders);

        sendSuccess(res, { data: orders });
    } catch (err) {
        sendServerError(res, 'Lỗi getAllOrders', err, err.message);
    }
};

exports.updateOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, customerPhone, shippingAddress, paymentMethod, items } = req.body;

        const donHangsDoc = await getCollectionDataDoc('donhang');
        const allOrders = donHangsDoc.data;

        const currentOrder = allOrders.find(o => o.MaDonHang === id);
        if (!currentOrder) {
            return sendError(res, 404, 'Không tìm thấy đơn hàng!');
        }

        // 1. Enforce Status Flow Business Logic
        if (status) {
            const currentStatusLower = (currentOrder.TrangThai || 'Đang xử lý').toLowerCase();
            const newTrangThai = toOrderStatusVn(status);
            const newStatusLower = newTrangThai.toLowerCase();

            // If current status is terminal, no changes allowed
            if (currentStatusLower === 'đã giao' || currentStatusLower === 'đã nhận hàng') {
                if (newStatusLower !== 'đã giao' && newStatusLower !== 'đã nhận hàng') {
                    return sendError(res, 400, 'Đơn hàng đã giao, không thể thay đổi trạng thái!');
                }
            }
            if (currentStatusLower === 'đã hủy' && newStatusLower !== 'đã hủy') {
                return sendError(res, 400, 'Đơn hàng đã hủy, không thể thay đổi trạng thái!');
            }

            // Flow logic transitions
            if (currentStatusLower === 'đang xử lý' && !['đang xử lý', 'đang giao', 'đã hủy'].includes(newStatusLower)) {
                return sendError(res, 400, 'Đơn hàng đang xử lý chỉ có thể chuyển sang Đang giao hoặc Đã hủy!');
            }
            if (currentStatusLower === 'đang giao' && !['đang giao', 'đã giao', 'đã hủy'].includes(newStatusLower)) {
                return sendError(res, 400, 'Đơn hàng đang giao chỉ có thể chuyển sang Đã giao hoặc Đã hủy!');
            }

            currentOrder.TrangThai = newTrangThai;
        }

        // 2. Update other fields if provided
        if (shippingAddress) currentOrder.DiaChiNhan = shippingAddress;
        if (customerPhone) currentOrder.SoDienThoai = customerPhone;
        if (paymentMethod) currentOrder.GhiChu = toPaymentLabel(paymentMethod);

        currentOrder.NgayCapNhat = toSqlDateTime();

        // If items are modified, we need to update chitietdonhang
        if (items && Array.isArray(items)) {
            const chitietDoc = await getCollectionDataDoc('chitietdonhang');
            const otherDetails = chitietDoc.data.filter(d => d.MaDonHang !== id);

            const newDetails = buildOrderDetails(
                items,
                id,
                otherDetails,
                sp => ({ id: sp.id, quantity: sp.quantity, price: sp.price })
            );

            await saveCollectionDataDoc('chitietdonhang', [...otherDetails, ...newDetails]);

            // Recalculate total price
            const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            currentOrder.TongTien = total.toFixed(2);
        }

        await saveCollectionDataDoc('donhang', allOrders);

        sendSuccess(res, {
            message: 'Cập nhật đơn hàng thành công!',
            data: currentOrder
        });
    } catch (err) {
        sendServerError(res, 'Lỗi updateOrder', err, err.message);
    }
};
