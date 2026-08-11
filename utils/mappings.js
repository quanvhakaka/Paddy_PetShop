const PAYMENT_LABELS = {
    cod: 'Thanh toán khi nhận hàng (COD)',
    banking: 'Chuyển khoản Ngân hàng (Ví/ATM)'
};

// Ghi chú đơn hàng ("COD" / "Banking" / "Chuyển khoản...") => mã phương thức
const toPaymentCode = (note) => {
    const value = (note || '').toLowerCase();
    return value.includes('banking') || value.includes('chuyển khoản') ? 'banking' : 'cod';
};

const toPaymentLabel = (code) => PAYMENT_LABELS[code] || PAYMENT_LABELS.cod;

const toPaymentLabelFromNote = (note) => toPaymentLabel(toPaymentCode(note));

const ORDER_STATUS_VN = {
    pending: 'Đang xử lý',
    shipping: 'Đang giao',
    completed: 'Đã giao',
    cancelled: 'Đã hủy'
};

const ORDER_STATUS_CODES = {
    'đang xử lý': 'pending',
    'đang giao': 'shipping',
    'đã giao': 'completed',
    'đã nhận hàng': 'completed',
    'đã hủy': 'cancelled'
};

// TrangThai tiếng Việt => mã trạng thái cho frontend
const toOrderStatusCode = (trangThai) =>
    ORDER_STATUS_CODES[(trangThai || '').toLowerCase()] || 'pending';

// Mã trạng thái (hoặc tiếng Việt) => TrangThai lưu trong database
const toOrderStatusVn = (status) => {
    const value = (status || '').toLowerCase();
    return ORDER_STATUS_VN[value] || ORDER_STATUS_VN[toOrderStatusCode(value)];
};

const APPOINTMENT_STATUS_VN = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy'
};

const APPOINTMENT_STATUS_CODES = {
    'chờ xác nhận': 'pending',
    'đã xác nhận': 'confirmed',
    'hoàn thành': 'completed',
    'đã hủy': 'cancelled'
};

const toAppointmentStatusVn = (status) =>
    APPOINTMENT_STATUS_VN[status] || APPOINTMENT_STATUS_VN.pending;

const toAppointmentStatusCode = (trangThai) =>
    APPOINTMENT_STATUS_CODES[(trangThai || '').toLowerCase()] || 'pending';

const PET_TYPE_VN = {
    dog: 'Chó',
    cat: 'Mèo',
    rabbit: 'Thỏ'
};

const PET_TYPE_CODES = {
    'chó': 'dog',
    'mèo': 'cat',
    'thỏ': 'rabbit'
};

// "dog" / "Chó" => "Chó" (mặc định "Khác")
const toPetTypeVn = (petType) => {
    const value = (petType || '').toLowerCase();
    return PET_TYPE_VN[value] || PET_TYPE_VN[PET_TYPE_CODES[value]] || 'Khác';
};

// "Chó" => "dog" (mặc định "dog")
const toPetTypeCode = (loaiThuCung) =>
    PET_TYPE_CODES[(loaiThuCung || '').toLowerCase()] || 'dog';

module.exports = {
    PAYMENT_LABELS,
    toPaymentCode,
    toPaymentLabel,
    toPaymentLabelFromNote,
    ORDER_STATUS_VN,
    toOrderStatusCode,
    toOrderStatusVn,
    APPOINTMENT_STATUS_VN,
    toAppointmentStatusVn,
    toAppointmentStatusCode,
    toPetTypeVn,
    toPetTypeCode
};
