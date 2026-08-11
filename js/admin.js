"use strict";
// Paddy Pet Shop - CMS Admin Page Logic (admin.ts)
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// Access shared assets from global context
function getAdminGlobals() {
    return window;
}
// Helper: Seed initial orders if empty
function seedOrdersIfEmpty() {
    const existingOrders = localStorage.getItem('orders');
    if (!existingOrders) {
        const dummyOrders = [
            {
                id: "ORD-92815",
                customerName: "Nguyễn Văn An",
                customerEmail: "an.nguyen@gmail.com",
                customerPhone: "0901234567",
                shippingAddress: "456 Lê Lợi, Phường Bến Thành, Quận 1, TP. HCM",
                paymentMethod: "cod",
                orderDate: "22/05/2026 14:32",
                items: [
                    {
                        id: 101,
                        title: "Thức Ăn Hạt Cho Chó Con Pedigree Vị Gà, Trứng & Sữa",
                        price: 115000,
                        img: "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500&auto=format&fit=crop&q=80",
                        quantity: 1
                    },
                    {
                        id: 105,
                        title: "Sữa Bột Tiệt Trùng Cho Chó Mèo Bio Milk For Pet 100g",
                        price: 35000,
                        img: "img/Catsrang Adult.jpg",
                        quantity: 1
                    }
                ],
                totalPrice: 150000,
                status: "pending"
            },
            {
                id: "ORD-83726",
                customerName: "Trần Thị Bình",
                customerEmail: "binh.tran@yahoo.com",
                customerPhone: "0912345678",
                shippingAddress: "789 Nguyễn Huệ, Phường Mỹ Long, Long Xuyên, An Giang",
                paymentMethod: "banking",
                orderDate: "21/05/2026 09:15",
                items: [
                    {
                        id: 205,
                        title: "Nhà Vệ Sinh Cho Mèo Makar Chống Bắn Cát Kèm Xẻng Xúc",
                        price: 320000,
                        img: "img/Whiskas Cá Hồi.jpg",
                        quantity: 1
                    }
                ],
                totalPrice: 320000,
                status: "completed"
            },
            {
                id: "ORD-72814",
                customerName: "Lê Văn Cường",
                customerEmail: "cuong.le@outlook.com",
                customerPhone: "0987654321",
                shippingAddress: "12 Láng Hạ, Quận Ba Đình, Hà Nội",
                paymentMethod: "cod",
                orderDate: "23/05/2026 08:05",
                items: [
                    {
                        id: 202,
                        title: "Combo 12 Gói Pate Nekko Dành Cho Mèo Mọi Lứa Tuổi 70g",
                        price: 140000,
                        img: "img/Xương Gặm Chó Pedigree.jpg",
                        quantity: 1
                    }
                ],
                totalPrice: 140000,
                status: "shipping"
            }
        ];
        localStorage.setItem('orders', JSON.stringify(dummyOrders));
    }
}
// Temporary global variables for order items assembly inside Order Modal
let currentOrderModalItems = [];
// Gọi API và báo lỗi HTTP / lỗi nghiệp vụ (success = false)
function fetchAdminData(url) {
    return __awaiter(this, void 0, void 0, function* () {
        const response = yield fetch(url);
        if (!response.ok) {
            throw new Error(`Máy chủ trả về lỗi ${response.status} khi gọi ${url}`);
        }
        const result = yield response.json();
        if (!result.success) {
            throw new Error(result.message || `Không tải được dữ liệu từ ${url}`);
        }
        return result.data;
    });
}
// Load Admin Data from API
function loadAdminDataFromAPI() {
    return __awaiter(this, void 0, void 0, function* () {
        const globals = getAdminGlobals();
        const resources = [
            { label: 'sản phẩm', url: 'http://localhost:5000/api/sanpham', apply: data => { globals.PRODUCT_DB = data; } },
            { label: 'người dùng', url: 'http://localhost:5000/api/auth/users', apply: data => { globals.USER_DB = data; } },
            {
                label: 'đơn hàng',
                url: 'http://localhost:5000/api/donhang',
                apply: data => {
                    globals.ORDER_DB = data;
                    localStorage.setItem('orders', JSON.stringify(data));
                }
            },
            { label: 'thương hiệu', url: 'http://localhost:5000/api/sanpham/thuonghieu', apply: data => { globals.BRAND_DB = data; } },
            { label: 'danh mục', url: 'http://localhost:5000/api/sanpham/danhmuc', apply: data => { globals.CATEGORY_DB = data; } },
            { label: 'lịch hẹn', url: 'http://localhost:5000/api/lichhen', apply: data => { globals.APPOINTMENT_DB = data; } }
        ];
        // Một tài nguyên lỗi không được làm hỏng việc tải các tài nguyên còn lại
        const failed = [];
        for (const resource of resources) {
            try {
                resource.apply(yield fetchAdminData(resource.url));
            }
            catch (e) {
                console.error(`Lỗi tải dữ liệu ${resource.label}:`, e);
                failed.push(resource.label);
            }
        }
        if (failed.length > 0) {
            globals.toast.show(`Không tải được dữ liệu: ${failed.join(', ')}`, "error", 5000);
        }
    });
}
document.addEventListener('DOMContentLoaded', () => __awaiter(void 0, void 0, void 0, function* () {
    // 0. Seed orders
    seedOrdersIfEmpty();
    // 1. Display Current Date
    setCurrentDate();
    // 2. Tab Navigation
    setupTabSwitching();
    // Load API data first
    yield loadAdminDataFromAPI();
    // Populate dropdowns in product form
    populateProductFormDropdowns();
    // 3. Render all DB views
    renderAdminProducts();
    renderAdminOrders();
    renderCustomerDirectory();
    renderAdminBrands();
    renderAdminAppointments();
    calculateStats();
    // 4. Register Search & Filters
    setupFilters();
    setupOrderFilters();
    setupBrandFilters();
    setupAppointmentFilters();
    // 5. Register Modals controls
    setupFormModal();
    setupDeleteModal();
    setupOrderFormModal();
    setupOrderDetailModal();
    setupDeleteOrderModal();
    setupBrandFormModal();
    setupDeleteBrandModal();
    // 6. Admin Logout action
    const btnLogout = document.getElementById('btn-admin-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            getAdminGlobals().toast.show("Đã đăng xuất khỏi trang Admin!", "info");
            setTimeout(() => {
                window.location.href = 'trangchu.html';
            }, 1000);
        });
    }
}));
// Set current date formatted in Vietnamese
function setCurrentDate() {
    const dateEl = document.getElementById('cms-current-date');
    if (dateEl) {
        const today = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        let dateStr = today.toLocaleDateString('vi-VN', options);
        dateStr = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        dateEl.textContent = dateStr;
    }
}
// Tab Switching Behavior
function setupTabSwitching() {
    const tabs = [
        { btn: 'menu-dashboard', view: 'view-dashboard' },
        { btn: 'menu-products', view: 'view-products' },
        { btn: 'menu-brands', view: 'view-brands' },
        { btn: 'menu-orders', view: 'view-orders' },
        { btn: 'menu-appointments', view: 'view-appointments' },
        { btn: 'menu-customers', view: 'view-customers' }
    ];
    tabs.forEach(tab => {
        const btnEl = document.getElementById(tab.btn);
        if (btnEl) {
            btnEl.addEventListener('click', (e) => {
                var _a;
                e.preventDefault();
                // Remove active classes
                tabs.forEach(t => {
                    var _a, _b;
                    (_a = document.getElementById(t.btn)) === null || _a === void 0 ? void 0 : _a.classList.remove('active');
                    (_b = document.getElementById(t.view)) === null || _b === void 0 ? void 0 : _b.classList.remove('active');
                });
                // Add active to selected
                btnEl.classList.add('active');
                (_a = document.getElementById(tab.view)) === null || _a === void 0 ? void 0 : _a.classList.add('active');
                // Refresh tables/stats just in case
                if (tab.view === 'view-dashboard') {
                    calculateStats();
                }
                else if (tab.view === 'view-products') {
                    renderAdminProducts();
                }
                else if (tab.view === 'view-brands') {
                    renderAdminBrands();
                }
                else if (tab.view === 'view-orders') {
                    renderAdminOrders();
                }
                else if (tab.view === 'view-appointments') {
                    renderAdminAppointments();
                }
                else if (tab.view === 'view-customers') {
                    renderCustomerDirectory();
                }
            });
        }
    });
}
// Render dynamic rows in table
function renderAdminProducts(filteredList) {
    const tableBody = document.getElementById('admin-product-table-body');
    const noResults = document.getElementById('cms-no-results');
    if (!tableBody)
        return;
    tableBody.innerHTML = '';
    const list = filteredList || getAdminGlobals().PRODUCT_DB || [];
    if (list.length === 0) {
        if (noResults)
            noResults.style.display = 'block';
        return;
    }
    else {
        if (noResults)
            noResults.style.display = 'none';
    }
    list.forEach(p => {
        var _a, _b;
        const tr = document.createElement('tr');
        let starsHtml = '';
        const fullStars = Math.floor(p.rating);
        for (let i = 0; i < 5; i++) {
            if (i < fullStars) {
                starsHtml += '<i class="fa-solid fa-star" style="color: #fbbf24; font-size: 11px;"></i>';
            }
            else if (i === fullStars && p.rating % 1 !== 0) {
                starsHtml += '<i class="fa-solid fa-star-half-stroke" style="color: #fbbf24; font-size: 11px;"></i>';
            }
            else {
                starsHtml += '<i class="fa-regular fa-star" style="color: #cbd5e1; font-size: 11px;"></i>';
            }
        }
        const saleTagHtml = p.tagSale ? `<span class="badge-sale-tag">${p.tagSale}</span>` : '';
        const oldPriceHtml = p.oldPrice ? `<span class="col-old-price">${getAdminGlobals().formatCurrency(p.oldPrice)}</span>` : '';
        const categoryBadge = p.category === 'dog'
            ? `<span class="badge-category cat-dog"><i class="fa-solid fa-dog" style="margin-right: 5px;"></i> Chó cưng</span>`
            : `<span class="badge-category cat-cat"><i class="fa-solid fa-cat" style="margin-right: 5px;"></i> Mèo cưng</span>`;
        let typeText = p.type || 'Khác';
        const statusBadge = p.TrangThai === 1
            ? `<span class="badge-category cat-dog">Hiển thị</span>`
            : `<span class="badge-category cat-cat" style="background:#fee2e2; color:#dc2626;">Ẩn</span>`;
        const shortMoTa = p.MoTa ? (p.MoTa.length > 30 ? p.MoTa.substring(0, 30) + '...' : p.MoTa) : '';
        const shortThanhPhan = p.ThanhPhan ? (p.ThanhPhan.length > 30 ? p.ThanhPhan.substring(0, 30) + '...' : p.ThanhPhan) : '';
        const shortHuongDan = p.HuongDanSuDung ? (p.HuongDanSuDung.length > 30 ? p.HuongDanSuDung.substring(0, 30) + '...' : p.HuongDanSuDung) : '';
        const formatDate = (dateStr) => {
            if (!dateStr)
                return 'N/A';
            try {
                const d = new Date(dateStr);
                if (isNaN(d.getTime()))
                    return dateStr;
                return d.toLocaleString('vi-VN', { hour12: false });
            }
            catch (e) {
                return dateStr;
            }
        };
        tr.innerHTML = `
            <td class="col-id">${p.id}</td>
            <td>
                <div class="product-thumbnail-wrap">
                    <img src="${p.img}" alt="${p.brand}">
                </div>
            </td>
            <td class="col-title" title="${p.title}">${p.title}</td>
            <td style="font-weight: 600;">${p.brand}</td>
            <td>
                <span class="col-price">${getAdminGlobals().formatCurrency(p.price)}</span>
                ${oldPriceHtml}
                ${saleTagHtml}
            </td>
            <td style="font-weight: 600; text-align: center;">${(_b = (_a = p.SoLuongTon) !== null && _a !== void 0 ? _a : p.stock) !== null && _b !== void 0 ? _b : 0}</td>
            <td title="${p.MoTa || ''}">${shortMoTa}</td>
            <td>${p.XuatXu || 'N/A'}</td>
            <td>${categoryBadge}</td>
            <td title="${p.ThanhPhan || ''}">${shortThanhPhan}</td>
            <td title="${p.HuongDanSuDung || ''}">${shortHuongDan}</td>
            <td style="font-size: 12px; color: var(--text-muted);">${formatDate(p.CreatedAt)}</td>
            <td style="font-size: 12px; color: var(--text-muted);">${formatDate(p.UpdatedAt)}</td>
            <td style="color: var(--text-muted); font-weight: 500;">${typeText}</td>
            <td style="text-align: center;">${statusBadge}</td>
            <td class="col-actions" style="text-align: center;">
                <div class="actions-cell">
                    <button class="btn-action btn-action-edit" title="Chỉnh sửa sản phẩm" onclick="openEditProduct(${p.id})">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                    <button class="btn-action btn-action-delete" title="Xóa sản phẩm" onclick="openDeleteProduct(${p.id})">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}
// Render dynamic rows in Orders table
function renderAdminOrders(filteredList) {
    const tableBody = document.getElementById('admin-order-table-body');
    const noResults = document.getElementById('cms-order-no-results');
    if (!tableBody)
        return;
    tableBody.innerHTML = '';
    const list = filteredList || JSON.parse(localStorage.getItem('orders') || '[]');
    if (list.length === 0) {
        if (noResults)
            noResults.style.display = 'block';
        return;
    }
    else {
        if (noResults)
            noResults.style.display = 'none';
    }
    list.forEach(o => {
        const tr = document.createElement('tr');
        // Formulate items summary
        const itemsSummary = o.items.map(item => `${item.title} (x${item.quantity})`).join(', ');
        const payBadge = o.paymentMethod === 'cod'
            ? `<span class="badge-payment pay-cod">COD</span>`
            : `<span class="badge-payment pay-banking">Banking</span>`;
        // Direct interactive dropdown selection for Status with Flow constraints
        const isCompletedOrCancelled = o.status === 'completed' || o.status === 'cancelled';
        const selectDisabledAttr = isCompletedOrCancelled ? 'disabled style="height: 32px; padding: 2px 10px; width: 100%; cursor: not-allowed; opacity: 0.7;"' : 'style="height: 32px; padding: 2px 10px; width: 100%; cursor: pointer;"';
        const pendingDisabled = o.status !== 'pending' ? 'disabled' : '';
        const shippingDisabled = (o.status !== 'pending' && o.status !== 'shipping') ? 'disabled' : '';
        const completedDisabled = o.status !== 'shipping' ? 'disabled' : '';
        const cancelledDisabled = (o.status !== 'pending' && o.status !== 'shipping') ? 'disabled' : '';
        const statusSelectHtml = `
            <select class="form-select status-badge status-${o.status}" ${selectDisabledAttr} onchange="fastUpdateOrderStatus('${o.id}', this.value)">
                <option value="pending" ${o.status === 'pending' ? 'selected' : ''} ${pendingDisabled}>Chờ xử lý</option>
                <option value="shipping" ${o.status === 'shipping' ? 'selected' : ''} ${shippingDisabled}>Đang giao</option>
                <option value="completed" ${o.status === 'completed' ? 'selected' : ''} ${completedDisabled}>Đã giao</option>
                <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''} ${cancelledDisabled}>Đã hủy</option>
            </select>
        `;
        tr.innerHTML = `
            <td class="col-id" style="font-size: 12.5px;">${o.id}</td>
            <td>
                <div style="font-weight:700; color:#0f172a;">${o.customerName}</div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${o.customerEmail}</div>
            </td>
            <td style="font-weight: 600; font-size: 13px;">${o.customerPhone}</td>
            <td style="color:var(--text-muted); font-size:13px; font-weight:500;">${o.orderDate}</td>
            <td class="col-title" title="${itemsSummary}" style="max-width: 200px; font-size: 13px;">${itemsSummary}</td>
            <td class="col-price" style="font-size: 14.5px;">${getAdminGlobals().formatCurrency(o.totalPrice)}</td>
            <td>${payBadge}</td>
            <td style="width: 140px;">${statusSelectHtml}</td>
            <td style="text-align: center;">
                <div class="actions-cell">
                    <button class="btn-action btn-action-edit" style="color: var(--success); border-color: rgba(16,185,129,0.2);" title="Xem hóa đơn chi tiết" onclick="openOrderDetail('${o.id}')">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                    <button class="btn-action btn-action-edit" title="Chỉnh sửa đơn hàng" onclick="openEditOrder('${o.id}')">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}
// Fast Status update inside table row
window.fastUpdateOrderStatus = function (orderId, newStatus) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const res = yield fetch(`http://localhost:5000/api/donhang/${orderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            const data = yield res.json();
            if (data.success) {
                getAdminGlobals().toast.show(`Đã cập nhật trạng thái đơn ${orderId} thành công!`, "success");
                yield loadAdminDataFromAPI();
                renderAdminOrders();
                calculateStats();
            }
            else {
                getAdminGlobals().toast.show(data.message || "Lỗi cập nhật trạng thái", "error");
                renderAdminOrders();
            }
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi kết nối server", "error");
            renderAdminOrders();
        }
    });
};
// Render registered Customer Directory
function renderCustomerDirectory() {
    const tbody = document.getElementById('admin-customer-table-body');
    if (!tbody)
        return;
    tbody.innerHTML = '';
    let usersList = getAdminGlobals().USER_DB || [];
    // Default admin seed if completely empty
    if (usersList.length === 0) {
        usersList.push({
            id: 'admin_seed',
            fullName: "Nguyễn Văn An",
            email: "admin@paddy.vn",
            phone: "0901234567",
            roleId: "1"
        });
    }
    usersList.forEach(u => {
        const tr = document.createElement('tr');
        const roleSelect = `
            <select class="form-select" style="font-size: 12px; padding: 2px 5px; height: 30px; width: 100%; cursor: pointer; border: 1px solid #cbd5e1; border-radius: 4px;" onchange="changeUserRole('${u.id}', this.value)">
                <option value="1" ${u.roleId === "1" ? 'selected' : ''}>Hệ thống Admin</option>
                <option value="2" ${u.roleId !== "1" ? 'selected' : ''}>Khách hàng</option>
            </select>
        `;
        tr.innerHTML = `
            <td style="font-weight: 700; color: #0f172a;">${u.fullName}</td>
            <td style="font-weight: 500; font-family: monospace; font-size: 13px;">${u.email}</td>
            <td style="font-weight: 600; color: var(--text-muted); font-size: 13px;">${u.phone || 'N/A'}</td>
            <td style="text-align: center;">${roleSelect}</td>
        `;
        tbody.appendChild(tr);
    });
}
window.changeUserRole = function (userId, newRoleId) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const res = yield fetch(`http://localhost:5000/api/auth/users/${userId}/role`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roleId: newRoleId })
            });
            const data = yield res.json();
            if (data.success) {
                getAdminGlobals().toast.show("Cập nhật vai trò thành công!", "success");
                yield loadAdminDataFromAPI();
                renderCustomerDirectory();
            }
            else {
                getAdminGlobals().toast.show(data.message || "Lỗi cập nhật", "error");
            }
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi mạng", "error");
        }
    });
};
// Calculate dynamic statistics for Dashboard and Widgets
function calculateStats() {
    const productsDb = getAdminGlobals().PRODUCT_DB || [];
    const ordersDb = JSON.parse(localStorage.getItem('orders') || '[]');
    // 1. Product Stats
    const totalEl = document.getElementById('stat-total-products');
    const dogEl = document.getElementById('stat-dog-products');
    const catEl = document.getElementById('stat-cat-products');
    const brandEl = document.getElementById('stat-total-brands');
    if (totalEl)
        totalEl.textContent = productsDb.length.toString();
    if (dogEl)
        dogEl.textContent = productsDb.filter(p => p.category === 'dog').length.toString();
    if (catEl)
        catEl.textContent = productsDb.filter(p => p.category === 'cat').length.toString();
    if (brandEl) {
        const uniqueBrands = new Set(productsDb.map(p => p.brand.trim().toLowerCase()));
        brandEl.textContent = uniqueBrands.size.toString();
    }
    // 2. Orders & Revenue Stats
    const totalRevenueEl = document.getElementById('dashboard-total-revenue');
    const pendingCountEl = document.getElementById('dashboard-pending-count');
    // Revenue = sum of completed orders
    const realizedRevenue = ordersDb
        .filter(o => o.status === 'completed')
        .reduce((sum, o) => sum + o.totalPrice, 0);
    const pendingCount = ordersDb.filter(o => o.status === 'pending' || o.status === 'shipping').length;
    if (totalRevenueEl)
        totalRevenueEl.textContent = getAdminGlobals().formatCurrency(realizedRevenue);
    if (pendingCountEl)
        pendingCountEl.textContent = `${pendingCount} đơn`;
    // 3. Render Dashboard Recent Orders
    renderDashboardRecentOrders(ordersDb);
}
function renderDashboardRecentOrders(ordersList) {
    const tbody = document.getElementById('dashboard-recent-orders-body');
    if (!tbody)
        return;
    tbody.innerHTML = '';
    // Take top 4 newest orders
    const recent = ordersList.slice(0, 4);
    if (recent.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 30px;">
                    Chưa có đơn hàng nào trong hệ thống!
                </td>
            </tr>
        `;
        return;
    }
    recent.forEach(o => {
        const tr = document.createElement('tr');
        let statusText = '';
        let badgeClass = '';
        switch (o.status) {
            case 'pending':
                statusText = 'Chờ xử lý';
                badgeClass = 'status-pending';
                break;
            case 'shipping':
                statusText = 'Đang giao';
                badgeClass = 'status-shipping';
                break;
            case 'completed':
                statusText = 'Đã giao';
                badgeClass = 'status-completed';
                break;
            case 'cancelled':
                statusText = 'Đã hủy';
                badgeClass = 'status-cancelled';
                break;
        }
        tr.innerHTML = `
            <td style="font-weight: 700; font-family: monospace;">${o.id}</td>
            <td style="font-weight: 600;">${o.customerName}</td>
            <td style="font-size: 12px; color: var(--text-muted);">${o.orderDate}</td>
            <td style="font-weight: 700; color: var(--danger);">${getAdminGlobals().formatCurrency(o.totalPrice)}</td>
            <td><span class="status-badge ${badgeClass}" style="padding: 2px 8px; font-size:10px;">${statusText}</span></td>
        `;
        tbody.appendChild(tr);
    });
}
// Filter and Search triggers for Products
function setupFilters() {
    const searchInput = document.getElementById('admin-search-input');
    const catFilter = document.getElementById('filter-admin-category');
    const typeFilter = document.getElementById('filter-admin-type');
    if (!searchInput || !catFilter || !typeFilter)
        return;
    const applyCmsFilters = () => {
        let list = getAdminGlobals().PRODUCT_DB || [];
        const query = searchInput.value.trim().toLowerCase();
        const category = catFilter.value;
        const type = typeFilter.value;
        if (query) {
            list = list.filter(p => p.title.toLowerCase().includes(query) ||
                p.brand.toLowerCase().includes(query) ||
                p.id.toString() === query);
        }
        if (category !== 'all') {
            list = list.filter(p => p.category === category);
        }
        if (type !== 'all') {
            list = list.filter(p => {
                const pType = (p.type || '').toLowerCase();
                if (type === 'food')
                    return pType === 'food' || pType === 'thức ăn';
                if (type === 'accessory')
                    return pType === 'accessory' || pType === 'phụ kiện & mỹ phẩm';
                if (type === 'toy')
                    return pType === 'toy' || pType === 'đồ chơi';
                if (type === 'litter')
                    return pType === 'litter' || pType === 'cát vệ sinh';
                return pType === type.toLowerCase();
            });
        }
        renderAdminProducts(list);
    };
    searchInput.addEventListener('input', applyCmsFilters);
    catFilter.addEventListener('change', applyCmsFilters);
    typeFilter.addEventListener('change', applyCmsFilters);
}
// Filter and Search triggers for Orders
function setupOrderFilters() {
    const searchInput = document.getElementById('admin-order-search-input');
    const statusFilter = document.getElementById('filter-admin-order-status');
    const paymentFilter = document.getElementById('filter-admin-order-payment');
    if (!searchInput || !statusFilter || !paymentFilter)
        return;
    const applyOrderFilters = () => {
        let list = JSON.parse(localStorage.getItem('orders') || '[]');
        const query = searchInput.value.trim().toLowerCase();
        const status = statusFilter.value;
        const payment = paymentFilter.value;
        if (query) {
            list = list.filter(o => o.id.toLowerCase().includes(query) ||
                o.customerName.toLowerCase().includes(query) ||
                o.customerPhone.toLowerCase().includes(query));
        }
        if (status !== 'all') {
            list = list.filter(o => o.status === status);
        }
        if (payment !== 'all') {
            list = list.filter(o => o.paymentMethod === payment);
        }
        renderAdminOrders(list);
    };
    searchInput.addEventListener('input', applyOrderFilters);
    statusFilter.addEventListener('change', applyOrderFilters);
    paymentFilter.addEventListener('change', applyOrderFilters);
}
// Populate Brand and Category/Type dropdowns in Product Modal dynamically
function populateProductFormDropdowns() {
    const brandSelect = document.getElementById('form-brand');
    const typeSelect = document.getElementById('form-type');
    if (brandSelect) {
        brandSelect.innerHTML = '<option value="">-- Chọn Thương Hiệu --</option>';
        const brands = getAdminGlobals().BRAND_DB || [];
        if (brands.length > 0) {
            brands.forEach(b => {
                const opt = document.createElement('option');
                opt.value = b.name;
                opt.textContent = b.name;
                brandSelect.appendChild(opt);
            });
        }
        else {
            // Fallback brands if database list is empty
            const fallbackBrands = ['Royal Canin', 'Pedigree', 'Whiskas', 'Catsrang', 'Me-O'];
            fallbackBrands.forEach(name => {
                const opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                brandSelect.appendChild(opt);
            });
        }
    }
    if (typeSelect) {
        typeSelect.innerHTML = '<option value="">-- Chọn Danh Mục --</option>';
        const categories = getAdminGlobals().CATEGORY_DB || [];
        if (categories.length > 0) {
            categories.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                let petSuffix = '';
                if (c.MaLoaiThuCung === '1')
                    petSuffix = ' (Chó)';
                else if (c.MaLoaiThuCung === '2')
                    petSuffix = ' (Mèo)';
                opt.textContent = c.name + petSuffix;
                opt.setAttribute('data-pet', c.MaLoaiThuCung || '');
                typeSelect.appendChild(opt);
            });
        }
        else {
            // Fallback categories if database is empty
            const fallbackCats = [
                { id: '1', name: 'Thức ăn hạt của chó', MaLoaiThuCung: '1' },
                { id: '2', name: 'Thức ăn hạt của mèo', MaLoaiThuCung: '2' },
                { id: '3', name: 'Bánh thưởng mèo', MaLoaiThuCung: '2' },
                { id: '4', name: 'Đồ chơi của mèo', MaLoaiThuCung: '2' },
                { id: '19', name: 'Cát Vệ Sinh', MaLoaiThuCung: '2' }
            ];
            fallbackCats.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                let petSuffix = c.MaLoaiThuCung === '1' ? ' (Chó)' : ' (Mèo)';
                opt.textContent = c.name + petSuffix;
                opt.setAttribute('data-pet', c.MaLoaiThuCung);
                typeSelect.appendChild(opt);
            });
        }
        // Automatic update of Pet Category (form-category) when Product Category (form-type) changes
        typeSelect.addEventListener('change', () => {
            const selectedOpt = typeSelect.options[typeSelect.selectedIndex];
            if (selectedOpt) {
                const petType = selectedOpt.getAttribute('data-pet');
                const catSelect = document.getElementById('form-category');
                if (catSelect) {
                    if (petType === '1') {
                        catSelect.value = 'dog';
                    }
                    else if (petType === '2') {
                        catSelect.value = 'cat';
                    }
                }
            }
        });
    }
}
// Form handling for PRODUCTS Modal
function setupFormModal() {
    const modal = document.getElementById('product-modal');
    const btnOpen = document.getElementById('btn-open-add-modal');
    const btnClose = document.getElementById('btn-close-modal');
    const btnCancel = document.getElementById('btn-cancel-modal');
    const form = document.getElementById('product-form');
    if (!modal || !form)
        return;
    const openModal = () => {
        resetFormErrors();
        form.reset();
        document.getElementById('form-product-id').value = '';
        document.getElementById('modal-title').textContent = 'Thêm Sản Phẩm Mới';
        // Hide image preview
        const previewWrap = document.getElementById('form-img-preview-wrap');
        const previewImg = document.getElementById('form-img-preview');
        if (previewWrap && previewImg) {
            previewImg.src = '';
            previewWrap.style.display = 'none';
        }
        modal.classList.add('active');
    };
    const closeModal = () => {
        modal.classList.remove('active');
    };
    if (btnOpen)
        btnOpen.addEventListener('click', openModal);
    if (btnClose)
        btnClose.addEventListener('click', closeModal);
    if (btnCancel)
        btnCancel.addEventListener('click', closeModal);
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (validateForm()) {
            saveProductForm();
            closeModal();
        }
    });
    // Image preview live update on selecting files
    const imgInput = document.getElementById('form-img');
    const previewWrap = document.getElementById('form-img-preview-wrap');
    const previewImg = document.getElementById('form-img-preview');
    if (imgInput && previewWrap && previewImg) {
        imgInput.addEventListener('change', () => {
            if (imgInput.files && imgInput.files[0]) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    if (e.target && e.target.result) {
                        previewImg.src = e.target.result;
                        previewWrap.style.display = 'block';
                    }
                };
                reader.readAsDataURL(imgInput.files[0]);
            }
            else {
                previewImg.src = '';
                previewWrap.style.display = 'none';
            }
        });
    }
}
function resetFormErrors() {
    const errors = document.querySelectorAll('.error-message');
    errors.forEach(e => e.style.display = 'none');
}
// Product form validation
function validateForm() {
    resetFormErrors();
    let isValid = true;
    const title = document.getElementById('form-title').value.trim();
    const brand = document.getElementById('form-brand').value.trim();
    const imgInput = document.getElementById('form-img');
    const priceInput = document.getElementById('form-price');
    const oldPriceInput = document.getElementById('form-oldprice');
    const stockInput = document.getElementById('form-stock');
    const isEdit = document.getElementById('form-product-id').value !== '';
    if (!title) {
        document.getElementById('err-title').style.display = 'block';
        isValid = false;
    }
    if (!brand) {
        document.getElementById('err-brand').style.display = 'block';
        isValid = false;
    }
    // Only require new image upload if it is not an edit operation
    if (!isEdit && (!imgInput.files || imgInput.files.length === 0)) {
        document.getElementById('err-img').style.display = 'block';
        isValid = false;
    }
    if (priceInput.value === '' || Number(priceInput.value) < 0) {
        document.getElementById('err-price').style.display = 'block';
        isValid = false;
    }
    if (oldPriceInput.value !== '') {
        const price = Number(priceInput.value);
        const oldPrice = Number(oldPriceInput.value);
        if (oldPrice <= price) {
            document.getElementById('err-oldprice').style.display = 'block';
            isValid = false;
        }
    }
    if (stockInput.value === '' || Number(stockInput.value) < 0) {
        document.getElementById('err-stock').style.display = 'block';
        isValid = false;
    }
    return isValid;
}
// Add or Update logic for PRODUCTS (uses FormData to upload images)
function saveProductForm() {
    return __awaiter(this, void 0, void 0, function* () {
        const idInput = document.getElementById('form-product-id').value;
        const title = document.getElementById('form-title').value.trim();
        const brand = document.getElementById('form-brand').value.trim();
        const imgInput = document.getElementById('form-img');
        const category = document.getElementById('form-category').value;
        const type = document.getElementById('form-type').value;
        const price = document.getElementById('form-price').value;
        const oldPriceVal = document.getElementById('form-oldprice').value;
        const stock = document.getElementById('form-stock').value;
        const tagSale = document.getElementById('form-tagsale').value.trim();
        const mota = document.getElementById('form-mota').value.trim();
        const xuatxu = document.getElementById('form-xuatxu').value.trim();
        const thanhphan = document.getElementById('form-thanhphan').value.trim();
        const huongdan = document.getElementById('form-huongdan').value.trim();
        const trangthai = document.getElementById('form-trangthai').value;
        const formData = new FormData();
        formData.append('title', title);
        formData.append('brand', brand);
        formData.append('category', category);
        formData.append('type', type);
        formData.append('price', price);
        if (oldPriceVal)
            formData.append('oldPrice', oldPriceVal);
        formData.append('SoLuongTon', stock);
        if (tagSale)
            formData.append('tagSale', tagSale);
        formData.append('MoTa', mota);
        formData.append('XuatXu', xuatxu);
        formData.append('ThanhPhan', thanhphan);
        formData.append('HuongDanSuDung', huongdan);
        formData.append('TrangThai', trangthai);
        if (idInput !== '') {
            formData.append('id', idInput);
        }
        if (imgInput.files && imgInput.files[0]) {
            formData.append('img', imgInput.files[0]);
        }
        const isEdit = idInput !== '';
        const url = isEdit ? `http://localhost:5000/api/sanpham/${idInput}` : `http://localhost:5000/api/sanpham`;
        const method = isEdit ? 'PUT' : 'POST';
        try {
            const res = yield fetch(url, {
                method,
                body: formData
            });
            const data = yield res.json();
            if (data.success) {
                getAdminGlobals().toast.show(isEdit ? `Cập nhật sản phẩm "${title}" thành công!` : `Thêm sản phẩm "${title}" thành công!`, "success");
                yield loadAdminDataFromAPI();
                renderAdminProducts();
                calculateStats();
            }
            else {
                getAdminGlobals().toast.show(data.message || "Lỗi lưu sản phẩm", "error");
            }
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi mạng", "error");
        }
    });
}
// Expose Edit opener globally for Products
window.openEditProduct = function (productId) {
    var _a, _b, _c, _d, _e, _f, _g;
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    if (!modal || !form)
        return;
    resetFormErrors();
    form.reset();
    const db = getAdminGlobals().PRODUCT_DB || [];
    const p = db.find(prod => prod.id === productId);
    if (p) {
        document.getElementById('modal-title').textContent = 'Chỉnh Sửa Sản Phẩm';
        document.getElementById('form-product-id').value = p.id.toString();
        document.getElementById('form-title').value = p.title;
        document.getElementById('form-brand').value = p.brand;
        // Reset file input (cannot set programmatically due to security)
        document.getElementById('form-img').value = '';
        // Show existing image in preview
        const previewWrap = document.getElementById('form-img-preview-wrap');
        const previewImg = document.getElementById('form-img-preview');
        if (previewWrap && previewImg) {
            previewImg.src = p.img;
            previewWrap.style.display = 'block';
        }
        document.getElementById('form-category').value = p.category;
        // Select category in form-type dynamically resolving category ID or name mapping
        const typeSelectEl = document.getElementById('form-type');
        if (typeSelectEl) {
            let matched = false;
            const targetId = p.MaDanhMuc ? p.MaDanhMuc.toString() : '';
            if (targetId) {
                typeSelectEl.value = targetId;
                if (typeSelectEl.value === targetId) {
                    matched = true;
                }
            }
            if (!matched) {
                let fallbackVal = p.rawType || p.type || '';
                typeSelectEl.value = fallbackVal;
                if (typeSelectEl.value !== fallbackVal) {
                    if (fallbackVal === 'Thức ăn')
                        fallbackVal = 'food';
                    else if (fallbackVal === 'Phụ kiện & Mỹ phẩm')
                        fallbackVal = 'accessory';
                    else if (fallbackVal === 'Đồ chơi')
                        fallbackVal = 'toy';
                    else if (fallbackVal === 'Cát vệ sinh')
                        fallbackVal = 'litter';
                    typeSelectEl.value = fallbackVal;
                }
            }
        }
        document.getElementById('form-price').value = p.price.toString();
        document.getElementById('form-oldprice').value = p.oldPrice ? p.oldPrice.toString() : '';
        document.getElementById('form-stock').value = ((_b = (_a = p.SoLuongTon) !== null && _a !== void 0 ? _a : p.stock) !== null && _b !== void 0 ? _b : 0).toString();
        document.getElementById('form-tagsale').value = p.tagSale || '';
        document.getElementById('form-mota').value = (_c = p.MoTa) !== null && _c !== void 0 ? _c : '';
        document.getElementById('form-xuatxu').value = (_d = p.XuatXu) !== null && _d !== void 0 ? _d : '';
        document.getElementById('form-thanhphan').value = (_e = p.ThanhPhan) !== null && _e !== void 0 ? _e : '';
        document.getElementById('form-huongdan').value = (_f = p.HuongDanSuDung) !== null && _f !== void 0 ? _f : '';
        document.getElementById('form-trangthai').value = ((_g = p.TrangThai) !== null && _g !== void 0 ? _g : 1).toString();
        modal.classList.add('active');
    }
};
// Delete Modal handling for Products
function setupDeleteModal() {
    const modal = document.getElementById('delete-modal');
    const btnCancel = document.getElementById('btn-cancel-delete');
    const btnConfirm = document.getElementById('btn-confirm-delete-action');
    if (!modal)
        return;
    const closeModal = () => {
        modal.classList.remove('active');
    };
    if (btnCancel)
        btnCancel.addEventListener('click', closeModal);
    if (btnConfirm) {
        btnConfirm.addEventListener('click', () => __awaiter(this, void 0, void 0, function* () {
            const idInput = document.getElementById('delete-product-id').value;
            if (idInput !== '') {
                const targetId = Number(idInput);
                try {
                    const res = yield fetch(`http://localhost:5000/api/sanpham/${targetId}`, { method: 'DELETE' });
                    const data = yield res.json();
                    if (data.success) {
                        getAdminGlobals().toast.show(`Đã xóa sản phẩm khỏi hệ thống!`, "success");
                        yield loadAdminDataFromAPI();
                        renderAdminProducts();
                        calculateStats();
                        closeModal();
                    }
                    else {
                        getAdminGlobals().toast.show(data.message || "Lỗi xóa sản phẩm", "error");
                    }
                }
                catch (e) {
                    console.error(e);
                    getAdminGlobals().toast.show("Lỗi mạng", "error");
                }
            }
        }));
    }
}
// Expose Delete opener globally for Products
window.openDeleteProduct = function (productId) {
    const modal = document.getElementById('delete-modal');
    if (modal) {
        document.getElementById('delete-product-id').value = productId.toString();
        modal.classList.add('active');
    }
};
// ==========================================
// ====== NEW: ORDERS CRUD CMS LOGIC ========
// ==========================================
// Add / Edit Order Modal Setup
function setupOrderFormModal() {
    const modal = document.getElementById('order-modal');
    const btnOpen = document.getElementById('btn-open-add-order-modal');
    const btnClose = document.getElementById('btn-close-order-modal');
    const btnCancel = document.getElementById('btn-cancel-order-modal');
    const form = document.getElementById('order-form');
    // Add item components
    const selectProduct = document.getElementById('order-product-select');
    const qtyProduct = document.getElementById('order-product-qty');
    const btnAddItem = document.getElementById('btn-add-item-to-order');
    if (!modal || !form)
        return;
    // Load available products from DB into selector dropdown
    const populateProductDropdown = () => {
        if (!selectProduct)
            return;
        selectProduct.innerHTML = '<option value="">-- Chọn sản phẩm để thêm --</option>';
        const db = getAdminGlobals().PRODUCT_DB || [];
        db.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id.toString();
            opt.textContent = `${p.title} (${getAdminGlobals().formatCurrency(p.price)})`;
            selectProduct.appendChild(opt);
        });
    };
    const openModal = () => {
        resetOrderFormErrors();
        form.reset();
        currentOrderModalItems = [];
        updateOrderModalItemsUI();
        populateProductDropdown();
        updateModalStatusDropdown('pending');
        document.getElementById('form-order-id').value = '';
        document.getElementById('order-modal-title').textContent = 'Tạo Đơn Hàng Thủ Công';
        modal.classList.add('active');
    };
    const closeModal = () => {
        modal.classList.remove('active');
    };
    if (btnOpen)
        btnOpen.addEventListener('click', openModal);
    if (btnClose)
        btnClose.addEventListener('click', closeModal);
    if (btnCancel)
        btnCancel.addEventListener('click', closeModal);
    // Add item logic
    if (btnAddItem && selectProduct && qtyProduct) {
        btnAddItem.addEventListener('click', () => {
            const pId = Number(selectProduct.value);
            const qty = Number(qtyProduct.value) || 1;
            if (!pId) {
                getAdminGlobals().toast.show("Vui lòng chọn sản phẩm!", "error");
                return;
            }
            const db = getAdminGlobals().PRODUCT_DB || [];
            const prod = db.find(p => p.id === pId);
            if (prod) {
                const existingIndex = currentOrderModalItems.findIndex(item => item.id === prod.id);
                if (existingIndex > -1) {
                    currentOrderModalItems[existingIndex].quantity += qty;
                }
                else {
                    currentOrderModalItems.push({
                        id: prod.id,
                        title: prod.title,
                        price: prod.price,
                        img: prod.img,
                        quantity: qty
                    });
                }
                updateOrderModalItemsUI();
                selectProduct.value = '';
                qtyProduct.value = '1';
                getAdminGlobals().toast.show(`Đã thêm "${prod.title}" vào đơn`, "success");
            }
        });
    }
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (validateOrderForm()) {
            saveOrderForm();
            closeModal();
        }
    });
}
function resetOrderFormErrors() {
    const errs = document.querySelectorAll('#order-modal .error-message');
    errs.forEach(e => e.style.display = 'none');
}
// Update items list rendered inside Order Form modal
function updateOrderModalItemsUI() {
    const listContainer = document.getElementById('order-items-list-container');
    const totalEl = document.getElementById('form-order-total-price');
    if (!listContainer || !totalEl)
        return;
    listContainer.innerHTML = '';
    if (currentOrderModalItems.length === 0) {
        listContainer.innerHTML = '<div style="text-align:center; padding:10px 0; color:var(--text-muted); font-size:12.5px;">Chưa chọn mặt hàng nào!</div>';
        totalEl.textContent = '0₫';
        return;
    }
    let grandTotal = 0;
    currentOrderModalItems.forEach((item, idx) => {
        const itemTotal = item.price * item.quantity;
        grandTotal += itemTotal;
        const row = document.createElement('div');
        row.className = 'order-form-item-row';
        row.innerHTML = `
            <div style="flex-grow:1; font-size:12.5px; padding-right:10px;">
                <div style="font-weight:700; color:#0f172a;" title="${item.title}">${item.title}</div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${getAdminGlobals().formatCurrency(item.price)} x ${item.quantity}</div>
            </div>
            <div style="font-weight:700; color:var(--danger); font-size:13px; margin-right:12px;">${getAdminGlobals().formatCurrency(itemTotal)}</div>
            <button type="button" class="btn-action btn-action-delete" style="width:28px; height:28px;" onclick="removeOrderItemFromForm(${idx})" title="Bỏ mặt hàng này">
                <i class="fa-solid fa-xmark"></i>
            </button>
        `;
        listContainer.appendChild(row);
    });
    totalEl.textContent = getAdminGlobals().formatCurrency(grandTotal);
}
// Expose removal inside order form globally
window.removeOrderItemFromForm = function (index) {
    if (index > -1 && index < currentOrderModalItems.length) {
        const removed = currentOrderModalItems[index];
        currentOrderModalItems.splice(index, 1);
        updateOrderModalItemsUI();
        getAdminGlobals().toast.show(`Đã bỏ mặt hàng "${removed.title}"`, "info");
    }
};
// Validate order form
function validateOrderForm() {
    resetOrderFormErrors();
    let isValid = true;
    const name = document.getElementById('form-order-name').value.trim();
    const phone = document.getElementById('form-order-phone').value.trim();
    const email = document.getElementById('form-order-email').value.trim();
    const address = document.getElementById('form-order-address').value.trim();
    if (!name) {
        document.getElementById('err-order-name').style.display = 'block';
        isValid = false;
    }
    const phoneRegex = /^(03|05|07|08|09)\d{8}$/;
    if (!phone || !phoneRegex.test(phone)) {
        document.getElementById('err-order-phone').style.display = 'block';
        isValid = false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        document.getElementById('err-order-email').style.display = 'block';
        isValid = false;
    }
    if (!address) {
        document.getElementById('err-order-address').style.display = 'block';
        isValid = false;
    }
    if (currentOrderModalItems.length === 0) {
        getAdminGlobals().toast.show("Vui lòng thêm ít nhất một mặt hàng mua!", "error");
        isValid = false;
    }
    return isValid;
}
function updateModalStatusDropdown(currentStatus) {
    const select = document.getElementById('form-order-status');
    if (!select)
        return;
    select.disabled = currentStatus === 'completed' || currentStatus === 'cancelled';
    const options = select.options;
    for (let i = 0; i < options.length; i++) {
        const opt = options[i];
        const val = opt.value;
        if (currentStatus === 'pending') {
            opt.disabled = val === 'completed';
        }
        else if (currentStatus === 'shipping') {
            opt.disabled = val === 'pending';
        }
        else {
            opt.disabled = val !== currentStatus;
        }
    }
}
// Save Order: Add or Edit
function saveOrderForm() {
    return __awaiter(this, void 0, void 0, function* () {
        const idInput = document.getElementById('form-order-id').value;
        const name = document.getElementById('form-order-name').value.trim();
        const phone = document.getElementById('form-order-phone').value.trim();
        const email = document.getElementById('form-order-email').value.trim();
        const address = document.getElementById('form-order-address').value.trim();
        const payment = document.getElementById('form-order-payment').value;
        const status = document.getElementById('form-order-status').value;
        const totalPrice = currentOrderModalItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        try {
            if (idInput === '') {
                // --- ADD MODE ---
                const userSession = localStorage.getItem('currentUser');
                let userId = "guest";
                if (userSession) {
                    const userObj = JSON.parse(userSession);
                    userId = userObj.id || userObj.MaNguoiDung || "guest";
                }
                const res = yield fetch("http://localhost:5000/api/donhang", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        userId,
                        sanPham: currentOrderModalItems.map(item => ({
                            id: item.id,
                            ten: item.title,
                            gia: item.price,
                            soLuong: item.quantity,
                            hinhAnh: item.img
                        })),
                        tongTien: totalPrice,
                        diaChi: address,
                        soDienThoai: phone,
                        phuongThucThanhToan: payment === "cod" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản Ngân hàng (Ví/ATM)",
                        trangThai: status === "pending" ? "Đang xử lý" : (status === "shipping" ? "Đang giao" : (status === "completed" ? "Đã giao" : "Đã hủy"))
                    })
                });
                const data = yield res.json();
                if (data.success) {
                    getAdminGlobals().toast.show(`Tạo đơn hàng thành công!`, "success");
                }
                else {
                    getAdminGlobals().toast.show(data.message || "Lỗi tạo đơn hàng", "error");
                }
            }
            else {
                // --- EDIT MODE ---
                const payload = {
                    status,
                    customerName: name,
                    customerPhone: phone,
                    customerEmail: email,
                    shippingAddress: address,
                    paymentMethod: payment,
                    items: currentOrderModalItems
                };
                const res = yield fetch(`http://localhost:5000/api/donhang/${idInput}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                const data = yield res.json();
                if (data.success) {
                    getAdminGlobals().toast.show(`Cập nhật đơn hàng "${idInput}" thành công!`, "success");
                }
                else {
                    getAdminGlobals().toast.show(data.message || "Lỗi cập nhật đơn hàng", "error");
                }
            }
            // Refresh UI
            yield loadAdminDataFromAPI();
            renderAdminOrders();
            calculateStats();
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi kết nối server", "error");
        }
    });
}
// Expose Edit opener globally for Orders
window.openEditOrder = function (orderId) {
    const modal = document.getElementById('order-modal');
    const form = document.getElementById('order-form');
    if (!modal || !form)
        return;
    resetOrderFormErrors();
    form.reset();
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    const o = orders.find(ord => ord.id === orderId);
    if (o) {
        document.getElementById('order-modal-title').textContent = `Chỉnh Sửa Đơn Hàng ${o.id}`;
        document.getElementById('form-order-id').value = o.id;
        document.getElementById('form-order-name').value = o.customerName;
        document.getElementById('form-order-phone').value = o.customerPhone;
        document.getElementById('form-order-email').value = o.customerEmail;
        document.getElementById('form-order-address').value = o.shippingAddress;
        document.getElementById('form-order-payment').value = o.paymentMethod;
        document.getElementById('form-order-status').value = o.status;
        updateModalStatusDropdown(o.status);
        // Load items
        currentOrderModalItems = JSON.parse(JSON.stringify(o.items));
        updateOrderModalItemsUI();
        // Populate product select
        const selectProduct = document.getElementById('order-product-select');
        if (selectProduct) {
            selectProduct.innerHTML = '<option value="">-- Chọn sản phẩm để thêm --</option>';
            const db = getAdminGlobals().PRODUCT_DB || [];
            db.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.id.toString();
                opt.textContent = `${p.title} (${getAdminGlobals().formatCurrency(p.price)})`;
                selectProduct.appendChild(opt);
            });
        }
        modal.classList.add('active');
    }
};
// View Order Invoice Details Setup
function setupOrderDetailModal() {
    const modal = document.getElementById('order-detail-modal');
    const btnClose = document.getElementById('btn-close-order-detail-modal');
    const btnCloseFooter = document.getElementById('btn-close-invoice-footer');
    if (!modal)
        return;
    const closeModal = () => modal.classList.remove('active');
    if (btnClose)
        btnClose.addEventListener('click', closeModal);
    if (btnCloseFooter)
        btnCloseFooter.addEventListener('click', closeModal);
}
// Expose Invoice Details opener globally for Orders
window.openOrderDetail = function (orderId) {
    const modal = document.getElementById('order-detail-modal');
    if (!modal)
        return;
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    const o = orders.find(ord => ord.id === orderId);
    if (o) {
        document.getElementById('invoice-id').textContent = o.id;
        document.getElementById('invoice-date').textContent = o.orderDate;
        document.getElementById('invoice-name').textContent = o.customerName;
        document.getElementById('invoice-phone').textContent = o.customerPhone;
        document.getElementById('invoice-email').textContent = o.customerEmail;
        document.getElementById('invoice-address').textContent = o.shippingAddress;
        const methodText = o.paymentMethod === 'cod' ? 'COD (Giao hàng nhận tiền mặt)' : 'Chuyển khoản Banking';
        document.getElementById('invoice-payment-method').textContent = methodText;
        // Render invoice status badge
        const badgeContainer = document.getElementById('invoice-status-badge-container');
        if (badgeContainer) {
            let statusText = '';
            let badgeClass = '';
            switch (o.status) {
                case 'pending':
                    statusText = 'Chờ xử lý';
                    badgeClass = 'status-pending';
                    break;
                case 'shipping':
                    statusText = 'Đang giao hàng';
                    badgeClass = 'status-shipping';
                    break;
                case 'completed':
                    statusText = 'Đã hoàn thành';
                    badgeClass = 'status-completed';
                    break;
                case 'cancelled':
                    statusText = 'Đã hủy bỏ';
                    badgeClass = 'status-cancelled';
                    break;
            }
            badgeContainer.innerHTML = `<span class="status-badge ${badgeClass}">${statusText}</span>`;
        }
        // Render items bought
        const tbody = document.getElementById('invoice-items-tbody');
        if (tbody) {
            tbody.innerHTML = '';
            o.items.forEach(item => {
                const subTotal = item.price * item.quantity;
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td style="font-weight:600; color:#0f172a;">${item.title}</td>
                    <td style="text-align:center; font-family:monospace;">${getAdminGlobals().formatCurrency(item.price)}</td>
                    <td style="text-align:center; font-weight:700;">${item.quantity}</td>
                    <td style="text-align:right; font-weight:700; color:var(--danger); font-family:monospace;">${getAdminGlobals().formatCurrency(subTotal)}</td>
                `;
                tbody.appendChild(tr);
            });
        }
        document.getElementById('invoice-total-price').textContent = getAdminGlobals().formatCurrency(o.totalPrice);
        modal.classList.add('active');
    }
};
// Confirm Delete Order Modal Setup
function setupDeleteOrderModal() {
    const modal = document.getElementById('delete-order-modal');
    const btnCancel = document.getElementById('btn-cancel-delete-order');
    const btnConfirm = document.getElementById('btn-confirm-delete-order-action');
    if (!modal)
        return;
    const closeModal = () => modal.classList.remove('active');
    if (btnCancel)
        btnCancel.addEventListener('click', closeModal);
    if (btnConfirm) {
        btnConfirm.addEventListener('click', () => {
            const orderId = document.getElementById('delete-order-id').value;
            if (orderId) {
                let orders = JSON.parse(localStorage.getItem('orders') || '[]');
                orders = orders.filter(o => o.id !== orderId);
                localStorage.setItem('orders', JSON.stringify(orders));
                getAdminGlobals().toast.show(`Đã xóa đơn hàng "${orderId}" khỏi hệ thống!`, "success");
                // Refresh UI
                renderAdminOrders();
                calculateStats();
                closeModal();
            }
        });
    }
}
// Expose Delete opener globally for Orders
window.openDeleteOrder = function (orderId) {
    const modal = document.getElementById('delete-order-modal');
    if (modal) {
        document.getElementById('delete-order-id').value = orderId;
        modal.classList.add('active');
    }
};
// ==========================================
// ====== BRAND MANAGEMENT CMS LOGIC ========
// ==========================================
function renderAdminBrands(filteredList) {
    const tbody = document.getElementById('admin-brand-table-body');
    const noResults = document.getElementById('cms-brand-no-results');
    if (!tbody)
        return;
    tbody.innerHTML = '';
    const list = filteredList || getAdminGlobals().BRAND_DB || [];
    if (list.length === 0) {
        if (noResults)
            noResults.style.display = 'block';
        return;
    }
    else {
        if (noResults)
            noResults.style.display = 'none';
    }
    list.forEach(b => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="col-id">${b.id}</td>
            <td>
                <div class="product-thumbnail-wrap" style="width: 60px; height: 60px;">
                    <img src="${b.logo || 'img/default-logo.png'}" alt="${b.name}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
                </div>
            </td>
            <td style="font-weight: 700; color: #0f172a; font-size: 15px;">${b.name}</td>
            <td style="text-align: center;">
                <div class="actions-cell">
                    <button class="btn-action btn-action-edit" title="Chỉnh sửa thương hiệu" onclick="openEditBrand('${b.id}')">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                    <button class="btn-action btn-action-delete" title="Xóa thương hiệu" onclick="openDeleteBrand('${b.id}')">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}
function setupBrandFilters() {
    const searchInput = document.getElementById('admin-brand-search-input');
    if (!searchInput)
        return;
    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLowerCase();
        let list = getAdminGlobals().BRAND_DB || [];
        if (query) {
            list = list.filter(b => b.name.toLowerCase().includes(query) || b.id.toString() === query);
        }
        renderAdminBrands(list);
    });
}
function setupBrandFormModal() {
    const modal = document.getElementById('brand-modal');
    const btnOpen = document.getElementById('btn-open-add-brand-modal');
    const btnClose = document.getElementById('btn-close-brand-modal');
    const btnCancel = document.getElementById('btn-cancel-brand-modal');
    const form = document.getElementById('brand-form');
    const logoInput = document.getElementById('form-brand-logo');
    const logoPreviewWrap = document.getElementById('form-brand-logo-preview-wrap');
    const logoPreview = document.getElementById('form-brand-logo-preview');
    if (!modal || !form)
        return;
    if (logoInput && logoPreview && logoPreviewWrap) {
        logoInput.addEventListener('change', () => {
            var _a;
            const file = (_a = logoInput.files) === null || _a === void 0 ? void 0 : _a[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    var _a;
                    if (logoPreview && logoPreviewWrap) {
                        logoPreview.src = (_a = e.target) === null || _a === void 0 ? void 0 : _a.result;
                        logoPreviewWrap.style.display = 'block';
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }
    const openModal = () => {
        resetBrandFormErrors();
        form.reset();
        if (logoPreviewWrap)
            logoPreviewWrap.style.display = 'none';
        if (logoPreview)
            logoPreview.src = '';
        const logoRequired = document.getElementById('form-brand-logo-required');
        if (logoRequired)
            logoRequired.style.display = 'inline';
        document.getElementById('form-brand-id').value = '';
        document.getElementById('brand-modal-title').textContent = 'Thêm Thương Hiệu Mới';
        modal.classList.add('active');
    };
    const closeModal = () => {
        modal.classList.remove('active');
    };
    if (btnOpen)
        btnOpen.addEventListener('click', openModal);
    if (btnClose)
        btnClose.addEventListener('click', closeModal);
    if (btnCancel)
        btnCancel.addEventListener('click', closeModal);
    form.addEventListener('submit', (e) => __awaiter(this, void 0, void 0, function* () {
        e.preventDefault();
        if (validateBrandForm()) {
            yield saveBrandForm();
            closeModal();
        }
    }));
}
function resetBrandFormErrors() {
    const errors = document.querySelectorAll('#brand-modal .error-message');
    errors.forEach(e => e.style.display = 'none');
}
function validateBrandForm() {
    resetBrandFormErrors();
    let isValid = true;
    const idInput = document.getElementById('form-brand-id').value;
    const name = document.getElementById('form-brand-name').value.trim();
    const logoInput = document.getElementById('form-brand-logo');
    if (!name) {
        document.getElementById('err-brand-name').style.display = 'block';
        isValid = false;
    }
    if (idInput === '' && (!logoInput.files || logoInput.files.length === 0)) {
        document.getElementById('err-brand-logo').style.display = 'block';
        isValid = false;
    }
    return isValid;
}
function saveBrandForm() {
    return __awaiter(this, void 0, void 0, function* () {
        const idInput = document.getElementById('form-brand-id').value;
        const name = document.getElementById('form-brand-name').value.trim();
        const logoInput = document.getElementById('form-brand-logo');
        const formData = new FormData();
        formData.append('name', name);
        if (logoInput.files && logoInput.files[0]) {
            formData.append('logo', logoInput.files[0]);
        }
        const isEdit = idInput !== '';
        const url = isEdit
            ? `http://localhost:5000/api/sanpham/thuonghieu/${idInput}`
            : `http://localhost:5000/api/sanpham/thuonghieu`;
        const method = isEdit ? 'PUT' : 'POST';
        try {
            const res = yield fetch(url, {
                method,
                body: formData
            });
            const data = yield res.json();
            if (data.success) {
                getAdminGlobals().toast.show(isEdit ? `Cập nhật thương hiệu thành công!` : `Thêm thương hiệu thành công!`, "success");
                yield loadAdminDataFromAPI();
                renderAdminBrands();
                calculateStats();
            }
            else {
                getAdminGlobals().toast.show(data.message || "Lỗi lưu thương hiệu", "error");
            }
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi mạng", "error");
        }
    });
}
window.openEditBrand = function (brandId) {
    const modal = document.getElementById('brand-modal');
    const form = document.getElementById('brand-form');
    const logoPreviewWrap = document.getElementById('form-brand-logo-preview-wrap');
    const logoPreview = document.getElementById('form-brand-logo-preview');
    if (!modal || !form)
        return;
    resetBrandFormErrors();
    form.reset();
    const db = getAdminGlobals().BRAND_DB || [];
    const b = db.find(brand => brand.id.toString() === brandId.toString());
    if (b) {
        document.getElementById('brand-modal-title').textContent = 'Chỉnh Sửa Thương Hiệu';
        document.getElementById('form-brand-id').value = b.id;
        document.getElementById('form-brand-name').value = b.name;
        const logoRequired = document.getElementById('form-brand-logo-required');
        if (logoRequired)
            logoRequired.style.display = 'none';
        if (logoPreviewWrap && logoPreview) {
            logoPreview.src = b.logo || 'img/default-logo.png';
            logoPreviewWrap.style.display = 'block';
        }
        modal.classList.add('active');
    }
};
function setupDeleteBrandModal() {
    const modal = document.getElementById('delete-brand-modal');
    const btnCancel = document.getElementById('btn-cancel-delete-brand');
    const btnConfirm = document.getElementById('btn-confirm-delete-brand-action');
    if (!modal)
        return;
    const closeModal = () => modal.classList.remove('active');
    if (btnCancel)
        btnCancel.addEventListener('click', closeModal);
    if (btnConfirm) {
        btnConfirm.addEventListener('click', () => __awaiter(this, void 0, void 0, function* () {
            const brandId = document.getElementById('delete-brand-id').value;
            if (brandId) {
                try {
                    const res = yield fetch(`http://localhost:5000/api/sanpham/thuonghieu/${brandId}`, { method: 'DELETE' });
                    const data = yield res.json();
                    if (data.success) {
                        getAdminGlobals().toast.show("Đã xóa thương hiệu thành công!", "success");
                        yield loadAdminDataFromAPI();
                        renderAdminBrands();
                        calculateStats();
                        closeModal();
                    }
                    else {
                        getAdminGlobals().toast.show(data.message || "Lỗi xóa thương hiệu", "error");
                    }
                }
                catch (e) {
                    console.error(e);
                    getAdminGlobals().toast.show("Lỗi mạng", "error");
                }
            }
        }));
    }
}
window.openDeleteBrand = function (brandId) {
    const modal = document.getElementById('delete-brand-modal');
    if (modal) {
        document.getElementById('delete-brand-id').value = brandId;
        modal.classList.add('active');
    }
};
// ==========================================
// ====== APPOINTMENTS CMS BACKEND LOGIC =====
// ==========================================
function setupAppointmentFilters() {
    const searchInput = document.getElementById('admin-appointment-search-input');
    const statusFilter = document.getElementById('filter-admin-appointment-status');
    if (!searchInput || !statusFilter)
        return;
    const applyApptFilters = () => {
        let list = getAdminGlobals().APPOINTMENT_DB || [];
        const query = searchInput.value.trim().toLowerCase();
        const status = statusFilter.value;
        if (query) {
            list = list.filter(a => a.id.toLowerCase().includes(query) ||
                a.customerName.toLowerCase().includes(query) ||
                a.customerPhone.toLowerCase().includes(query));
        }
        if (status !== 'all') {
            list = list.filter(a => a.status === status);
        }
        renderAdminAppointments(list);
    };
    searchInput.addEventListener('input', applyApptFilters);
    statusFilter.addEventListener('change', applyApptFilters);
}
function renderAdminAppointments(filteredList) {
    const tbody = document.getElementById('admin-appointment-table-body');
    const noResults = document.getElementById('cms-appointment-no-results');
    if (!tbody)
        return;
    tbody.innerHTML = '';
    const list = filteredList || getAdminGlobals().APPOINTMENT_DB || [];
    if (list.length === 0) {
        if (noResults)
            noResults.style.display = 'block';
        return;
    }
    else {
        if (noResults)
            noResults.style.display = 'none';
    }
    list.forEach(a => {
        let statusText = '';
        let badgeClass = '';
        switch (a.status) {
            case 'pending':
                statusText = 'Chờ xác nhận';
                badgeClass = 'status-pending';
                break;
            case 'confirmed':
                statusText = 'Đã xác nhận';
                badgeClass = 'status-shipping';
                break;
            case 'completed':
                statusText = 'Đã hoàn thành';
                badgeClass = 'status-completed';
                break;
            case 'cancelled':
                statusText = 'Đã hủy';
                badgeClass = 'status-cancelled';
                break;
        }
        let petTypeText = a.petType === 'dog' ? 'Chó' : a.petType === 'cat' ? 'Mèo' : a.petType === 'rabbit' ? 'Thỏ' : 'Khác';
        const petInfo = `${a.petName} (${petTypeText})`;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 700; font-family: monospace;">${a.id}</td>
            <td style="font-weight: 600;">${a.customerName}</td>
            <td style="font-weight: 600; font-size: 13px;">${a.customerPhone}</td>
            <td>${petInfo}</td>
            <td style="color:var(--text-muted); font-size:13px; font-weight:500;">${a.dateTime}</td>
            <td class="col-price" style="font-size: 14px;">${getAdminGlobals().formatCurrency(a.price)}</td>
            <td><span class="status-badge ${badgeClass}" style="padding: 2px 8px; font-size:10px;">${statusText}</span></td>
            <td style="text-align: center;">
                <div class="actions-cell" style="justify-content: center; gap: 5px;">
                    ${a.status === 'pending' ? `
                        <button class="btn-action btn-action-edit" style="background:#10b981; color:white; border-color:#10b981;" title="Xác nhận lịch hẹn" onclick="changeAppointmentStatus('${a.id}', 'confirmed')">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    ` : ''}
                    ${a.status === 'confirmed' ? `
                        <button class="btn-action btn-action-edit" style="background:#3b82f6; color:white; border-color:#3b82f6;" title="Hoàn thành lịch hẹn" onclick="changeAppointmentStatus('${a.id}', 'completed')">
                            <i class="fa-solid fa-check-double"></i>
                        </button>
                    ` : ''}
                    ${a.status !== 'cancelled' && a.status !== 'completed' ? `
                        <button class="btn-action btn-action-delete" style="border-color:#cbd5e1;" title="Hủy lịch hẹn" onclick="changeAppointmentStatus('${a.id}', 'cancelled')">
                            <i class="fa-solid fa-ban"></i>
                        </button>
                    ` : ''}
                    <button class="btn-action btn-action-delete" style="background:#ef4444; color:white; border-color:#ef4444;" title="Xóa lịch hẹn" onclick="deleteAppointment('${a.id}')">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}
window.changeAppointmentStatus = function (apptId, newStatus) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const response = yield fetch(`http://localhost:5000/api/lichhen/${apptId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            const data = yield response.json();
            if (data.success) {
                getAdminGlobals().toast.show("Cập nhật trạng thái lịch hẹn thành công!", "success");
                yield loadAdminDataFromAPI();
                renderAdminAppointments();
            }
            else {
                getAdminGlobals().toast.show(data.message || "Lỗi cập nhật", "error");
            }
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi mạng", "error");
        }
    });
};
window.deleteAppointment = function (apptId) {
    return __awaiter(this, void 0, void 0, function* () {
        if (!confirm(`Bạn có chắc chắn muốn xóa hoàn toàn lịch hẹn ${apptId}?`))
            return;
        try {
            const response = yield fetch(`http://localhost:5000/api/lichhen/${apptId}`, {
                method: 'DELETE'
            });
            const data = yield response.json();
            if (data.success) {
                getAdminGlobals().toast.show("Xóa lịch hẹn thành công!", "success");
                yield loadAdminDataFromAPI();
                renderAdminAppointments();
            }
            else {
                getAdminGlobals().toast.show(data.message || "Lỗi xóa lịch hẹn", "error");
            }
        }
        catch (e) {
            console.error(e);
            getAdminGlobals().toast.show("Lỗi mạng", "error");
        }
    });
};
