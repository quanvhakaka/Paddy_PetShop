const { nextId } = require('./tableDoc');
const { toPaymentCode, toPaymentLabelFromNote, toOrderStatusCode } = require('./mappings');
const { resolveProductImage, findProductById, productName } = require('./product');

const detailsOfOrder = (allDetails, orderId) =>
    (allDetails || []).filter(d => d.MaDonHang === orderId);

// Ghép chi tiết đơn hàng với sản phẩm về dạng chung
const buildOrderItems = (details, allProducts) =>
    (details || []).map(d => {
        const product = findProductById(allProducts, d.MaSanPham);
        return {
            id: Number(d.MaSanPham),
            name: productName(product, d.MaSanPham),
            price: Number(d.DonGia),
            quantity: Number(d.SoLuong),
            img: resolveProductImage(product)
        };
    });

// Đơn hàng cho trang khách hàng
const mapOrderForUser = (order, allDetails, allProducts) => {
    const orderId = order.MaDonHang;
    return {
        _id: orderId, // dùng MaDonHang làm _id/id
        id: orderId,
        userId: order.MaNguoiDung,
        sanPham: buildOrderItems(detailsOfOrder(allDetails, orderId), allProducts).map(item => ({
            id: item.id,
            ten: item.name,
            gia: item.price,
            soLuong: item.quantity,
            hinhAnh: item.img
        })),
        tongTien: Number(order.TongTien),
        trangThai: order.TrangThai || 'Đang xử lý',
        diaChi: order.DiaChiNhan || 'Chưa cập nhật',
        phuongThucThanhToan: toPaymentLabelFromNote(order.GhiChu),
        createdAt: order.NgayDat || new Date().toISOString()
    };
};

// Đơn hàng cho trang quản trị
const mapOrderForAdmin = (order, allDetails, allProducts, allUsers) => {
    const orderId = order.MaDonHang;
    const user = (allUsers || []).find(u => u.MaNguoiDung === order.MaNguoiDung);
    return {
        id: orderId,
        customerName: user ? user.TenNguoiDung : `Khách hàng #${order.MaNguoiDung}`,
        customerEmail: user ? user.Email : 'guest@paddy.vn',
        customerPhone: order.SoDienThoai || (user ? user.SoDienThoai : 'N/A'),
        shippingAddress: order.DiaChiNhan || 'Chưa cập nhật',
        paymentMethod: toPaymentCode(order.GhiChu),
        orderDate: order.NgayDat || new Date().toISOString(),
        items: buildOrderItems(detailsOfOrder(allDetails, orderId), allProducts).map(item => ({
            id: item.id,
            title: item.name,
            price: item.price,
            quantity: item.quantity,
            img: item.img
        })),
        totalPrice: Number(order.TongTien),
        status: toOrderStatusCode(order.TrangThai)
    };
};

// Tạo bản ghi chitietdonhang, getItem trả về { id, quantity, price }
const buildOrderDetails = (items, orderId, existingDetails, getItem) => {
    let detailId = Number(nextId(existingDetails, 'MaChiTiet'));
    return (items || []).map(item => {
        const { id, quantity, price } = getItem(item);
        return {
            MaChiTiet: (detailId++).toString(),
            MaDonHang: orderId,
            MaSanPham: id.toString(),
            SoLuong: quantity.toString(),
            DonGia: price.toFixed(2),
            ThanhTien: (price * quantity).toFixed(2)
        };
    });
};

const sortByIdDesc = (orders) => orders.sort((a, b) => Number(b.id) - Number(a.id));

module.exports = {
    detailsOfOrder,
    buildOrderItems,
    mapOrderForUser,
    mapOrderForAdmin,
    buildOrderDetails,
    sortByIdDesc
};
