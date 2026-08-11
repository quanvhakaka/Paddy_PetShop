const NguoiDung = require('../models/NguoiDung');

// Đăng ký tài khoản
const register = async (req, res) => {
    try {
        const { fullName, email, phone, password } = req.body;

        if (!fullName || !email || !phone || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin đăng ký!' });
        }

        let nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        if (!nguoiDungDoc) {
            // Khởi tạo nếu chưa có
            nguoiDungDoc = new NguoiDung({ type: "table", name: "nguoidung", database: "shopthucung", data: [] });
        }

        // Kiểm tra email tồn tại
        const exists = nguoiDungDoc.data.find(u => u.Email === email);
        if (exists) {
            return res.status(400).json({ success: false, message: 'Email này đã được sử dụng!' });
        }

        // Tạo user mới
        const newId = (nguoiDungDoc.data.length + 1).toString();
        const newUser = {
            MaNguoiDung: newId,
            TenNguoiDung: fullName,
            MaVaiTro: "2", // 2 là khách hàng (mặc định)
            Email: email,
            MatKhau: password,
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
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu!' });
        }

        const nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        if (!nguoiDungDoc || !nguoiDungDoc.data) {
            return res.status(404).json({ success: false, message: 'Tài khoản không tồn tại!' });
        }

        const user = nguoiDungDoc.data.find(u => 
            (u.Email === email || u.SoDienThoai === email)
        );

        if (!user) {
            return res.status(404).json({ success: false, message: 'Tài khoản không tồn tại!' });
        }

        if (user.MatKhau !== password) {
            return res.status(401).json({ success: false, message: 'Mật khẩu không chính xác!' });
        }

        res.status(200).json({ 
            success: true, 
            message: 'Đăng nhập thành công',
            user: {
                id: user.MaNguoiDung,
                fullName: user.TenNguoiDung,
                email: user.Email,
                phone: user.SoDienThoai,
                roleId: user.MaVaiTro // Dùng để phân biệt admin/user
            }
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
        const { roleId } = req.body; // "1" for Admin, "2" for User (Khách hàng)

        if (roleId === undefined || roleId === null || roleId === '') {
            return res.status(400).json({ success: false, message: 'Thiếu vai trò cần cập nhật' });
        }

        let nguoiDungDoc = await NguoiDung.findOne({ type: "table", name: "nguoidung" });
        if (!nguoiDungDoc || !nguoiDungDoc.data) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        const userIndex = nguoiDungDoc.data.findIndex(u => u.MaNguoiDung === userId);
        if (userIndex === -1) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        nguoiDungDoc.data[userIndex].MaVaiTro = roleId.toString();
        nguoiDungDoc.markModified('data');
        await nguoiDungDoc.save();

        res.status(200).json({ success: true, message: 'Cập nhật vai trò thành công' });
    } catch (error) {
        console.error("Lỗi cập nhật vai trò người dùng:", error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

module.exports = { register, login, getUsers, updateUserRole };
