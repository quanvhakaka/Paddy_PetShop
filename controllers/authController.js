const NguoiDung = require('../models/NguoiDung');
const {
    createToken,
    hashPassword,
    verifyPassword,
    isHashedPassword
} = require('../utils/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^0\d{9,10}$/;
const MIN_PASSWORD_LENGTH = 8;

const asString = (value) => (typeof value === 'string' ? value.trim() : '');

const buildSession = (user) => ({
    id: user.MaNguoiDung,
    fullName: user.TenNguoiDung,
    email: user.Email,
    phone: user.SoDienThoai,
    roleId: user.MaVaiTro
});

// Đăng ký tài khoản
const register = async (req, res) => {
    try {
        const fullName = asString(req.body.fullName);
        const email = asString(req.body.email).toLowerCase();
        const phone = asString(req.body.phone);
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!fullName || fullName.length > 100) {
            return res.status(400).json({ success: false, message: 'Họ tên không hợp lệ!' });
        }
        if (!EMAIL_REGEX.test(email) || email.length > 254) {
            return res.status(400).json({ success: false, message: 'Email không hợp lệ!' });
        }
        if (!PHONE_REGEX.test(phone)) {
            return res.status(400).json({ success: false, message: 'Số điện thoại không hợp lệ!' });
        }
        if (password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự!`
            });
        }

        let nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        if (!nguoiDungDoc) {
            // Khởi tạo nếu chưa có
            nguoiDungDoc = new NguoiDung({ type: "table", name: "nguoidung", database: "shopthucung", data: [] });
        }

        // Kiểm tra email tồn tại
        const exists = nguoiDungDoc.data.find(u => (u.Email || '').toLowerCase() === email);
        if (exists) {
            return res.status(400).json({ success: false, message: 'Email này đã được sử dụng!' });
        }

        // Tạo user mới
        const newId = (nguoiDungDoc.data.length + 1).toString();
        const newUser = {
            MaNguoiDung: newId,
            TenNguoiDung: fullName,
            MaVaiTro: "2", // 2 là khách hàng (mặc định), chỉ admin mới được nâng quyền
            Email: email,
            MatKhau: await hashPassword(password),
            SoDienThoai: phone,
            DiaChi: "",
            AnhDaiDien: null,
            TrangThai: "1",
            NgayTao: new Date().toISOString()
        };

        nguoiDungDoc.data.push(newUser);
        // MongoDB cần markModified để biết mảng thay đổi nếu dùng Mixed/Array chung
        nguoiDungDoc.markModified('data');
        await nguoiDungDoc.save();

        res.status(201).json({ success: true, message: 'Đăng ký thành công' });
    } catch (error) {
        console.error("Lỗi đăng ký:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// Đăng nhập
const login = async (req, res) => {
    try {
        const identifier = asString(req.body.email).toLowerCase();
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!identifier || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu!' });
        }

        const nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        if (!nguoiDungDoc || !nguoiDungDoc.data) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác!' });
        }

        const userIndex = nguoiDungDoc.data.findIndex(u =>
            (u.Email || '').toLowerCase() === identifier || u.SoDienThoai === identifier
        );
        const user = userIndex === -1 ? null : nguoiDungDoc.data[userIndex];

        if (!user) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác!' });
        }

        let passwordOk;
        if (isHashedPassword(user.MatKhau)) {
            passwordOk = await verifyPassword(password, user.MatKhau);
        } else {
            // Tài khoản cũ lưu mật khẩu dạng plaintext: xác thực rồi nâng cấp sang hash
            passwordOk = user.MatKhau === password;
            if (passwordOk) {
                nguoiDungDoc.data[userIndex].MatKhau = await hashPassword(password);
                nguoiDungDoc.markModified('data');
                await nguoiDungDoc.save();
            }
        }

        if (!passwordOk) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác!' });
        }

        if (user.TrangThai === "0") {
            return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa!' });
        }

        const session = buildSession(user);

        res.status(200).json({
            success: true,
            message: 'Đăng nhập thành công',
            token: createToken({ id: session.id, roleId: session.roleId }),
            user: session
        });
    } catch (error) {
        console.error("Lỗi đăng nhập:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const getUsers = async (req, res) => {
    try {
        const nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        let users = [];
        if (nguoiDungDoc && nguoiDungDoc.data) {
            users = nguoiDungDoc.data.map(u => ({
                id: u.MaNguoiDung,
                fullName: u.TenNguoiDung,
                email: u.Email,
                phone: u.SoDienThoai,
                roleId: u.MaVaiTro,
                status: u.TrangThai
            }));
        }
        res.status(200).json({ success: true, data: users });
    } catch (error) {
        console.error("Lỗi lấy danh sách người dùng:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const userId = req.params.id;
        const roleId = asString(req.body.roleId) || String(req.body.roleId ?? '');

        if (roleId !== "1" && roleId !== "2") {
            return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ' });
        }

        let nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        if (!nguoiDungDoc || !nguoiDungDoc.data) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        const userIndex = nguoiDungDoc.data.findIndex(u => u.MaNguoiDung === userId);
        if (userIndex === -1) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        nguoiDungDoc.data[userIndex].MaVaiTro = roleId;
        nguoiDungDoc.markModified('data');
        await nguoiDungDoc.save();

        res.status(200).json({ success: true, message: 'Cập nhật vai trò thành công' });
    } catch (error) {
        console.error("Lỗi cập nhật vai trò người dùng:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

module.exports = { register, login, getUsers, updateUserRole };
