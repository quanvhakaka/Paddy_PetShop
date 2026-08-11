"use strict";
// Paddy Pet Shop - User Profile Logic (profile.ts)
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// Gọi API và báo lỗi HTTP / lỗi nghiệp vụ (success = false) thay vì trả về danh sách rỗng
function fetchProfileData(url) {
    return __awaiter(this, void 0, void 0, function* () {
        const response = yield fetch(url);
        if (!response.ok) {
            throw new Error(`Máy chủ trả về lỗi ${response.status} khi gọi ${url}`);
        }
        const result = yield response.json();
        if (!result.success) {
            throw new Error(result.message || `Không tải được dữ liệu từ ${url}`);
        }
        return result.data || [];
    });
}
document.addEventListener('DOMContentLoaded', () => {
    // ==========================
    // CHECK USER SESSION
    // ==========================
    const userSession = localStorage.getItem('currentUser');
    if (!userSession) {
        window.location.href = 'dangnhap.html';
        return;
    }
    try {
        const userObj = JSON.parse(userSession);
        const nameParts = userObj.fullName.split(' ');
        const initials = nameParts.length > 1
            ? nameParts[0][0] +
                nameParts[nameParts.length - 1][0]
            : nameParts[0][0];
        // Sidebar
        const sidebarAvatar = document.getElementById('sidebar-avatar');
        const sidebarName = document.getElementById('sidebar-name');
        const sidebarEmail = document.getElementById('sidebar-email');
        if (sidebarAvatar)
            sidebarAvatar.textContent =
                initials.toUpperCase();
        if (sidebarName)
            sidebarName.innerHTML =
                `${userObj.fullName}
                <span class="badge-paddier">
                    Paddier
                </span>`;
        if (sidebarEmail)
            sidebarEmail.textContent =
                truncateEmail(userObj.email);
        // Main info
        const mainAvatar = document.getElementById('main-avatar');
        const infoName = document.getElementById('info-name');
        const infoEmail = document.getElementById('info-email');
        const infoPhone = document.getElementById('info-phone');
        if (mainAvatar)
            mainAvatar.textContent =
                initials.toUpperCase();
        if (infoName)
            infoName.textContent =
                userObj.fullName;
        if (infoEmail)
            infoEmail.textContent =
                userObj.email;
        if (infoPhone)
            infoPhone.textContent =
                userObj.phone ||
                    'Chưa cập nhật';
    }
    catch (e) {
        console.error("Error parsing user data", e);
    }
    // ==========================
    // LOGOUT
    // ==========================
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('currentUser');
            setTimeout(() => {
                window.location.href =
                    'trangchu.html';
            }, 500);
        });
    }
    // ==========================
    // DON HANG CUA TOI
    // ==========================
    const orderMenu = document.getElementById("menu-orders");
    if (orderMenu) {
        orderMenu.addEventListener("click", (e) => __awaiter(void 0, void 0, void 0, function* () {
            e.preventDefault();
            // Highlight active link in sidebar
            const allLinks = document.querySelectorAll(".sidebar-nav a");
            allLinks.forEach(link => link.classList.remove("active"));
            orderMenu.classList.add("active");
            yield showOrders();
        }));
    }
});
// ==========================
// HELPER
// ==========================
function truncateEmail(email) {
    if (email.length > 18) {
        return (email.substring(0, 16) +
            '...');
    }
    return email;
}
// ==========================
// SHOW ORDERS
// ==========================
function showOrders() {
    return __awaiter(this, void 0, void 0, function* () {
        const userSession = localStorage.getItem("currentUser");
        if (!userSession)
            return;
        const user = JSON.parse(userSession);
        const profileMain = document.querySelector(".profile-main");
        if (!profileMain)
            return;
        profileMain.innerHTML = `

        <div class="card-box full-width">

            <div class="card-header">

                <div class="card-title">

                    <h3>
                        Đơn hàng của tôi
                    </h3>

                    <p>
                        Danh sách đơn hàng đã đặt thành công
                    </p>

                </div>

            </div>

            <div id="orders-container">

                <p>Đang tải...</p>

            </div>

        </div>

    `;
        try {
            // Fetch user's orders
            const orders = yield fetchProfileData(`http://localhost:5000/api/donhang/user/${user.id}`);
            // Fetch user's reviews to mark reviewed products
            const reviews = yield fetchProfileData(`http://localhost:5000/api/danhgia/user/${user.id}`);
            // Map containing key: orderId_productId
            const reviewedKeys = new Set(reviews.map((r) => `${r.orderId}_${r.productId}`));
            renderOrders(orders, reviewedKeys);
        }
        catch (error) {
            console.error(error);
            const container = document.getElementById("orders-container");
            if (container) {
                container.innerHTML = `

                <p
                    style="
                        color:red;
                        text-align:center;
                    "
                >
                    Không thể tải đơn hàng
                </p>

            `;
            }
        }
    });
}
// ==========================
// RENDER ORDERS
// ==========================
function renderOrders(orders, reviewedKeys) {
    const container = document.getElementById("orders-container");
    if (!container)
        return;
    if (orders.length === 0) {
        container.innerHTML = `

            <div
                style="
                    text-align:center;
                    padding:40px;
                "
            >

                <i
                    class="fa-solid fa-box-open"
                    style="
                        font-size:60px;
                        color:#cbd5e1;
                    "
                ></i>

                <p
                    style="
                        margin-top:15px;
                        color:#64748b;
                    "
                >
                    Bạn chưa có đơn hàng nào
                </p>

            </div>

        `;
        return;
    }
    container.innerHTML =
        orders.map(order => {
            const productsHtml = (order.sanPham || []).map((sp) => {
                const isReceived = order.trangThai && (order.trangThai.toLowerCase() === "đã nhận hàng" || order.trangThai.toLowerCase() === "đã giao");
                const alreadyReviewed = reviewedKeys.has(`${order._id || order.id}_${sp.id}`);
                let reviewButton = '';
                if (isReceived) {
                    if (alreadyReviewed) {
                        reviewButton = `
                            <button class="btn-outline" style="border-color:#10b981; color:#10b981; cursor:default; background:transparent; display:flex; align-items:center; gap:6px; padding:6px 14px;" disabled>
                                <i class="fa-solid fa-circle-check"></i> Đã đánh giá
                            </button>
                        `;
                    }
                    else {
                        reviewButton = `
                            <button class="btn-primary-small" style="background:#ff5722; border-color:#ff5722; font-size:12px; padding:6px 12px;" onclick="openReviewModal('${order._id || order.id}', ${sp.id}, '${sp.ten.replace(/'/g, "\\'")}', '${sp.hinhAnh}')">
                                <i class="fa-solid fa-star"></i> Đánh giá
                            </button>
                        `;
                    }
                }
                return `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px dashed #f1f5f9;">
                        <div style="display:flex; gap:12px; align-items:center; flex:1; min-width:0;">
                            <img src="${sp.hinhAnh}" style="width:50px; height:50px; object-fit:contain; border:1px solid #e2e8f0; border-radius:8px; background:white; padding:2px;" alt="${sp.ten}">
                            <div style="min-width:0; flex:1;">
                                <p style="font-size:13.5px; font-weight:600; color:#1e293b; margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${sp.ten}">
                                    ${sp.ten}
                                </p>
                                <p style="font-size:12.5px; color:#64748b; margin:2px 0 0 0;">
                                    Số lượng: ${sp.soLuong} x ${(sp.gia || 0).toLocaleString()}đ
                                </p>
                            </div>
                        </div>
                        <div style="margin-left:12px;">
                            ${reviewButton}
                        </div>
                    </div>
                `;
            }).join("");
            let statusColor = '#2563eb';
            let statusBg = '#eff6ff';
            if (order.trangThai) {
                const stLower = order.trangThai.toLowerCase();
                if (stLower === 'đã nhận hàng' || stLower === 'đã giao') {
                    statusColor = '#10b981';
                    statusBg = '#f0fdf4';
                }
                else if (stLower === 'đã hủy') {
                    statusColor = '#ef4444';
                    statusBg = '#fef2f2';
                }
            }
            return `
                <div
                    style="
                        border:1px solid #e2e8f0;
                        border-radius:16px;
                        padding:20px;
                        margin-bottom:20px;
                        background:white;
                        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
                    "
                >

                    <div
                        style="
                            display:flex;
                            justify-content:space-between;
                            align-items:center;
                            margin-bottom:15px;
                            border-bottom:1px solid #f1f5f9;
                            padding-bottom:12px;
                        "
                    >

                        <div>
                            <strong style="color:#0f172a; font-size:14.5px;">
                                Đơn #${(order._id || order.id || "N/A").toString().slice(-6).toUpperCase()}
                            </strong>
                            <span style="font-size:12px; color:#94a3b8; margin-left:8px;">
                                ${order.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : ""}
                            </span>
                        </div>

                        <span
                            style="
                                color:${statusColor};
                                font-weight:700;
                                font-size:12.5px;
                                background:${statusBg};
                                padding:4px 10px;
                                border-radius:20px;
                            "
                        >
                            ${order.trangThai || "Đang xử lý"}
                        </span>

                    </div>

                    <!-- Products List -->
                    <div style="margin-bottom:15px;">
                        ${productsHtml}
                    </div>

                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:15px; padding-top:12px; border-top:1px solid #f1f5f9;">
                        <span style="font-size:13px; color:#64748b;">
                            Thanh toán: <strong>${order.phuongThucThanhToan || "COD"}</strong>
                        </span>
                        <span style="font-size:14px; font-weight:600; color:#334155;">
                            Tổng tiền: <strong style="color:#ef4444; font-size:17px; font-weight:800;">${(order.tongTien || 0).toLocaleString()}đ</strong>
                        </span>
                    </div>

                </div>
            `;
        }).join("");
}
// ==========================
// REVIEW MODAL INJECTION & LOGIC
// ==========================
function injectReviewModal() {
    if (document.getElementById("review-modal-overlay"))
        return;
    const modalOverlay = document.createElement("div");
    modalOverlay.id = "review-modal-overlay";
    modalOverlay.style.position = "fixed";
    modalOverlay.style.top = "0";
    modalOverlay.style.left = "0";
    modalOverlay.style.right = "0";
    modalOverlay.style.bottom = "0";
    modalOverlay.style.background = "rgba(15, 23, 42, 0.6)";
    modalOverlay.style.backdropFilter = "blur(4px)";
    modalOverlay.style.zIndex = "10000";
    modalOverlay.style.display = "none";
    modalOverlay.style.alignItems = "center";
    modalOverlay.style.justifyContent = "center";
    modalOverlay.style.fontFamily = "'Inter', sans-serif";
    modalOverlay.innerHTML = `
        <div style="background:#ffffff; width:90%; max-width:500px; border-radius:16px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); overflow:hidden; transform: scale(0.95); transition: transform 0.2s ease-in-out;">
            <div style="padding:16px 24px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center;">
                <h3 style="font-family:'Outfit', sans-serif; font-size:17px; font-weight:700; color:#0f172a; margin:0;">ĐÁNH GIÁ SẢN PHẨM</h3>
                <button type="button" id="btn-close-review-modal" style="background:transparent; border:none; font-size:24px; color:#64748b; cursor:pointer; width:32px; height:32px; display:flex; align-items:center; justify-content:center;">&times;</button>
            </div>
            <div style="padding:24px;">
                <div style="display:flex; gap:12px; align-items:center; margin-bottom:20px; background:#f8fafc; padding:12px; border-radius:12px; border:1px solid #f1f5f9;">
                    <img id="review-prod-img" src="" style="width:60px; height:60px; object-fit:contain; border:1px solid #e2e8f0; border-radius:8px; background:white; padding:2px;">
                    <p id="review-prod-title" style="font-size:14px; font-weight:600; color:#1f2937; margin:0; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; flex:1;"></p>
                </div>

                <!-- Star selection -->
                <div style="display:flex; flex-direction:column; align-items:center; gap:8px; margin-bottom:20px;">
                    <span style="font-size:13px; font-weight:700; color:#4b5563;">Mức độ hài lòng của bạn</span>
                    <div id="review-star-rating" style="display:flex; gap:12px; font-size:32px; color:#d1d5db; cursor:pointer;">
                        <i class="fa-solid fa-star" data-value="1"></i>
                        <i class="fa-solid fa-star" data-value="2"></i>
                        <i class="fa-solid fa-star" data-value="3"></i>
                        <i class="fa-solid fa-star" data-value="4"></i>
                        <i class="fa-solid fa-star" data-value="5"></i>
                    </div>
                    <span id="review-rating-label" style="font-size:13px; font-weight:700; color:#ff5722; height:18px;">Cực kỳ hài lòng</span>
                </div>

                <!-- Comment Input -->
                <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;">
                    <label style="font-size:13px; font-weight:700; color:#374151;">Đóng góp ý kiến của bạn *</label>
                    <textarea id="review-comment" style="padding:12px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:13.5px; outline:none; min-height:100px; resize:none; font-family:inherit; transition:border 0.2s;" placeholder="Nhập cảm nhận của bạn về sản phẩm này..."></textarea>
                    <span id="review-comment-error" style="color:#ef4444; font-size:12px; display:none; font-weight:600;">Vui lòng nhập ý kiến đóng góp của bạn!</span>
                </div>
            </div>
            <div style="padding:16px 24px; background:#f8fafc; border-top:1px solid #e2e8f0; display:flex; justify-content:flex-end; gap:12px;">
                <button type="button" id="btn-cancel-review" style="height:38px; padding:0 18px; border-radius:20px; font-weight:600; font-size:13px; cursor:pointer; border:1px solid #cbd5e1; background:transparent; color:#475569;">Hủy bỏ</button>
                <button type="button" id="btn-submit-review" style="height:38px; padding:0 20px; border-radius:20px; font-weight:600; font-size:13px; cursor:pointer; border:none; background:#ff5722; color:white; box-shadow:0 4px 10px rgba(255,87,34,0.2);">Gửi đánh giá</button>
            </div>
        </div>
    `;
    document.body.appendChild(modalOverlay);
    // Setup event listeners for star hover and click
    const stars = modalOverlay.querySelectorAll("#review-star-rating i");
    const label = modalOverlay.querySelector("#review-rating-label");
    const ratingLabels = [
        "Tệ",
        "Không hài lòng",
        "Bình thường",
        "Hài lòng",
        "Cực kỳ hài lòng"
    ];
    let currentRating = 5; // default 5 stars
    function updateStars(rating) {
        stars.forEach((star) => {
            const val = parseInt(star.getAttribute("data-value"));
            if (val <= rating) {
                star.style.color = "#fbbf24"; // yellow
            }
            else {
                star.style.color = "#d1d5db"; // grey
            }
        });
        if (label) {
            label.textContent = ratingLabels[rating - 1];
        }
    }
    // Initialize stars
    updateStars(5);
    stars.forEach((star) => {
        star.addEventListener("click", () => {
            currentRating = parseInt(star.getAttribute("data-value"));
            updateStars(currentRating);
        });
        star.addEventListener("mouseenter", () => {
            const hoverVal = parseInt(star.getAttribute("data-value"));
            updateStars(hoverVal);
        });
    });
    const ratingContainer = modalOverlay.querySelector("#review-star-rating");
    if (ratingContainer) {
        ratingContainer.addEventListener("mouseleave", () => {
            updateStars(currentRating);
        });
    }
    // Close buttons
    const closeBtn = modalOverlay.querySelector("#btn-close-review-modal");
    const cancelBtn = modalOverlay.querySelector("#btn-cancel-review");
    function closeModal() {
        modalOverlay.style.display = "none";
        modalOverlay.querySelector("div").style.transform = "scale(0.95)";
    }
    closeBtn.addEventListener("click", closeModal);
    cancelBtn.addEventListener("click", closeModal);
    // Submit button
    const submitBtn = modalOverlay.querySelector("#btn-submit-review");
    submitBtn.addEventListener("click", () => __awaiter(this, void 0, void 0, function* () {
        const commentInput = modalOverlay.querySelector("#review-comment");
        const errorSpan = modalOverlay.querySelector("#review-comment-error");
        const comment = commentInput.value.trim();
        if (!comment) {
            errorSpan.style.display = "block";
            return;
        }
        else {
            errorSpan.style.display = "none";
        }
        const orderId = modalOverlay.getAttribute("data-order-id") || "";
        const productId = parseInt(modalOverlay.getAttribute("data-product-id") || "0");
        const userSession = localStorage.getItem("currentUser");
        if (!userSession)
            return;
        const user = JSON.parse(userSession);
        try {
            submitBtn.disabled = true;
            submitBtn.textContent = "Đang gửi...";
            const response = yield fetch("http://localhost:5000/api/danhgia", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    userId: user.id || user.MaNguoiDung,
                    userName: user.fullName,
                    productId,
                    rating: currentRating,
                    noiDung: comment,
                    orderId
                })
            });
            const result = yield response.json();
            if (result.success) {
                const globalToast = window.toast;
                if (globalToast) {
                    globalToast.show("Gửi đánh giá sản phẩm thành công!", "success");
                }
                closeModal();
                yield showOrders();
            }
            else {
                alert(result.message || "Lỗi khi gửi đánh giá");
            }
        }
        catch (err) {
            console.error("Lỗi gửi đánh giá:", err);
            alert("Lỗi server, vui lòng thử lại sau!");
        }
        finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Gửi đánh giá";
        }
    }));
}
window.openReviewModal = function (orderId, productId, productName, productImg) {
    injectReviewModal();
    const overlay = document.getElementById("review-modal-overlay");
    if (!overlay)
        return;
    overlay.setAttribute("data-order-id", orderId);
    overlay.setAttribute("data-product-id", productId.toString());
    const img = overlay.querySelector("#review-prod-img");
    const title = overlay.querySelector("#review-prod-title");
    const comment = overlay.querySelector("#review-comment");
    const errorSpan = overlay.querySelector("#review-comment-error");
    if (img)
        img.src = productImg;
    if (title)
        title.textContent = productName;
    if (comment)
        comment.value = "";
    if (errorSpan)
        errorSpan.style.display = "none";
    overlay.style.display = "flex";
    setTimeout(() => {
        overlay.querySelector("div").style.transform = "scale(1)";
    }, 10);
};
