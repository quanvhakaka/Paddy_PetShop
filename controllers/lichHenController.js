const {
    getCollectionDataDoc,
    saveCollectionDataDoc,
    nextId
} = require('../utils/tableDoc');
const { sendSuccess, sendError, sendServerError } = require('../utils/response');
const { toSqlDateTime, toDisplayDate, toDisplayDateTime, addHoursToTime } = require('../utils/datetime');
const {
    toAppointmentStatusVn,
    toAppointmentStatusCode,
    toPetTypeVn,
    toPetTypeCode
} = require('../utils/mappings');

const CONNECTION_ERROR = 'Lỗi kết nối máy chủ!';

// Mã dịch vụ trong bảng dichvu tương ứng với tên dịch vụ ở frontend
const SERVICE_CODE_MAP = {
    bath: '1',
    grooming: '3',
    nail: '3',
    spa: '4',
    ears: '1',
    teeth: '1'
};

const toServiceCode = (serviceVal, petType) => {
    if (serviceVal === 'bath') {
        return toPetTypeVn(petType) === 'Mèo' ? '2' : '1'; // tắm mèo
    }
    return SERVICE_CODE_MAP[serviceVal] || '1';
};

const toServiceName = (tenDichVu) => {
    if (!tenDichVu) return 'bath';
    if (tenDichVu.includes('Tắm')) return 'bath';
    if (tenDichVu.includes('Cắt tỉa')) return 'grooming';
    if (tenDichVu.includes('Khám')) return 'spa';
    return 'bath';
};

// Tải các bảng liên quan tới lịch hẹn
const loadAppointmentTables = async () => {
    const [lichhenDoc, nguoiDungDoc, thuCungDoc, chitietDoc, dichvuDoc] = await Promise.all([
        getCollectionDataDoc('lichhen'),
        getCollectionDataDoc('nguoidung'),
        getCollectionDataDoc('thucung'),
        getCollectionDataDoc('chitietlichhen'),
        getCollectionDataDoc('dichvu')
    ]);

    return {
        allAppointments: lichhenDoc.data,
        allUsers: nguoiDungDoc.data,
        allPets: thuCungDoc.data,
        allDetails: chitietDoc.data,
        allServices: dichvuDoc.data
    };
};

const findAppointmentIndex = (allAppointments, id) =>
    allAppointments.findIndex(a =>
        a.id === id ||
        a.MaLichHen === id ||
        `APPT-${a.MaLichHen}` === id
    );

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

        if (!customerName || !customerPhone || !address || !petName || !petType || !date || !branch || !time || !services || services.length === 0) {
            return sendError(res, 400, 'Vui lòng nhập đầy đủ thông tin bắt buộc!');
        }

        const { allAppointments, allUsers, allPets, allDetails, allServices } = await loadAppointmentTables();

        // 1. Resolve MaNguoiDung
        let currentUserId = 'guest';
        if (userId && userId !== 'guest') {
            currentUserId = userId.toString();
        } else {
            // Find guest in nguoidung by phone or email
            const existingUser = allUsers.find(u => u.SoDienThoai === customerPhone || (customerEmail && u.Email === customerEmail));
            if (existingUser) {
                currentUserId = existingUser.MaNguoiDung;
            } else {
                // Create new guest user in nguoidung
                currentUserId = nextId(allUsers, 'MaNguoiDung');
                allUsers.push({
                    MaNguoiDung: currentUserId,
                    TenNguoiDung: customerName,
                    MaVaiTro: '2', // customer
                    Email: customerEmail || '',
                    MatKhau: '', // guest no password
                    SoDienThoai: customerPhone,
                    DiaChi: address,
                    AnhDaiDien: null,
                    TrangThai: '1',
                    NgayTao: toSqlDateTime()
                });
                await saveCollectionDataDoc('nguoidung', allUsers);
            }
        }

        // 2. Resolve MaThuCung
        // Find if this user already has a pet with this name
        const existingPet = allPets.find(p => p.MaNguoiDung === currentUserId && p.GiongLoai === petName);
        let currentPetId;
        if (existingPet) {
            currentPetId = existingPet.MaThuCung;
        } else {
            // Create new pet in thucung
            currentPetId = nextId(allPets, 'MaThuCung');
            allPets.push({
                MaThuCung: currentPetId,
                MaNguoiDung: currentUserId,
                LoaiThuCung: toPetTypeVn(petType),
                GiongLoai: petName,
                GioiTinh: null,
                NgaySinh: null,
                CanNang: null
            });
            await saveCollectionDataDoc('thucung', allPets);
        }

        // 3. Create Appointment
        // Lịch hẹn cũ có thể chỉ có id dạng "APPT-<số>" thay vì MaLichHen
        const nextApptId = nextId(
            allAppointments,
            a => a.MaLichHen || (a.id && a.id.replace('APPT-', ''))
        );
        const randId = Math.floor(1000 + Math.random() * 9000);

        const newAppt = {
            id: `APPT-${randId}`,
            customerName,
            customerPhone,
            customerEmail: customerEmail || '',
            address,
            petName,
            petType,
            petAge: parseInt(petAge) || 0,
            services,
            branch,
            dateTime: `${toDisplayDate(date)} ${time}`,
            price: Number(price) || 0,
            notes: notes || '',
            status: 'pending',
            createdAt: new Date().toISOString(),

            // SQL-like fields for database compatibility
            MaLichHen: nextApptId,
            MaNguoiDung: currentUserId,
            MaThuCung: currentPetId,
            ThoiGianBatDau: `${date} ${time}:00`,
            // ThoiGianKetThuc is 1 hour after ThoiGianBatDau
            ThoiGianKetThuc: `${date} ${addHoursToTime(time)}:00`,
            TrangThai: toAppointmentStatusVn('pending')
        };

        allAppointments.unshift(newAppt); // newest first
        await saveCollectionDataDoc('lichhen', allAppointments);

        // 4. Create Service Details
        let detailId = Number(nextId(allDetails, 'MaChiTiet'));
        const details = services.map(serviceVal => {
            const maDichVu = toServiceCode(serviceVal, petType);
            const matchedService = allServices.find(s => s.MaDichVu === maDichVu);

            return {
                MaChiTiet: (detailId++).toString(),
                MaLichHen: nextApptId,
                MaDichVu: maDichVu,
                Gia: matchedService ? matchedService.Gia : null
            };
        });
        allDetails.push(...details);
        await saveCollectionDataDoc('chitietlichhen', allDetails);

        sendSuccess(res, { message: 'Đặt lịch hẹn thành công!', data: newAppt }, 201);
    } catch (error) {
        sendServerError(res, 'Lỗi đặt lịch hẹn', error, CONNECTION_ERROR);
    }
};

// Get all appointments
exports.getAppointments = async (req, res) => {
    try {
        const { allAppointments, allUsers, allPets, allDetails, allServices } = await loadAppointmentTables();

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
                const service = allServices.find(srv => srv.MaDichVu === d.MaDichVu);
                return toServiceName(service && service.TenDichVu);
            });

            // Estimate price based on services
            const calculatedPrice = apptDetails.reduce((sum, d) => {
                const service = allServices.find(srv => srv.MaDichVu === d.MaDichVu);
                return sum + (service ? parseFloat(service.Gia) : 0);
            }, 0) || 150000; // default estimate

            return {
                id: appt.MaLichHen ? `APPT-${appt.MaLichHen}` : `APPT-${Math.floor(1000 + Math.random() * 9000)}`,
                customerName: user ? user.TenNguoiDung : `Khách hàng #${appt.MaNguoiDung}`,
                customerPhone: user ? user.SoDienThoai : '',
                customerEmail: user ? user.Email : '',
                address: user ? user.DiaChi : '',
                petName: pet ? pet.GiongLoai : `Thú cưng #${appt.MaThuCung}`,
                petType: pet ? toPetTypeCode(pet.LoaiThuCung) : 'dog',
                petAge: 0,
                services: serviceIds,
                branch: 'branch1',
                dateTime: toDisplayDateTime(appt.ThoiGianBatDau),
                price: calculatedPrice,
                notes: '',
                status: toAppointmentStatusCode(appt.TrangThai),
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

        sendSuccess(res, { data: mappedAppointments });
    } catch (error) {
        sendServerError(res, 'Lỗi lấy danh sách lịch hẹn', error, CONNECTION_ERROR);
    }
};

// Update appointment status
exports.updateAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return sendError(res, 400, 'Trạng thái không hợp lệ!');
        }

        const lichhenDoc = await getCollectionDataDoc('lichhen');
        const allAppointments = lichhenDoc.data;

        // Find by id (APPT-XXXX) or MaLichHen
        const index = findAppointmentIndex(allAppointments, id);
        if (index === -1) {
            return sendError(res, 404, 'Không tìm thấy lịch hẹn!');
        }

        allAppointments[index].status = status;
        allAppointments[index].TrangThai = toAppointmentStatusVn(status);
        allAppointments[index].updatedAt = new Date().toISOString();

        await saveCollectionDataDoc('lichhen', allAppointments);

        sendSuccess(res, {
            message: 'Cập nhật trạng thái lịch hẹn thành công!',
            data: allAppointments[index]
        });
    } catch (error) {
        sendServerError(res, 'Lỗi cập nhật trạng thái lịch hẹn', error, CONNECTION_ERROR);
    }
};

// Delete appointment
exports.deleteAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const lichhenDoc = await getCollectionDataDoc('lichhen');
        const allAppointments = lichhenDoc.data;

        const index = findAppointmentIndex(allAppointments, id);
        if (index === -1) {
            return sendError(res, 404, 'Không tìm thấy lịch hẹn!');
        }

        const maLichHen = allAppointments[index].MaLichHen;

        allAppointments.splice(index, 1);
        await saveCollectionDataDoc('lichhen', allAppointments);

        // Also delete details from chitietlichhen
        if (maLichHen) {
            const chitietDoc = await getCollectionDataDoc('chitietlichhen');
            const remainingDetails = chitietDoc.data.filter(d => d.MaLichHen !== maLichHen);
            await saveCollectionDataDoc('chitietlichhen', remainingDetails);
        }

        sendSuccess(res, { message: 'Xóa lịch hẹn thành công!' });
    } catch (error) {
        sendServerError(res, 'Lỗi xóa lịch hẹn', error, CONNECTION_ERROR);
    }
};
