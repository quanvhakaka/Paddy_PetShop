const mongoose = require('mongoose');
const LichHen = require('../models/LichHen');

// Helper to get collection document directly using connection db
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

// Create a new appointment booking
exports.createAppointment = async (req, res) => {
    try {
        const {
            userId,
            customerName,
            customerPhone,
            customerEmail,
            address,
            petName,
            petType,
            petAge,
            services,
            date,
            branch,
            time,
            notes,
            price
        } = req.body;

        if (!customerName || !customerPhone || !address || !petName || !petType || typeof date !== 'string' || !date || !branch || typeof time !== 'string' || !time || !Array.isArray(services) || services.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Vui lòng nhập đầy đủ thông tin bắt buộc!"
            });
        }

        // Format Date to dd/mm/yyyy
        let formattedDate = date;
        const dateParts = date.split('-');
        if (dateParts.length === 3) {
            formattedDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
        }

        // Load tables
        const lichhenDoc = await getCollectionDataDoc("lichhen", "lichhen");
        const nguoiDungDoc = await getCollectionDataDoc("nguoidung", "nguoidung");
        const thuCungDoc = await getCollectionDataDoc("thucung", "thucung");
        const chitietDoc = await getCollectionDataDoc("chitietlichhen", "chitietlichhen");
        const dichvuDoc = await getCollectionDataDoc("dichvu", "dichvu");

        const allAppointments = lichhenDoc.data || [];
        const allUsers = nguoiDungDoc.data || [];
        const allPets = thuCungDoc.data || [];
        const allDetails = chitietDoc.data || [];
        const allServices = dichvuDoc.data || [];

        // 1. Resolve MaNguoiDung
        let currentUserId = "guest";
        if (userId && userId !== "guest") {
            currentUserId = userId.toString();
        } else {
            // Find guest in nguoidung by phone or email
            const existingUser = allUsers.find(u => u.SoDienThoai === customerPhone || (customerEmail && u.Email === customerEmail));
            if (existingUser) {
                currentUserId = existingUser.MaNguoiDung;
            } else {
                // Create new guest user in nguoidung
                const maxUserId = allUsers.reduce((max, u) => Math.max(max, Number(u.MaNguoiDung) || 0), 0);
                currentUserId = (maxUserId + 1).toString();
                const newUser = {
                    MaNguoiDung: currentUserId,
                    TenNguoiDung: customerName,
                    MaVaiTro: "2", // customer
                    Email: customerEmail || "",
                    MatKhau: "", // guest no password
                    SoDienThoai: customerPhone,
                    DiaChi: address,
                    AnhDaiDien: null,
                    TrangThai: "1",
                    NgayTao: new Date().toISOString().replace('T', ' ').substring(0, 19)
                };
                allUsers.push(newUser);
                await saveCollectionDataDoc("nguoidung", "nguoidung", allUsers);
            }
        }

        // 2. Resolve MaThuCung
        // Find if this user already has a pet with this name
        let currentPetId = "";
        const existingPet = allPets.find(p => p.MaNguoiDung === currentUserId && p.GiongLoai === petName);
        if (existingPet) {
            currentPetId = existingPet.MaThuCung;
        } else {
            // Create new pet in thucung
            const maxPetId = allPets.reduce((max, p) => Math.max(max, Number(p.MaThuCung) || 0), 0);
            currentPetId = (maxPetId + 1).toString();
            
            // Map petType standard to Vietnamese
            let vnPetType = "Khác";
            if (petType === "dog") vnPetType = "Chó";
            else if (petType === "cat") vnPetType = "Mèo";
            else if (petType === "rabbit") vnPetType = "Thỏ";
            else if (petType && petType.toLowerCase() === "chó") vnPetType = "Chó";
            else if (petType && petType.toLowerCase() === "mèo") vnPetType = "Mèo";
            else if (petType && petType.toLowerCase() === "thỏ") vnPetType = "Thỏ";

            const newPet = {
                MaThuCung: currentPetId,
                MaNguoiDung: currentUserId,
                LoaiThuCung: vnPetType,
                GiongLoai: petName,
                GioiTinh: null,
                NgaySinh: null,
                CanNang: null
            };
            allPets.push(newPet);
            await saveCollectionDataDoc("thucung", "thucung", allPets);
        }

        // 3. Create Appointment
        const maxApptId = allAppointments.reduce((max, a) => {
            const num = Number(a.MaLichHen || (a.id && a.id.replace('APPT-', ''))) || 0;
            return Math.max(max, num);
        }, 0);
        const nextApptId = (maxApptId + 1).toString();
        const randId = Math.floor(1000 + Math.random() * 9000);
        
        // Calculate ThoiGianBatDau and ThoiGianKetThuc
        const startStr = `${date} ${time}:00`;
        // ThoiGianKetThuc is 1 hour after ThoiGianBatDau
        let endHour = parseInt(time.split(':')[0]) + 1;
        const formattedEndHour = endHour < 10 ? `0${endHour}` : `${endHour}`;
        const endStr = `${date} ${formattedEndHour}:${time.split(':')[1] || '00'}:00`;

        const newAppt = {
            id: `APPT-${randId}`,
            customerName,
            customerPhone,
            customerEmail: customerEmail || "",
            address,
            petName,
            petType,
            petAge: parseInt(petAge) || 0,
            services,
            branch,
            dateTime: `${formattedDate} ${time}`,
            price: Number(price) || 0,
            notes: notes || "",
            status: 'pending',
            createdAt: new Date().toISOString(),

            // SQL-like fields for database compatibility
            MaLichHen: nextApptId,
            MaNguoiDung: currentUserId,
            MaThuCung: currentPetId,
            ThoiGianBatDau: startStr,
            ThoiGianKetThuc: endStr,
            TrangThai: "Chờ xác nhận"
        };

        allAppointments.unshift(newAppt); // newest first
        await saveCollectionDataDoc("lichhen", "lichhen", allAppointments);

        // 4. Create Service Details
        let detailId = allDetails.reduce((max, d) => Math.max(max, Number(d.MaChiTiet) || 0), 0) + 1;
        const details = services.map(serviceVal => {
            // Map service string to MaDichVu
            let maDichVu = "1"; // default: Tắm chó
            if (serviceVal === "bath") {
                if (petType === "cat" || (petType && petType.toLowerCase() === "mèo")) {
                    maDichVu = "2";
                } else {
                    maDichVu = "1";
                }
            } else if (serviceVal === "grooming") {
                maDichVu = "3"; // Cắt tỉa lông
            } else if (serviceVal === "nail") {
                maDichVu = "3"; // Map to Cắt tỉa lông or default
            } else if (serviceVal === "spa") {
                maDichVu = "4"; // Khám sức khỏe / Spa
            } else if (serviceVal === "ears") {
                maDichVu = "1";
            } else if (serviceVal === "teeth") {
                maDichVu = "1";
            }
            
            const matchedService = allServices.find(s => s.MaDichVu === maDichVu);
            const servicePrice = matchedService ? matchedService.Gia : null;

            return {
                MaChiTiet: (detailId++).toString(),
                MaLichHen: nextApptId,
                MaDichVu: maDichVu,
                Gia: servicePrice
            };
        });
        allDetails.push(...details);
        await saveCollectionDataDoc("chitietlichhen", "chitietlichhen", allDetails);

        res.status(201).json({
            success: true,
            message: "Đặt lịch hẹn thành công!",
            data: newAppt
        });
    } catch (error) {
        console.error("Lỗi đặt lịch hẹn:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi kết nối máy chủ!"
        });
    }
};

// Get all appointments
exports.getAppointments = async (req, res) => {
    try {
        const lichhenDoc = await getCollectionDataDoc("lichhen", "lichhen");
        const nguoiDungDoc = await getCollectionDataDoc("nguoidung", "nguoidung");
        const thuCungDoc = await getCollectionDataDoc("thucung", "thucung");
        const chitietDoc = await getCollectionDataDoc("chitietlichhen", "chitietlichhen");
        const dichvuDoc = await getCollectionDataDoc("dichvu", "dichvu");

        const allAppointments = lichhenDoc.data || [];
        const allUsers = nguoiDungDoc.data || [];
        const allPets = thuCungDoc.data || [];
        const allDetails = chitietDoc.data || [];
        const allServices = dichvuDoc.data || [];

        // Map and join for compatibility
        const mappedAppointments = allAppointments.map(appt => {
            // Check if flat fields already exist
            if (appt.id && appt.customerName) {
                return appt; // Already mapped/new format
            }

            // Relational format: MaLichHen, MaNguoiDung, MaThuCung, ThoiGianBatDau, ThoiGianKetThuc, TrangThai
            const user = allUsers.find(u => u.MaNguoiDung === appt.MaNguoiDung);
            const pet = allPets.find(p => p.MaThuCung === appt.MaThuCung);
            
            // Resolve services for this appointment
            const apptDetails = allDetails.filter(d => d.MaLichHen === appt.MaLichHen);
            const serviceIds = apptDetails.map(d => {
                const s = allServices.find(srv => srv.MaDichVu === d.MaDichVu);
                if (s) {
                    if (s.TenDichVu.includes("Tắm")) return "bath";
                    if (s.TenDichVu.includes("Cắt tỉa")) return "grooming";
                    if (s.TenDichVu.includes("Khám")) return "spa";
                }
                return "bath";
            });

            // Map status
            let flatStatus = "pending";
            if (appt.TrangThai === "Chờ xác nhận") flatStatus = "pending";
            else if (appt.TrangThai === "Đã xác nhận") flatStatus = "confirmed";
            else if (appt.TrangThai === "Hoàn thành") flatStatus = "completed";
            else if (appt.TrangThai === "Đã hủy") flatStatus = "cancelled";

            // DateTime formatting (from ThoiGianBatDau: "YYYY-MM-DD HH:mm:ss" to "DD/MM/YYYY HH:mm")
            let flatDateTime = appt.ThoiGianBatDau || "";
            if (typeof flatDateTime === "string" && flatDateTime.includes(" ")) {
                const [dPart, tPart] = flatDateTime.split(" ");
                const dSubparts = dPart.split("-");
                if (dSubparts.length === 3) {
                    flatDateTime = `${dSubparts[2]}/${dSubparts[1]}/${dSubparts[0]} ${tPart.substring(0, 5)}`;
                }
            }

            // Estimate price based on services
            let calculatedPrice = apptDetails.reduce((sum, d) => {
                const s = allServices.find(srv => srv.MaDichVu === d.MaDichVu);
                return sum + (s ? parseFloat(s.Gia) : 0);
            }, 0);
            if (calculatedPrice === 0) {
                calculatedPrice = 150000; // default estimate
            }

            return {
                id: appt.MaLichHen ? `APPT-${appt.MaLichHen}` : `APPT-${Math.floor(1000 + Math.random() * 9000)}`,
                customerName: user ? user.TenNguoiDung : `Khách hàng #${appt.MaNguoiDung}`,
                customerPhone: user ? user.SoDienThoai : "",
                customerEmail: user ? user.Email : "",
                address: user ? user.DiaChi : "",
                petName: pet ? pet.GiongLoai : `Thú cưng #${appt.MaThuCung}`,
                petType: pet ? (pet.LoaiThuCung === "Mèo" ? "cat" : pet.LoaiThuCung === "Thỏ" ? "rabbit" : "dog") : "dog",
                petAge: 0,
                services: serviceIds,
                branch: "branch1",
                dateTime: flatDateTime,
                price: calculatedPrice,
                notes: "",
                status: flatStatus,
                createdAt: new Date().toISOString(),
                
                // Keep relational fields
                MaLichHen: appt.MaLichHen,
                MaNguoiDung: appt.MaNguoiDung,
                MaThuCung: appt.MaThuCung,
                ThoiGianBatDau: appt.ThoiGianBatDau,
                ThoiGianKetThuc: appt.ThoiGianKetThuc,
                TrangThai: appt.TrangThai
            };
        });

        res.json({
            success: true,
            data: mappedAppointments
        });
    } catch (error) {
        console.error("Lỗi lấy danh sách lịch hẹn:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi kết nối máy chủ!"
        });
    }
};

// Update appointment status
exports.updateAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Trạng thái không hợp lệ!"
            });
        }

        const lichhenDoc = await getCollectionDataDoc("lichhen", "lichhen");
        const allAppointments = lichhenDoc.data || [];
        
        // Find by id (APPT-XXXX) or MaLichHen
        const index = allAppointments.findIndex(a => 
            a.id === id || 
            a.MaLichHen === id || 
            `APPT-${a.MaLichHen}` === id
        );

        if (index === -1) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy lịch hẹn!"
            });
        }

        // Map status to TrangThai
        let vnStatus = "Chờ xác nhận";
        if (status === "pending") vnStatus = "Chờ xác nhận";
        else if (status === "confirmed") vnStatus = "Đã xác nhận";
        else if (status === "completed") vnStatus = "Hoàn thành";
        else if (status === "cancelled") vnStatus = "Đã hủy";

        allAppointments[index].status = status;
        allAppointments[index].TrangThai = vnStatus;
        allAppointments[index].updatedAt = new Date().toISOString();
        
        await saveCollectionDataDoc("lichhen", "lichhen", allAppointments);

        res.json({
            success: true,
            message: "Cập nhật trạng thái lịch hẹn thành công!",
            data: allAppointments[index]
        });
    } catch (error) {
        console.error("Lỗi cập nhật trạng thái lịch hẹn:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi kết nối máy chủ!"
        });
    }
};

// Delete appointment
exports.deleteAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const lichhenDoc = await getCollectionDataDoc("lichhen", "lichhen");
        const allAppointments = lichhenDoc.data || [];
        
        const index = allAppointments.findIndex(a => 
            a.id === id || 
            a.MaLichHen === id || 
            `APPT-${a.MaLichHen}` === id
        );

        if (index === -1) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy lịch hẹn!"
            });
        }

        const deletedAppt = allAppointments[index];
        const maLichHen = deletedAppt.MaLichHen;

        allAppointments.splice(index, 1);
        await saveCollectionDataDoc("lichhen", "lichhen", allAppointments);

        // Also delete details from chitietlichhen
        if (maLichHen) {
            const chitietDoc = await getCollectionDataDoc("chitietlichhen", "chitietlichhen");
            const allDetails = chitietDoc.data || [];
            const updatedDetails = allDetails.filter(d => d.MaLichHen !== maLichHen);
            await saveCollectionDataDoc("chitietlichhen", "chitietlichhen", updatedDetails);
        }

        res.json({
            success: true,
            message: "Xóa lịch hẹn thành công!"
        });
    } catch (error) {
        console.error("Lỗi xóa lịch hẹn:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi kết nối máy chủ!"
        });
    }
};
