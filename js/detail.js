"use strict";
// Paddy Pet Shop - Product Detail Logic (detail.ts)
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
function getGlobalData() {
    return window;
}
document.addEventListener('DOMContentLoaded', () => __awaiter(void 0, void 0, void 0, function* () {
    // 1. Parse URL Parameter
    const urlParams = new URLSearchParams(window.location.search);
    const productId = Number(urlParams.get('id'));
    if (!productId) {
        showErrorPage("Mã sản phẩm không hợp lệ!");
        return;
    }
    // 2. Fetch Product from backend API
    let db = [];
    try {
        const response = yield fetch('http://localhost:5000/api/sanpham');
        if (!response.ok) {
            throw new Error(`Máy chủ trả về lỗi ${response.status}`);
        }
        const result = yield response.json();
        if (!result.success) {
            throw new Error(result.message || 'Không tải được danh sách sản phẩm');
        }
        db = result.data;
        getGlobalData().PRODUCT_DB = db; // Lưu lại global state
    }
    catch (err) {
        console.error("Lỗi khi gọi API sản phẩm:", err);
        showErrorPage("Không thể tải thông tin sản phẩm từ máy chủ. Vui lòng thử lại sau!");
        return;
    }
    const product = db.find(p => p.id === productId);
    if (!product) {
        showErrorPage("Sản phẩm này không tồn tại hoặc đã bị gỡ bỏ khỏi hệ thống!");
        return;
    }
    // 3. Populate product details to UI
    populateProductDetails(product);
    // 4. Setup quantity controls
    setupQuantitySelector(product);
    // 5. Setup Action Buttons (Cart & Buy)
    setupActionButtons(product);
    // 6. Setup Tab navigation
    setupTabSwitcher();
    // 7. Load related products
    renderRelatedProducts(product, db);
}));
// Helper to render error state
function showErrorPage(message) {
    const mainContainer = document.querySelector('.container');
    if (mainContainer) {
        mainContainer.innerHTML = `
            <div style="text-align: center; padding: 100px 20px; background: #ffffff; border-radius: 12px; margin: 40px 0; border: 1px solid #e5e7eb; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 64px; color: #ef4444; margin-bottom: 20px;"></i>
                <h2 style="font-size: 24px; font-weight: 800; color: #111827; margin-bottom: 12px;">Không tìm thấy sản phẩm</h2>
                <p style="color: #6b7280; font-size: 16px; margin-bottom: 30px; max-width: 500px; margin-left: auto; margin-right: auto;">${message}</p>
                <a href="trangchu.html" class="btn btn-primary" style="display: inline-flex; height: 48px; padding: 0 24px; align-items: center; justify-content: center; font-weight: bold; background: #1e3a8a; border-radius: 8px; color: white;">
                    <i class="fa-solid fa-arrow-left" style="margin-right: 8px;"></i> Quay về trang chủ
                </a>
            </div>
        `;
    }
}
// Populating DOM elements
function populateProductDetails(p) {
    // Page Title
    document.title = `${p.title} - Paddy.vn`;
    // Breadcrumb
    const categoryBreadcrumb = document.getElementById('breadcrumb-category');
    const titleBreadcrumb = document.getElementById('breadcrumb-title');
    if (categoryBreadcrumb) {
        categoryBreadcrumb.textContent = p.category === 'dog' ? 'Sản Phẩm Cho Chó' : 'Sản Phẩm Cho Mèo';
        categoryBreadcrumb.href = p.category === 'dog' ? 'sanphamcho.html' : 'sanphammeo.html';
    }
    if (titleBreadcrumb) {
        titleBreadcrumb.textContent = p.title;
    }
    // Main Image
    const mainImg = document.getElementById('detail-main-img');
    if (mainImg) {
        mainImg.src = p.img;
        mainImg.alt = p.title;
    }
    // Sale Badge
    const saleBadge = document.getElementById('detail-sale-badge');
    if (saleBadge) {
        if (p.tagSale) {
            saleBadge.textContent = p.tagSale;
            saleBadge.style.display = 'block';
        }
        else {
            saleBadge.style.display = 'none';
        }
    }
    // Brand & Title
    const brandSpan = document.getElementById('detail-brand');
    const titleH1 = document.getElementById('detail-title');
    if (brandSpan)
        brandSpan.textContent = p.brand;
    if (titleH1)
        titleH1.textContent = p.title;
    // Stars
    const starsDiv = document.getElementById('detail-rating-stars');
    if (starsDiv) {
        starsDiv.innerHTML = '';
        const fullStars = Math.floor(p.rating);
        const hasHalf = p.rating % 1 !== 0;
        for (let i = 0; i < 5; i++) {
            const star = document.createElement('i');
            if (i < fullStars) {
                star.className = 'fa-solid fa-star';
            }
            else if (i === fullStars && hasHalf) {
                star.className = 'fa-solid fa-star-half-stroke';
            }
            else {
                star.className = 'fa-regular fa-star';
            }
            starsDiv.appendChild(star);
        }
    }
    // Reviews & Sold
    const reviewsSpan = document.getElementById('detail-reviews-count');
    const soldSpan = document.getElementById('detail-sold-count');
    if (reviewsSpan) {
        // Generate pseudo reviews count based on ID
        reviewsSpan.textContent = `${(p.id * 7) % 89 + 12} đánh giá`;
    }
    if (soldSpan) {
        soldSpan.textContent = `Đã bán ${p.sold >= 1000 ? (p.sold / 1000).toFixed(1) + 'k' : p.sold}`;
    }
    // Pricing
    const currentPriceSpan = document.getElementById('detail-price-current');
    const oldPriceSpan = document.getElementById('detail-price-old');
    if (currentPriceSpan) {
        currentPriceSpan.textContent = getGlobalData().formatCurrency(p.price);
    }
    if (oldPriceSpan) {
        if (p.oldPrice) {
            oldPriceSpan.textContent = getGlobalData().formatCurrency(p.oldPrice);
            oldPriceSpan.style.display = 'inline';
        }
        else {
            oldPriceSpan.style.display = 'none';
        }
    }
    // Attributes value
    const categoryVal = document.getElementById('detail-category-val');
    const typeVal = document.getElementById('detail-type-val');
    if (categoryVal) {
        categoryVal.textContent = p.category === 'dog' ? 'Chó cưng' : 'Mèo cưng';
    }
    if (typeVal) {
        let typeText = '';
        switch (p.type) {
            case 'food':
                typeText = 'Thức ăn dinh dưỡng';
                break;
            case 'accessory':
                typeText = 'Phụ kiện & Mỹ phẩm';
                break;
            case 'toy':
                typeText = 'Đồ chơi & Gặm sạch răng';
                break;
            case 'litter':
                typeText = 'Cát vệ sinh';
                break;
            default: typeText = p.type;
        }
        typeVal.textContent = typeText;
    }
    // Populate Tab Description content slightly dynamically
    const dynamicDesc1 = document.getElementById('dynamic-desc-1');
    if (dynamicDesc1) {
        dynamicDesc1.textContent = `${p.title} là dòng sản phẩm cao cấp, chính hãng của thương hiệu ${p.brand}, được sản xuất theo công thức khoa học chuyên biệt nhằm đáp ứng hoàn hảo nhu cầu chăm sóc sức khỏe tối ưu cho các chú thú cưng nhà bạn.`;
    }
}
// Handle quantity controls
function setupQuantitySelector(p) {
    const btnMinus = document.getElementById('btn-qty-minus');
    const btnPlus = document.getElementById('btn-qty-plus');
    const input = document.getElementById('qty-input');
    if (!btnMinus || !btnPlus || !input)
        return;
    btnMinus.addEventListener('click', () => {
        let val = Number(input.value);
        if (val > 1) {
            val -= 1;
            input.value = val.toString();
        }
    });
    btnPlus.addEventListener('click', () => {
        let val = Number(input.value);
        val += 1;
        input.value = val.toString();
    });
}
// Action button functionality
function setupActionButtons(p) {
    const btnAddCart = document.getElementById('btn-add-to-cart');
    const btnBuyNow = document.getElementById('btn-buy-now');
    const input = document.getElementById('qty-input');
    if (!btnAddCart || !btnBuyNow || !input)
        return;
    btnAddCart.addEventListener('click', () => {
        const qty = Number(input.value) || 1;
        getGlobalData().addToCart({
            id: p.id,
            title: p.title,
            price: p.price,
            img: p.img
        }, qty);
    });
    btnBuyNow.addEventListener('click', () => {
        const qty = Number(input.value) || 1;
        // Add to cart first
        getGlobalData().addToCart({
            id: p.id,
            title: p.title,
            price: p.price,
            img: p.img
        }, qty);
        // Pseudo direct checkout redirect / popup
        setTimeout(() => {
            getGlobalData().toast.show("Đang chuẩn bị đơn hàng và chuyển hướng thanh toán...", "info");
        }, 1000);
    });
}
// Switch tabs
function setupTabSwitcher() {
    const triggers = document.querySelectorAll('.tab-trigger');
    const panels = document.querySelectorAll('.tab-panel');
    triggers.forEach(trigger => {
        trigger.addEventListener('click', () => {
            triggers.forEach(t => t.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            trigger.classList.add('active');
            const targetId = trigger.getAttribute('data-tab');
            if (targetId) {
                const targetPanel = document.getElementById(targetId);
                if (targetPanel) {
                    targetPanel.classList.add('active');
                }
            }
        });
    });
}
// Render dynamic related products
function renderRelatedProducts(currentProduct, db) {
    const grid = document.getElementById('related-products-grid');
    if (!grid)
        return;
    grid.innerHTML = '';
    // Filter same category, exclude current, take up to 4
    const related = db
        .filter(p => p.category === currentProduct.category && p.id !== currentProduct.id)
        .slice(0, 4);
    if (related.length === 0) {
        // Fallback to any products
        const fallback = db.filter(p => p.id !== currentProduct.id).slice(0, 4);
        fallback.forEach(p => {
            grid.appendChild(getGlobalData().createProductCard(p));
        });
        return;
    }
    related.forEach(p => {
        grid.appendChild(getGlobalData().createProductCard(p));
    });
}
