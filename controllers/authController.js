const NguoiDung = require('../models/NguoiDung');
const { getModelDataDoc, saveModelDataDoc, nextId } = require('../utils/tableDoc');
const { sendSuccess, sendError, sendServerError } = require('../utils/response');

const USER_TABLE = 'nguoidung';

const mapUser = (u) => ({
    id: u.MaNguoiDung,
    fullName: u.TenNguoiDung,
    email: u.Email,
    phone: u.SoDienThoai,
    roleId: u.MaVaiTro, // Dùng để phân biệt admin/user
    status: u.TrangThai
});

// Đăng ký tài khoản
const register = async (req, res) => {
    try {
        const { fullName, email, phone, password } = req.body;

        const nguoiDungDoc = await getModelDataDoc(NguoiDung, USER_TABLE);

        // Kiểm tra email tồn tại
        const exists = nguoiDungDoc.data.find(u => u.Email === email);
        if (exists) {
            return sendError(res, 400, 'Email này đã được sử dụng!');
        }

        // Tạo user mới
        nguoiDungDoc.data.push({
            MaNguoiDung: nextId(nguoiDungDoc.data, 'MaNguoiDung'),
            TenNguoiDung: fullName,
            MaVaiTro: '2', // 2 là khách hàng (mặc định)
            Email: email,
            MatKhau: password,
            SoDienThoai: phone,
            DiaChi: '',
            AnhDaiDien: null,
            TrangThai: '1',
            NgayTao: new Date().toISOString()
        });
        await saveModelDataDoc(nguoiDungDoc);

        sendSuccess(res, { message: 'Đăng ký thành công' }, 201);
    } catch (error) {
        sendServerError(res, 'Lỗi đăng ký', error);
    }
};

// Đăng nhập
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const nguoiDungDoc = await NguoiDung.findOne({ type: 'table', name: USER_TABLE });
        if (!nguoiDungDoc || !nguoiDungDoc.data) {
            return sendError(res, 404, 'Tài khoản không tồn tại!');
        }

        const user = nguoiDungDoc.data.find(u =>
            (u.Email === email || u.SoDienThoai === email)
        );

        if (!user) {
            return sendError(res, 404, 'Tài khoản không tồn tại!');
        }

        if (user.MatKhau !== password) {
            return sendError(res, 401, 'Mật khẩu không chính xác!');
        }

        const { status, ...userInfo } = mapUser(user);
        sendSuccess(res, {
            message: 'Đăng nhập thành công',
            user: userInfo
        });
    } catch (error) {
        sendServerError(res, 'Lỗi đăng nhập', error);
    }
};

const getUsers = async (req, res) => {
    try {
        const nguoiDungDoc = await NguoiDung.findOne({ type: 'table', name: USER_TABLE });
        const users = nguoiDungDoc && nguoiDungDoc.data ? nguoiDungDoc.data.map(mapUser) : [];
        sendSuccess(res, { data: users });
    } catch (error) {
        sendServerError(res, 'Lỗi lấy danh sách người dùng', error);
    }
};

const updateUserRole = async (req, res) => {
    try {
        const userId = req.params.id;
        const { roleId } = req.body; // "1" for Admin, "2" for User (Khách hàng)

        const nguoiDungDoc = await NguoiDung.findOne({ type: 'table', name: USER_TABLE });
        if (!nguoiDungDoc || !nguoiDungDoc.data) {
            return sendError(res, 404, 'Không tìm thấy người dùng');
        }

        const user = nguoiDungDoc.data.find(u => u.MaNguoiDung === userId);
        if (!user) {
            return sendError(res, 404, 'Không tìm thấy người dùng');
        }

        user.MaVaiTro = roleId.toString();
        await saveModelDataDoc(nguoiDungDoc);

        sendSuccess(res, { message: 'Cập nhật vai trò thành công' });
    } catch (error) {
        sendServerError(res, 'Lỗi cập nhật vai trò người dùng', error);
    }
};

module.exports = { register, login, getUsers, updateUserRole };
