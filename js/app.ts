// Paddy Pet Shop - Shared App Logic (app.ts)

// 1. Interfaces
interface User {
    fullName: string;
    email: string;
    phone: string;
    password?: string;
}

interface CartItem {
    id: number;
    title: string;
    price: number;
    img: string;
    quantity: number;
}

interface OrderItem {
    id: number;
    title: string;
    price: number;
    img: string;
    quantity: number;
}

interface Order {
    id: string; // "ORD-XXXXX"
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    paymentMethod: 'cod' | 'banking';
    orderDate: string; // dd/mm/yyyy hh:mm
    items: OrderItem[];
    totalPrice: number;
    status: 'pending' | 'shipping' | 'completed' | 'cancelled';
}

// 2. Class-based Toast Notification
class ToastNotification {
    private container: HTMLDivElement;

    constructor() {
        // Create toast container if it doesn't exist
        let existingContainer = document.getElementById('toast-container') as HTMLDivElement;
        if (existingContainer) {
            this.container = existingContainer;
        } else {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.style.position = 'fixed';
            this.container.style.top = '20px';
            this.container.style.right = '20px';
            this.container.style.zIndex = '99999';
            this.container.style.display = 'flex';
            this.container.style.flexDirection = 'column';
            this.container.style.gap = '10px';
            document.body.appendChild(this.container);
        }
    }

    show(message: string, type: 'success' | 'error' | 'info' = 'success', duration: number = 3000) {
        const toast = document.createElement('div');
        toast.style.background = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
        toast.style.color = '#ffffff';
        toast.style.padding = '12px 24px';
        toast.style.borderRadius = '8px';
        toast.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
        toast.style.fontSize = '14px';
        toast.style.fontWeight = '600';
        toast.style.display = 'flex';
        toast.style.alignItems = 'center';
        toast.style.gap = '8px';
        toast.style.minWidth = '250px';
        toast.style.transform = 'translateX(120%)';
        toast.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';

        // Icon
        const icon = document.createElement('i');
        if (type === 'success') icon.className = 'fa-solid fa-circle-check';
        else if (type === 'error') icon.className = 'fa-solid fa-triangle-exclamation';
        else icon.className = 'fa-solid fa-circle-info';
        toast.appendChild(icon);

        // Text
        const textSpan = document.createElement('span');
        textSpan.innerText = message;
        toast.appendChild(textSpan);

        this.container.appendChild(toast);

        // Slide in
        setTimeout(() => {
            toast.style.transform = 'translateX(0)';
        }, 10);

        // Slide out and remove
        setTimeout(() => {
            toast.style.transform = 'translateX(120%)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, duration);
    }
}

// Global Toast instance
const toast = new ToastNotification();
(window as any).toast = toast;

// Đọc dữ liệu JSON trong localStorage, ghi log khi dữ liệu bị hỏng thay vì bỏ qua âm thầm
function readStoredJSON<T>(key: string, fallback: T): T {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
        return JSON.parse(raw) as T;
    } catch (e) {
        console.error(`Dữ liệu "${key}" trong localStorage không hợp lệ:`, e);
        return fallback;
    }
}

// 3. User Authentication State Management
function checkLoginState() {
    const userDisplay = document.getElementById('user-display-name');
    const userSession = localStorage.getItem('currentUser');
    
    if (userDisplay && userSession) {
        try {
            const userObj: User = JSON.parse(userSession);
            // Change "Đăng nhập" to user's full name
            userDisplay.textContent = userObj.fullName;
            
            // Adjust the action link to show dynamic menu (e.g. click to logout)
            const accountLink = userDisplay.closest('.action-item') as HTMLElement;
            if (accountLink) {
                accountLink.setAttribute('href', 'javascript:void(0)');
                accountLink.addEventListener('click', (e) => {
                    e.stopPropagation();
                    showAccountMenu(accountLink);
                });
            }
        } catch (e) {
            console.error("Error parsing logged-in user", e);
        }
    }
}

function showAccountMenu(anchor: HTMLElement) {
    let existingMenu = document.getElementById('account-dropdown-menu');
    if (existingMenu) {
        existingMenu.remove();
        return;
    }

    const dropdown = document.createElement('div');
    dropdown.id = 'account-dropdown-menu';
    dropdown.style.position = 'absolute';
    dropdown.style.background = '#ffffff';
    dropdown.style.border = '1px solid #e5e7eb';
    dropdown.style.borderRadius = '12px';
    dropdown.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
    dropdown.style.padding = '8px 0';
    dropdown.style.width = '200px';
    dropdown.style.zIndex = '2000';
    
    // Position below the account button
    const rect = anchor.getBoundingClientRect();
    dropdown.style.top = `${window.scrollY + rect.bottom + 8}px`;
    dropdown.style.left = `${window.scrollX + rect.left - 40}px`;

    const menuItems = [
        { icon: 'fa-solid fa-box', text: 'Đơn hàng của tôi', link: '#' },
        { icon: 'fa-solid fa-gift', text: 'Điểm thưởng', link: '#' },
        { icon: 'fa-solid fa-ticket-simple', text: 'Mã giảm giá', link: '#' },
        { icon: 'fa-solid fa-gear', text: 'Cài đặt tài khoản', link: 'taikhoan.html' }
    ];

    menuItems.forEach(item => {
        const btn = document.createElement('a');
        btn.href = item.link;
        btn.style.display = 'block';
        btn.style.padding = '10px 16px';
        btn.style.color = '#334155';
        btn.style.fontSize = '14.5px';
        btn.style.textDecoration = 'none';
        btn.style.transition = 'background 0.2s';
        btn.innerHTML = `<i class="${item.icon}" style="width: 20px; text-align: center; color: #475569; margin-right: 8px;"></i> ${item.text}`;
        btn.addEventListener('mouseover', () => btn.style.background = '#f8fafc');
        btn.addEventListener('mouseout', () => btn.style.background = 'transparent');
        dropdown.appendChild(btn);
    });

    const divider = document.createElement('div');
    divider.style.height = '1px';
    divider.style.background = '#e2e8f0';
    divider.style.margin = '4px 0';
    dropdown.appendChild(divider);

    // Logout item
    const logoutBtn = document.createElement('a');
    logoutBtn.href = '#';
    logoutBtn.style.display = 'block';
    logoutBtn.style.padding = '10px 16px';
    logoutBtn.style.color = '#ef4444';
    logoutBtn.style.fontSize = '14.5px';
    logoutBtn.style.textDecoration = 'none';
    logoutBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket" style="width: 20px; text-align: center; margin-right: 8px;"></i> Đăng xuất';
    logoutBtn.addEventListener('mouseover', () => logoutBtn.style.background = '#fef2f2');
    logoutBtn.addEventListener('mouseout', () => logoutBtn.style.background = 'transparent');
    
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('currentUser');
        toast.show("Đăng xuất thành công!", "info");
        setTimeout(() => {
            window.location.href = 'trangchu.html';
        }, 1000);
    });

    dropdown.appendChild(logoutBtn);
    document.body.appendChild(dropdown);

    // Close on click outside
    document.addEventListener('click', function closeMenu(event) {
        if (!anchor.contains(event.target as Node) && !dropdown.contains(event.target as Node)) {
            dropdown.remove();
            document.removeEventListener('click', closeMenu);
        }
    });
}

// 4. Shared Dynamic Cart Management
function initializeCart() {
    let cart: CartItem[] = [];
    const cartData = localStorage.getItem('cart');
    
    if (cartData) {
        cart = readStoredJSON<CartItem[]>('cart', []);
    } else {
        // Seed standard initial cart items
        cart = [
            {
                id: 101,
                title: "Thức Ăn Hạt Cho Chó Con Pedigree",
                price: 115000,
                img: "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500&auto=format&fit=crop&q=80",
                quantity: 1
            },
            {
                id: 205,
                title: "Nhà Vệ Sinh Cho Mèo Makar",
                price: 320000,
                img: "img/Chuột Bông Cho Mèo Me-o.jpg",
                quantity: 1
            },
            {
                id: 105,
                title: "Sữa Bột Cho Chó Mèo Bio Milk",
                price: 35000,
                img: "img/Whiskas Cá Ngừ.jpg",
                quantity: 1
            }
        ];
        localStorage.setItem('cart', JSON.stringify(cart));
    }
    updateCartUI(cart);
}

function updateCartUI(cart: CartItem[]) {
    const cartBadge = document.getElementById('cart-badge-count');
    const cartPrice = document.getElementById('cart-badge-price');
    
    if (!cartBadge || !cartPrice) return;
    
    const totalCount = cart.reduce((total, item) => total + item.quantity, 0);
    const totalPrice = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    
    if (totalCount === 0) {
        cartBadge.style.display = 'none';
    } else {
        cartBadge.style.display = ''; // Restore default CSS display
        cartBadge.textContent = totalCount.toString();
    }
    cartPrice.textContent = formatCurrency(totalPrice);
}

function addToCart(item: { id: number; title: string; price: number; img: string }, qty: number = 1) {
    const cart: CartItem[] = readStoredJSON<CartItem[]>('cart', []);
    
    const existingIndex = cart.findIndex(c => c.id === item.id);
    if (existingIndex > -1) {
        cart[existingIndex].quantity += qty;
    } else {
        cart.push({
            id: item.id,
            title: item.title,
            price: item.price,
            img: item.img,
            quantity: qty
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI(cart);
    
    // Also re-render cart drawer if it is open
    renderCartDrawerList();
    
    toast.show(`Đã thêm "${item.title}" vào giỏ hàng thành công!`, "success");
}

// 5. Utility Functions
function formatCurrency(num: number): string {
    return num.toLocaleString('vi-VN') + '₫';
}

// Expose functions globally to window
(window as any).formatCurrency = formatCurrency;
(window as any).addToCart = addToCart;
(window as any).initializeCart = initializeCart;
(window as any).updateCartUI = updateCartUI;

// 6. Dynamic Cart Drawer & Checkout UI Injection
function setupCartDrawerUI() {
    // 1. Inject In-Page CSS for Drawer & Modals
    const styleEl = document.createElement('style');
    styleEl.innerHTML = `
        /* Drawer styles */
        .cart-drawer-overlay {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(15, 23, 42, 0.6);
            backdrop-filter: blur(4px);
            z-index: 9998;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s ease;
        }
        .cart-drawer-overlay.active {
            opacity: 1;
            pointer-events: auto;
        }
        .cart-drawer {
            position: fixed;
            top: 0; right: -420px;
            width: 400px;
            max-width: 100%;
            height: 100vh;
            background: #ffffff;
            box-shadow: -8px 0 24px rgba(0,0,0,0.1);
            z-index: 9999;
            transition: right 0.3s cubic-bezier(0.16, 1, 0.3, 1);
            display: flex;
            flex-direction: column;
            font-family: 'Inter', sans-serif;
        }
        .cart-drawer.active {
            right: 0;
        }
        .drawer-header {
            padding: 20px;
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .drawer-header h3 {
            font-family: 'Outfit', sans-serif;
            font-size: 18px;
            font-weight: 700;
            color: #0f172a;
            margin: 0;
        }
        .btn-drawer-close {
            background: transparent;
            border: none;
            font-size: 20px;
            color: #64748b;
            cursor: pointer;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }
        .btn-drawer-close:hover {
            background: #f1f5f9;
            color: #0f172a;
        }
        .drawer-body {
            flex-grow: 1;
            overflow-y: auto;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 15px;
        }
        .cart-empty-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 60%;
            color: #64748b;
            text-align: center;
        }
        .cart-empty-state i {
            font-size: 48px;
            color: #cbd5e1;
            margin-bottom: 12px;
        }
        .drawer-item {
            display: flex;
            gap: 12px;
            padding-bottom: 15px;
            border-bottom: 1px solid #f1f5f9;
            align-items: center;
        }
        .drawer-item img {
            width: 60px;
            height: 60px;
            object-fit: contain;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            background: #fff;
            padding: 2px;
        }
        .drawer-item-info {
            flex-grow: 1;
        }
        .drawer-item-title {
            font-size: 13.5px;
            font-weight: 600;
            color: #0f172a;
            margin-bottom: 4px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }
        .drawer-item-price {
            font-size: 13.5px;
            font-weight: 700;
            color: #ef4444;
        }
        .drawer-item-qty {
            display: flex;
            align-items: center;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            width: fit-content;
            margin-top: 8px;
            height: 28px;
        }
        .drawer-item-qty button {
            background: transparent;
            border: none;
            width: 26px;
            height: 100%;
            cursor: pointer;
            font-weight: 700;
            font-size: 12px;
            color: #475569;
        }
        .drawer-item-qty button:hover {
            background: #f1f5f9;
        }
        .drawer-item-qty span {
            width: 30px;
            text-align: center;
            font-size: 12.5px;
            font-weight: 600;
        }
        .btn-drawer-remove {
            color: #94a3b8;
            background: transparent;
            border: none;
            cursor: pointer;
            font-size: 15px;
            padding: 8px;
            border-radius: 6px;
            transition: all 0.2s;
        }
        .btn-drawer-remove:hover {
            color: #ef4444;
            background: #fef2f2;
        }
        .drawer-footer {
            padding: 20px;
            border-top: 1px solid #e2e8f0;
            background: #f8fafc;
        }
        .drawer-total-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        .drawer-total-row span:first-child {
            font-weight: 600;
            color: #475569;
            font-size: 14.5px;
        }
        .drawer-total-row span:last-child {
            font-weight: 800;
            color: #ef4444;
            font-size: 18px;
        }
        .btn-drawer-checkout {
            display: block;
            width: 100%;
            height: 44px;
            background: #1e3a8a;
            color: white;
            border: none;
            border-radius: 8px;
            font-weight: 700;
            font-size: 14.5px;
            cursor: pointer;
            transition: all 0.2s;
            text-align: center;
            line-height: 44px;
            text-decoration: none;
            box-shadow: 0 4px 10px rgba(30, 58, 138, 0.2);
        }
        .btn-drawer-checkout:hover {
            background: #2563eb;
            box-shadow: 0 6px 14px rgba(37, 99, 235, 0.3);
        }

        /* Checkout Modal styles */
        .checkout-modal-overlay {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(15, 23, 42, 0.6);
            backdrop-filter: blur(4px);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s ease;
            font-family: 'Inter', sans-serif;
        }
        .checkout-modal-overlay.active {
            opacity: 1;
            pointer-events: auto;
        }
        .checkout-modal-container {
            background: #ffffff;
            width: 100%;
            max-width: 550px;
            border-radius: 12px;
            box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
            overflow: hidden;
            transform: scale(0.95);
            transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .checkout-modal-overlay.active .checkout-modal-container {
            transform: scale(1);
        }
        .checkout-modal-header {
            padding: 16px 24px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .checkout-modal-header h3 {
            font-family: 'Outfit', sans-serif;
            font-size: 18px;
            font-weight: 700;
            color: #0f172a;
            margin: 0;
        }
        .checkout-modal-body {
            padding: 24px;
            max-height: calc(100vh - 180px);
            overflow-y: auto;
        }
        .checkout-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-bottom: 15px;
        }
        .checkout-label {
            font-size: 13px;
            font-weight: 700;
            color: #334155;
        }
        .checkout-label span {
            color: #ef4444;
        }
        .checkout-input {
            height: 40px;
            padding: 0 12px;
            border: 1.5px solid #cbd5e1;
            border-radius: 8px;
            font-size: 13.5px;
            outline: none;
            transition: border 0.2s;
        }
        .checkout-input:focus {
            border-color: #2563eb;
        }
        .checkout-textarea {
            padding: 10px 12px;
            border: 1.5px solid #cbd5e1;
            border-radius: 8px;
            font-size: 13.5px;
            outline: none;
            min-height: 70px;
            resize: vertical;
            transition: border 0.2s;
        }
        .checkout-textarea:focus {
            border-color: #2563eb;
        }
        .checkout-select {
            height: 40px;
            padding: 0 12px;
            border: 1.5px solid #cbd5e1;
            border-radius: 8px;
            font-size: 13.5px;
            background-color: white;
            cursor: pointer;
        }
        .checkout-error {
            color: #ef4444;
            font-size: 11.5px;
            font-weight: 600;
            display: none;
        }
        .checkout-modal-footer {
            padding: 16px 24px;
            background: #f8fafc;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: flex-end;
            gap: 12px;
        }
        .checkout-btn {
            height: 40px;
            padding: 0 18px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 13.5px;
            cursor: pointer;
            border: none;
            transition: all 0.2s;
        }
        .checkout-btn-cancel {
            background: #cbd5e1;
            color: #334155;
        }
        .checkout-btn-cancel:hover {
            background: #94a3b8;
        }
        .checkout-btn-submit {
            background: #10b981;
            color: white;
            box-shadow: 0 4px 10px rgba(16, 185, 129, 0.2);
        }
        .checkout-btn-submit:hover {
            background: #059669;
        }
        .checkout-summary-box {
            background: #eff6ff;
            border: 1px dashed #2563eb;
            border-radius: 8px;
            padding: 12px 15px;
            margin-bottom: 20px;
        }
        .checkout-summary-row {
            display: flex;
            justify-content: space-between;
            font-size: 13px;
            font-weight: 600;
            color: #1e3a8a;
            margin-bottom: 6px;
        }
        .checkout-summary-row:last-child {
            margin-bottom: 0;
            font-size: 14.5px;
            font-weight: 800;
            color: #ef4444;
        }
    `;
    document.head.appendChild(styleEl);

    // 2. Inject HTML Overlay & Drawer Structure
    const overlay = document.createElement('div');
    overlay.className = 'cart-drawer-overlay';
    overlay.id = 'cart-drawer-overlay';
    document.body.appendChild(overlay);

    const drawer = document.createElement('div');
    drawer.className = 'cart-drawer';
    drawer.id = 'cart-drawer';
    drawer.innerHTML = `
        <div class="drawer-header">
            <h3>GIỎ HÀNG CỦA BẠN</h3>
            <button type="button" class="btn-drawer-close" id="btn-close-cart-drawer"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="drawer-body" id="cart-drawer-body">
            <!-- Dynamic Cart Items Injected Here -->
        </div>
        <div class="drawer-footer" id="cart-drawer-footer" style="display: none;">
            <div class="drawer-total-row">
                <span>Tổng tiền hàng:</span>
                <span id="cart-drawer-total">0₫</span>
            </div>
            <button class="btn-drawer-checkout" id="btn-cart-drawer-checkout">TIẾN HÀNH THANH TOÁN</button>
        </div>
    `;
    document.body.appendChild(drawer);

    // 3. Inject HTML Checkout Modal Structure
    const checkoutOverlay = document.createElement('div');
    checkoutOverlay.className = 'checkout-modal-overlay';
    checkoutOverlay.id = 'checkout-modal-overlay';
    checkoutOverlay.innerHTML = `
        <div class="checkout-modal-container">
            <div class="checkout-modal-header">
                <h3>XÁC NHẬN THANH TOÁN ĐƠN HÀNG</h3>
                <button type="button" class="btn-drawer-close" id="btn-close-checkout-modal"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="checkout-form-front">
                <div class="checkout-modal-body">
                    <div class="checkout-summary-box">
                        <div class="checkout-summary-row">
                            <span>Tổng số mặt hàng:</span>
                            <span id="chk-summary-count">0</span>
                        </div>
                        <div class="checkout-summary-row">
                            <span>Thành tiền thanh toán:</span>
                            <span id="chk-summary-total">0₫</span>
                        </div>
                    </div>
                    
                    <div class="checkout-group">
                        <label class="checkout-label">Họ và tên người nhận <span>*</span></label>
                        <input type="text" class="checkout-input" id="chk-name" placeholder="Nhập tên người nhận hàng...">
                        <span class="checkout-error" id="err-chk-name">Họ tên không được bỏ trống!</span>
                    </div>

                    <div class="checkout-group">
                        <label class="checkout-label">Số điện thoại liên hệ <span>*</span></label>
                        <input type="text" class="checkout-input" id="chk-phone" placeholder="Nhập số điện thoại...">
                        <span class="checkout-error" id="err-chk-phone">Số điện thoại không hợp lệ!</span>
                    </div>

                    <div class="checkout-group">
                        <label class="checkout-label">Địa chỉ Email nhận hóa đơn <span>*</span></label>
                        <input type="email" class="checkout-input" id="chk-email" placeholder="name@example.com...">
                        <span class="checkout-error" id="err-chk-email">Email không hợp lệ!</span>
                    </div>

                    <div class="checkout-group">
                        <label class="checkout-label">Địa chỉ nhận hàng chi tiết <span>*</span></label>
                        <textarea class="checkout-textarea" id="chk-address" placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."></textarea>
                        <span class="checkout-error" id="err-chk-address">Vui lòng nhập địa chỉ nhận hàng cụ thể!</span>
                    </div>

                    <div class="checkout-group">
                        <label class="checkout-label">Phương thức thanh toán</label>
                        <select class="checkout-select" id="chk-payment">
                            <option value="cod">Thanh toán khi nhận hàng (COD)</option>
                            <option value="banking">Chuyển khoản Ngân hàng (Ví/ATM)</option>
                        </select>
                    </div>
                </div>
                <div class="checkout-modal-footer">
                    <button type="button" class="checkout-btn checkout-btn-cancel" id="btn-cancel-checkout">Hủy Bỏ</button>
                    <button type="submit" class="checkout-btn checkout-btn-submit">XÁC NHẬN ĐẶT HÀNG</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(checkoutOverlay);

    // 4. Setup Event Listeners
    const cartBtn = (document.getElementById('cart-btn') || document.getElementById('cart-badge-count')?.closest('.action-item')) as HTMLElement | null;
    const closeDrawerBtn = document.getElementById('btn-close-cart-drawer');
    const checkoutBtn = document.getElementById('btn-cart-drawer-checkout');
    const closeCheckoutBtn = document.getElementById('btn-close-checkout-modal');
    const cancelCheckoutBtn = document.getElementById('btn-cancel-checkout');
    const checkoutForm = document.getElementById('checkout-form-front') as HTMLFormElement;

    // Toggle Drawer
    if (cartBtn) {
        cartBtn.style.cursor = 'pointer';
        cartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleCartDrawer(true);
        });
    }

    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', () => toggleCartDrawer(false));
    if (overlay) overlay.addEventListener('click', () => toggleCartDrawer(false));

    // Open Checkout Modal
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            toggleCartDrawer(false);
            openCheckoutModal();
        });
    }

    if (closeCheckoutBtn) closeCheckoutBtn.addEventListener('click', () => toggleCheckoutModal(false));
    if (cancelCheckoutBtn) cancelCheckoutBtn.addEventListener('click', () => toggleCheckoutModal(false));

    // Handle Form Submit
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (validateCheckoutForm()) {
                submitCheckoutForm().catch(err => {
                    console.error("Lỗi khi xử lý đặt hàng:", err);
                    toast.show("Đặt hàng thất bại, vui lòng thử lại!", "error");
                });
            }
        });
    }
}

function toggleCartDrawer(isOpen: boolean) {
    const overlay = document.getElementById('cart-drawer-overlay');
    const drawer = document.getElementById('cart-drawer');
    
    if (!overlay || !drawer) return;

    if (isOpen) {
        renderCartDrawerList();
        overlay.classList.add('active');
        drawer.classList.add('active');
    } else {
        overlay.classList.remove('active');
        drawer.classList.remove('active');
    }
}

function toggleCheckoutModal(isOpen: boolean) {
    const overlay = document.getElementById('checkout-modal-overlay');
    if (!overlay) return;

    if (isOpen) {
        overlay.classList.add('active');
    } else {
        overlay.classList.remove('active');
    }
}

function renderCartDrawerList() {
    const body = document.getElementById('cart-drawer-body');
    const footer = document.getElementById('cart-drawer-footer');
    const totalEl = document.getElementById('cart-drawer-total');
    
    if (!body || !footer || !totalEl) return;
    
    body.innerHTML = '';

    const cart: CartItem[] = readStoredJSON<CartItem[]>('cart', []);

    if (cart.length === 0) {
        body.innerHTML = `
            <div class="cart-empty-state">
                <i class="fa-solid fa-cart-flatbed-empty"></i>
                <p>Giỏ hàng của bạn đang trống rỗng!</p>
                <a href="trangchu.html" class="btn-drawer-close" style="background:#eff6ff; color:#2563eb; width:auto; padding:8px 16px; border-radius:6px; margin-top:15px; font-weight:600; text-decoration:none;">Mua sắm ngay</a>
            </div>
        `;
        footer.style.display = 'none';
        return;
    }

    footer.style.display = 'block';

    let grandTotal = 0;
    cart.forEach(item => {
        grandTotal += item.price * item.quantity;
        const div = document.createElement('div');
        div.className = 'drawer-item';
        div.innerHTML = `
            <img src="${item.img}" alt="${item.title}">
            <div class="drawer-item-info">
                <div class="drawer-item-title" title="${item.title}">${item.title}</div>
                <div class="drawer-item-price">${formatCurrency(item.price)}</div>
                <div class="drawer-item-qty">
                    <button type="button" onclick="changeDrawerQty(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button type="button" onclick="changeDrawerQty(${item.id}, 1)">+</button>
                </div>
            </div>
            <button type="button" class="btn-drawer-remove" onclick="removeDrawerItem(${item.id})" title="Xóa khỏi giỏ"><i class="fa-solid fa-trash-can"></i></button>
        `;
        body.appendChild(div);
    });

    totalEl.textContent = formatCurrency(grandTotal);
}

// Global actions for Cart Items in Drawer
(window as any).changeDrawerQty = function(id: number, delta: number) {
    if (!localStorage.getItem('cart')) return;
    try {
        const cart: CartItem[] = readStoredJSON<CartItem[]>('cart', []);
        const idx = cart.findIndex(c => c.id === id);
        if (idx > -1) {
            cart[idx].quantity += delta;
            if (cart[idx].quantity <= 0) {
                cart.splice(idx, 1);
            }
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartUI(cart);
            renderCartDrawerList();
        }
    } catch(e) {
        console.error("Lỗi cập nhật số lượng trong giỏ hàng:", e);
        toast.show("Không thể cập nhật giỏ hàng, vui lòng thử lại!", "error");
    }
};

(window as any).removeDrawerItem = function(id: number) {
    if (!localStorage.getItem('cart')) return;
    try {
        const cart: CartItem[] = readStoredJSON<CartItem[]>('cart', []).filter(c => c.id !== id);
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartUI(cart);
        renderCartDrawerList();
        toast.show("Đã xóa mặt hàng khỏi giỏ hàng", "info");
    } catch(e) {
        console.error("Lỗi xóa mặt hàng khỏi giỏ hàng:", e);
        toast.show("Không thể xóa mặt hàng, vui lòng thử lại!", "error");
    }
};

function openCheckoutModal() {
    const cart: CartItem[] = readStoredJSON<CartItem[]>('cart', []);
    if (cart.length === 0) {
        toast.show("Giỏ hàng của bạn đang trống!", "error");
        return;
    }

    // Prefill info if user is logged in
    const userObj = readStoredJSON<User | null>('currentUser', null);
    if (userObj) {
        (document.getElementById('chk-name') as HTMLInputElement).value = userObj.fullName || '';
        (document.getElementById('chk-phone') as HTMLInputElement).value = userObj.phone || '';
        (document.getElementById('chk-email') as HTMLInputElement).value = userObj.email || '';
    }

    const totalCount = cart.reduce((tot, c) => tot + c.quantity, 0);
    const totalPay = cart.reduce((tot, c) => tot + (c.price * c.quantity), 0);

    const countEl = document.getElementById('chk-summary-count');
    const payEl = document.getElementById('chk-summary-total');
    if (countEl) countEl.textContent = totalCount.toString();
    if (payEl) payEl.textContent = formatCurrency(totalPay);

    // Reset error text
    const errs = document.querySelectorAll('.checkout-error');
    errs.forEach(er => (er as HTMLElement).style.display = 'none');

    toggleCheckoutModal(true);
}

function validateCheckoutForm(): boolean {
    let isValid = true;
    const name = (document.getElementById('chk-name') as HTMLInputElement).value.trim();
    const phone = (document.getElementById('chk-phone') as HTMLInputElement).value.trim();
    const email = (document.getElementById('chk-email') as HTMLInputElement).value.trim();
    const address = (document.getElementById('chk-address') as HTMLTextAreaElement).value.trim();

    // Reset errors
    const errs = document.querySelectorAll('.checkout-error');
    errs.forEach(er => (er as HTMLElement).style.display = 'none');

    if (!name) {
        (document.getElementById('err-chk-name') as HTMLElement).style.display = 'block';
        isValid = false;
    }

    const phoneRegex = /^(03|05|07|08|09)\d{8}$/;
    if (!phone || !phoneRegex.test(phone)) {
        (document.getElementById('err-chk-phone') as HTMLElement).style.display = 'block';
        isValid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        (document.getElementById('err-chk-email') as HTMLElement).style.display = 'block';
        isValid = false;
    }

    if (!address) {
        (document.getElementById('err-chk-address') as HTMLElement).style.display = 'block';
        isValid = false;
    }

    return isValid;
}

async function submitCheckoutForm() {
    const name = (document.getElementById('chk-name') as HTMLInputElement).value.trim();
    const phone = (document.getElementById('chk-phone') as HTMLInputElement).value.trim();
    const email = (document.getElementById('chk-email') as HTMLInputElement).value.trim();
    const address = (document.getElementById('chk-address') as HTMLTextAreaElement).value.trim();
    const payment = (document.getElementById('chk-payment') as HTMLSelectElement).value as 'cod' | 'banking';

    const cart: CartItem[] = readStoredJSON<CartItem[]>('cart', []);
    if (cart.length === 0) {
        toast.show("Giỏ hàng của bạn đang trống!", "error");
        return;
    }

    const totalPrice = cart.reduce((tot, c) => tot + (c.price * c.quantity), 0);

    // Format current date
    const now = new Date();
    const pad = (n: number) => n < 10 ? '0' + n : n;
    const dateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

    // Create Order object
    const randId = Math.floor(10000 + Math.random() * 90000);
    const newOrder: Order = {
        id: `ORD-${randId}`,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        shippingAddress: address,
        paymentMethod: payment,
        orderDate: dateStr,
        items: cart,
        totalPrice: totalPrice,
        status: 'pending'
    };

    // Get current logged-in user id
    const userObj = readStoredJSON<any>('currentUser', null);
    const userId = (userObj && (userObj.id || userObj.MaNguoiDung)) || "guest";

    // Save to MongoDB
    const backendItems = cart.map(c => ({
        id: c.id,
        ten: c.title,
        gia: c.price,
        soLuong: c.quantity,
        hinhAnh: c.img
    }));

    const submitBtn = document.querySelector('#checkout-form-front button[type="submit"]') as HTMLButtonElement | null;
    if (submitBtn) submitBtn.disabled = true;

    try {
        const response = await fetch("http://localhost:5000/api/donhang", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                userId,
                sanPham: backendItems,
                tongTien: totalPrice,
                diaChi: address,
                soDienThoai: phone,
                phuongThucThanhToan: payment === "cod" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản Ngân hàng (Ví/ATM)",
                trangThai: "Đang xử lý"
            })
        });

        const data = await response.json().catch(() => null);

        if (!response.ok || !data || !data.success) {
            const message = (data && data.message) || `Máy chủ trả về lỗi ${response.status}`;
            console.error("Không lưu được đơn hàng:", message);
            toast.show(`Đặt hàng thất bại: ${message}`, "error", 5000);
            return;
        }

        // Chỉ lưu lịch sử và xóa giỏ hàng khi backend đã ghi nhận đơn hàng
        const orders: Order[] = readStoredJSON<Order[]>('orders', []);
        orders.unshift(newOrder);
        localStorage.setItem('orders', JSON.stringify(orders));

        localStorage.removeItem('cart');
        updateCartUI([]);
        toggleCheckoutModal(false);

        toast.show("Đặt hàng thành công! Đơn hàng đang được xử lý.", "success", 4000);
    } catch (err) {
        console.error("Lỗi khi lưu đơn hàng:", err);
        toast.show("Không thể kết nối máy chủ, đơn hàng chưa được đặt. Giỏ hàng của bạn vẫn được giữ lại!", "error", 5000);
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}

// 7. Initialize on DOM ready
document.addEventListener("DOMContentLoaded", () => {
    checkLoginState();
    initializeCart();
    setupCartDrawerUI();
});
