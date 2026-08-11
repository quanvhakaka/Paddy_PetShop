// Paddy Pet Shop - Product Catalog Logic (products.ts)

// Helper to access global functions from app.ts
function getGlobalCart() {
    return (window as any);
}

// 1. Interface definitions
interface Product {
    id: number;
    title: string;
    brand: string;
    price: number;
    oldPrice?: number;
    img: string;
    rating: number;
    sold: number;
    category: 'dog' | 'cat';
    type: string;
    tagSale?: string;
}

// 2. Default Seed Product Database
const DEFAULT_PRODUCTS: Product[] = [
    // --- DOG PRODUCTS ---
    {
        id: 101,
        title: "Thức Ăn Hạt Cho Chó Con Pedigree Vị Gà, Trứng & Sữa",
        brand: "Pedigree",
        price: 115000,
        oldPrice: 145000,
        img: "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=500&auto=format&fit=crop&q=80",
        rating: 4,
        sold: 420,
        category: 'dog',
        type: 'food',
        tagSale: "-20%"
    },
    {
        id: 102,
        title: "Xương Gặm Sạch Răng Cho Chó Orgo Vị Bò Hộp 90g",
        brand: "Orgo",
        price: 45000,
        oldPrice: 60000,
        img: "img/Whiskas Cá Hồi.jpg",
        rating: 4.5,
        sold: 2300,
        category: 'dog',
        type: 'toy',
        tagSale: "-25%"
    },
    {
        id: 103,
        title: "Dây Dắt Chó Tự Cuốn Chiều Dài 3m Hộp Nhựa ABS OEM",
        brand: "OEM",
        price: 99000,
        oldPrice: 130000,
        img: "img/Whiskas Cá Ngừ.jpg",
        rating: 4,
        sold: 340,
        category: 'dog',
        type: 'accessory',
        tagSale: "-23%"
    },
    {
        id: 104,
        title: "Sữa Tắm Chó Mèo SOS Màu Xanh Dương Chuyên Dụng 530ml",
        brand: "SOS",
        price: 89000,
        oldPrice: 99000,
        img: "img/Pedigree Adult Beef.jpg",
        rating: 5,
        sold: 1100,
        category: 'dog',
        type: 'accessory',
        tagSale: "-10%"
    },
    {
        id: 105,
        title: "Sữa Bột Tiệt Trùng Cho Chó Mèo Bio Milk For Pet 100g",
        brand: "Bio Pharmachemie",
        price: 35000,
        oldPrice: 45000,
        img: "img/Pedigree Puppy.jpg",
        rating: 5,
        sold: 5100,
        category: 'dog',
        type: 'food',
        tagSale: "-22%"
    },
    {
        id: 106,
        title: "Balo Phi Hành Gia Vận Chuyển Chó Mèo Nhựa Trong Suốt",
        brand: "OEM",
        price: 180000,
        oldPrice: 220000,
        img: "img/Royal Canin Mini Adult.jpg",
        rating: 5,
        sold: 890,
        category: 'dog',
        type: 'accessory',
        tagSale: "-18%"
    },
    {
        id: 107,
        title: "Hạt Cho Chó Con Ganador Puppy Vị Sữa và DHA 400g",
        brand: "Ganador",
        price: 35000,
        oldPrice: 45000,
        img: "https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?w=500&auto=format&fit=crop&q=80",
        rating: 4.5,
        sold: 720,
        category: 'dog',
        type: 'food'
    },
    {
        id: 108,
        title: "Hạt Cho Chó Lớn Royal Canin Club Pro Adult 20kg",
        brand: "Royal Canin",
        price: 1850000,
        oldPrice: 2100000,
        img: "https://images.unsplash.com/photo-1585499103188-597286d8fa13?w=500&auto=format&fit=crop&q=80",
        rating: 5,
        sold: 150,
        category: 'dog',
        type: 'food'
    },
    {
        id: 109,
        title: "Vòng Cổ Chuông Hoạt Hình Siêu Đáng Yêu Cho Chó",
        brand: "OEM",
        price: 25000,
        img: "https://images.unsplash.com/photo-1601758174114-e711c0cbaa69?w=500&auto=format&fit=crop&q=80",
        rating: 4.5,
        sold: 2100,
        category: 'dog',
        type: 'accessory'
    },
    
    // --- CAT PRODUCTS ---
    {
        id: 201,
        title: "Thức Ăn Hạt Cho Mèo Con Royal Canin Kitten 2Kg Cực Ngon",
        brand: "Royal Canin",
        price: 395000,
        oldPrice: 520000,
        img: "img/Catsrang Kitten.jpg",
        rating: 5,
        sold: 1500,
        category: 'cat',
        type: 'food',
        tagSale: "-24%"
    },
    {
        id: 202,
        title: "Combo 12 Gói Pate Nekko Dành Cho Mèo Mọi Lứa Tuổi 70g",
        brand: "Nekko",
        price: 140000,
        oldPrice: 175000,
        img: "img/Bóng Cao Su Cho Chó.jpg",
        rating: 4.5,
        sold: 3400,
        category: 'cat',
        type: 'food',
        tagSale: "-20%"
    },
    {
        id: 203,
        title: "Cát Đất Sét Vệ Sinh Cho Mèo Snow Cat 10L Siêu Vón Khử Mùi",
        brand: "Snow Cat",
        price: 65000,
        oldPrice: 95000,
        img: "img/Bóng Cao Su Cho Chó.jpg",
        rating: 5,
        sold: 4200,
        category: 'cat',
        type: 'litter',
        tagSale: "-31%"
    },
    {
        id: 204,
        title: "Hạt Cho Mèo Trưởng Thành Nutrience Original Healthy Adult",
        brand: "Nutrience",
        price: 420000,
        oldPrice: 495000,
        img: "img/Cần Câu Mèo me-o.jpg",
        rating: 4.5,
        sold: 890,
        category: 'cat',
        type: 'food',
        tagSale: "-15%"
    },
    {
        id: 205,
        title: "Nhà Vệ Sinh Cho Mèo Makar Chống Bắn Cát Kèm Xẻng Xúc",
        brand: "Makar",
        price: 320000,
        oldPrice: 380000,
        img: "img/Pedigree Chicken.jpg",
        rating: 4,
        sold: 670,
        category: 'cat',
        type: 'litter',
        tagSale: "-15%"
    },
    {
        id: 206,
        title: "Đồ Chơi Tháp Bóng Xoay 3 Tầng Cho Mèo Vui Chơi Cả Ngày",
        brand: "OEM",
        price: 65000,
        oldPrice: 85000,
        img: "img/Pedigree Chicken.jpg",
        rating: 4.5,
        sold: 1200,
        category: 'cat',
        type: 'toy',
        tagSale: "-23%"
    },
    {
        id: 207,
        title: "Cỏ Mèo Tươi Trồng Sẵn Tốt Cho Tiêu Hóa Của Mèo",
        brand: "OEM",
        price: 15000,
        oldPrice: 20000,
        img: "https://images.unsplash.com/photo-1545249390-6bdfa286032f?w=500&auto=format&fit=crop&q=80",
        rating: 5,
        sold: 500,
        category: 'cat',
        type: 'food',
        tagSale: "-25%"
    },
    {
        id: 208,
        title: "Trụ Cào Móng Mini Cho Mèo Đế Bọc Nhung Mềm Mại",
        brand: "OEM",
        price: 150000,
        oldPrice: 195000,
        img: "https://images.unsplash.com/photo-1545249390-6bdfa286032f?w=500&auto=format&fit=crop&q=80",
        rating: 4.5,
        sold: 480,
        category: 'cat',
        type: 'toy',
        tagSale: "-23%"
    },
    {
        id: 209,
        title: "Pate Cho Mèo Snappy Tom Lon 400g Vị Cá Ngừ Thanh Lịch",
        brand: "Snappy Tom",
        price: 32000,
        img: "https://images.unsplash.com/photo-1533738363-b7f9aef128ce?w=500&auto=format&fit=crop&q=80",
        rating: 4.5,
        sold: 4100,
        category: 'cat',
        type: 'food'
    },
    {
        id: 210,
        title: "Súp Thưởng Cho Mèo Ciao Churu Gói 4 Thanh Siêu Thơm Ngon",
        brand: "Nekko",
        price: 45000,
        img: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=500&auto=format&fit=crop&q=80",
        rating: 5,
        sold: 8900,
        category: 'cat',
        type: 'food'
    }
];

let PRODUCT_DB: Product[] = [];
(window as any).PRODUCT_DB = PRODUCT_DB;
(window as any).saveProductDB = function(db: Product[]) {
    (window as any).PRODUCT_DB = db;
    PRODUCT_DB = db;
};

// Thông báo lỗi tải dữ liệu cho người dùng thay vì chỉ ghi console
function notifyLoadError(message: string) {
    const globalToast = (window as any).toast;
    if (globalToast) {
        globalToast.show(message, "error", 5000);
    }
}

// Gọi API và bắt lỗi HTTP / lỗi nghiệp vụ (success = false)
async function fetchApiData(url: string): Promise<any> {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Máy chủ trả về lỗi ${response.status} khi gọi ${url}`);
    }
    const result = await response.json();
    if (!result.success) {
        throw new Error(result.message || `Không tải được dữ liệu từ ${url}`);
    }
    return result.data;
}

// Hàm tải dữ liệu từ backend
async function loadProductsFromAPI() {
    try {
        // Cập nhật thành đường dẫn tuyệt đối để tương thích khi bạn chạy Live Server (port 5500)
        PRODUCT_DB = await fetchApiData('http://localhost:5000/api/sanpham');
        (window as any).PRODUCT_DB = PRODUCT_DB;
    } catch (error) {
        console.error("Lỗi tải sản phẩm từ backend API:", error);
        notifyLoadError("Không tải được danh sách sản phẩm từ máy chủ!");
    }
}

// Helper: Card HTML Creation function
function createProductCard(p: Product): HTMLDivElement {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.style.opacity = '0';
    card.style.transform = 'translateY(15px)';
    card.style.transition = 'all 0.3s ease-out';

    // Stars calculation
    let starsHtml = '';
    const fullStars = Math.floor(p.rating);
    const hasHalf = p.rating % 1 !== 0;
    
    for (let i = 0; i < 5; i++) {
        if (i < fullStars) {
            starsHtml += '<i class="fa-solid fa-star"></i>';
        } else if (i === fullStars && hasHalf) {
            starsHtml += '<i class="fa-solid fa-star-half-stroke"></i>';
        } else {
            starsHtml += '<i class="fa-regular fa-star"></i>';
        }
    }

    const badgeHtml = p.tagSale ? `<div class="product-badge-sale">${p.tagSale}</div>` : '';
    const oldPriceHtml = p.oldPrice ? `<span class="price-old">${getGlobalCart().formatCurrency(p.oldPrice)}</span>` : '';

    card.innerHTML = `
        ${badgeHtml}
        <a href="chitietsanpham.html?id=${p.id}" class="product-img-wrap">
            <img src="${p.img}" alt="${p.title}">
        </a>
        <div class="product-info">
            <div class="product-brand">${p.brand}</div>
            <a href="chitietsanpham.html?id=${p.id}" class="product-title">${p.title}</a>
            <div class="product-meta">
                <div class="rating">
                    ${starsHtml}
                </div>
                <div class="sold">Đã bán ${p.sold >= 1000 ? (p.sold / 1000).toFixed(1) + 'k' : p.sold}</div>
            </div>
            <div class="product-price-row">
                <span class="price-current">${getGlobalCart().formatCurrency(p.price)}</span>
                ${oldPriceHtml}
            </div>
            <button class="product-add" title="Thêm vào giỏ hàng"><i class="fa-solid fa-cart-plus"></i></button>
        </div>
    `;

    // Setup direct dynamic Add to Cart action listener
    const addBtn = card.querySelector('.product-add') as HTMLButtonElement | null;
    if (addBtn) {
        addBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            getGlobalCart().addToCart({
                id: p.id,
                title: p.title,
                price: p.price,
                img: p.img
            });
        });
    }

    // Trigger animation on next frame
    requestAnimationFrame(() => {
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 50);
    });

    return card;
}

// Expose card helper
(window as any).createProductCard = createProductCard;

// 3. Class handling Catalog Operations
class ProductCatalog {
    private category: 'dog' | 'cat';
    private container: HTMLDivElement | null;
    private filteredProducts: Product[];

    constructor(category: 'dog' | 'cat') {
        this.category = category;
        this.container = document.getElementById('catalog-product-grid') as HTMLDivElement | null;
        this.filteredProducts = PRODUCT_DB.filter(p => p.category === this.category);

        if (this.container) {
            this.initFilters();
        }
    }

    // Render products dynamically into Grid
    private render(products: Product[]) {
        const container = this.container;
        if (!container) return;
        container.innerHTML = '';

        if (products.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; background: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb;">
                    <i class="fa-regular fa-folder-open" style="font-size: 48px; color: #9ca3af; margin-bottom: 15px;"></i>
                    <p style="color: #6b7280; font-size: 16px; font-weight: 500;">Không tìm thấy sản phẩm nào khớp với bộ lọc của bạn.</p>
                </div>
            `;
            return;
        }

        products.forEach(p => {
            const cardElement = createProductCard(p);
            container.appendChild(cardElement);
        });
    }

    // Load filters dynamically from database
    private async initFilters() {
        try {
            const [categories, brands] = await Promise.all([
                fetchApiData('http://localhost:5000/api/sanpham/danhmuc'),
                fetchApiData('http://localhost:5000/api/sanpham/thuonghieu')
            ]);

            // Render Brands
            const brandList = document.getElementById('brand-filter-list');
            if (brandList) {
                brandList.innerHTML = brands.map((th: any) => `
                    <label class="filter-item">
                        <input type="checkbox" class="filter-brand-check" value="${th.name}"> ${th.name}
                    </label>
                `).join('');
            }

            // Render Categories
            const categoryList = document.getElementById('category-filter-list');
            if (categoryList) {
                const petCode = this.category === 'dog' ? '1' : '2';
                const filteredCats = categories.filter((dm: any) => 
                    dm.MaLoaiThuCung === petCode || dm.MaLoaiThuCung === null || dm.MaLoaiThuCung === ''
                );
                categoryList.innerHTML = filteredCats.map((dm: any) => `
                    <label class="filter-item">
                        <input type="checkbox" class="filter-type-check" value="${dm.id}"> ${dm.name}
                    </label>
                `).join('');
            }

            // Setup listeners after rendering checkboxes
            this.setupListeners();
            this.applyFilters();
        } catch (error) {
            console.error("Lỗi nạp bộ lọc động:", error);
            notifyLoadError("Không tải được bộ lọc sản phẩm từ máy chủ!");
            this.setupListeners();
            this.render(this.filteredProducts);
            this.updateTotalCount(this.filteredProducts.length);
        }
    }

    // Set up sidebar filters, searching, and sorting options
    private setupListeners() {
        // Search Input
        const searchInput = document.getElementById('search-catalog') as HTMLInputElement | null;
        if (searchInput) {
            searchInput.addEventListener('input', () => this.applyFilters());
        }

        // Brand Checkboxes
        const brandChecks = document.querySelectorAll('.filter-brand-check');
        brandChecks.forEach(chk => {
            chk.addEventListener('change', () => this.applyFilters());
        });

        // Type Checkboxes
        const typeChecks = document.querySelectorAll('.filter-type-check');
        typeChecks.forEach(chk => {
            chk.addEventListener('change', () => this.applyFilters());
        });

        // Price Select Dropdown / Checkboxes
        const priceRadios = document.querySelectorAll('input[name="filter-price"]');
        priceRadios.forEach(rad => {
            rad.addEventListener('change', () => this.applyFilters());
        });

        // Sort Selector
        const sortSelect = document.getElementById('sort-select') as HTMLSelectElement | null;
        if (sortSelect) {
            sortSelect.addEventListener('change', () => this.applyFilters());
        }
    }

    // Filter and Sort database values based on UI state
    private applyFilters() {
        let results = PRODUCT_DB.filter(p => p.category === this.category);

        // 1. Apply Search
        const searchInput = document.getElementById('search-catalog') as HTMLInputElement | null;
        if (searchInput && searchInput.value.trim() !== '') {
            const query = searchInput.value.trim().toLowerCase();
            results = results.filter(p => 
                p.title.toLowerCase().includes(query) || 
                p.brand.toLowerCase().includes(query)
            );
        }

        // 2. Apply Brand Filter
        const selectedBrands: string[] = [];
        const brandChecks = document.querySelectorAll('.filter-brand-check:checked');
        brandChecks.forEach(chk => {
            selectedBrands.push((chk as HTMLInputElement).value);
        });
        if (selectedBrands.length > 0) {
            results = results.filter(p => selectedBrands.includes(p.brand));
        }

        // 3. Apply Type/Category Filter
        const selectedTypes: string[] = [];
        const typeChecks = document.querySelectorAll('.filter-type-check:checked');
        typeChecks.forEach(chk => {
            selectedTypes.push((chk as HTMLInputElement).value);
        });
        if (selectedTypes.length > 0) {
            results = results.filter(p => {
                const pMaDanhMuc = (p as any).MaDanhMuc ? (p as any).MaDanhMuc.toString() : '';
                return selectedTypes.includes(pMaDanhMuc) || selectedTypes.includes(p.type);
            });
        }

        // 4. Apply Price Range Filter
        const selectedPriceRadio = document.querySelector('input[name="filter-price"]:checked') as HTMLInputElement | null;
        if (selectedPriceRadio) {
            const range = selectedPriceRadio.value;
            if (range !== 'all') {
                const [min, max] = range.split('-').map(Number);
                if (max) {
                    results = results.filter(p => p.price >= min && p.price <= max);
                } else {
                    // Over max
                    results = results.filter(p => p.price >= min);
                }
            }
        }

        // 5. Apply Sorting
        const sortSelect = document.getElementById('sort-select') as HTMLSelectElement | null;
        if (sortSelect) {
            const sortVal = sortSelect.value;
            switch (sortVal) {
                case 'price-asc':
                    results.sort((a, b) => a.price - b.price);
                    break;
                case 'price-desc':
                    results.sort((a, b) => b.price - a.price);
                    break;
                case 'sold-desc':
                    results.sort((a, b) => b.sold - a.sold);
                    break;
                case 'rating-desc':
                    results.sort((a, b) => b.rating - a.rating);
                    break;
                default:
                    // Popularity/Default (mix of sold and rating)
                    results.sort((a, b) => b.id - a.id);
            }
        }

        this.filteredProducts = results;
        this.render(this.filteredProducts);
        this.updateTotalCount(this.filteredProducts.length);
    }

    private updateTotalCount(count: number) {
        const countSpan = document.getElementById('catalog-total-count');
        if (countSpan) {
            countSpan.textContent = `${count} sản phẩm`;
        }
    }
}

// Homepage dynamic loader helper
function initHomepage() {
    const flashGrid = document.getElementById('home-flash-sale-grid');
    const highlightGrid = document.getElementById('home-highlight-grid');

    if (flashGrid) {
        flashGrid.innerHTML = '';
        // Show sale products first, then take up to 6
        let flashProducts = PRODUCT_DB.filter(p => p.tagSale || p.oldPrice).slice(0, 6);
        
        // If no products have tagSale or oldPrice in DB, fall back to showing 3 dogs and 3 cats with mock discounts
        if (flashProducts.length === 0) {
            const dogs = PRODUCT_DB.filter(p => p.category === 'dog').slice(0, 3);
            const cats = PRODUCT_DB.filter(p => p.category === 'cat').slice(0, 3);
            flashProducts = [...dogs, ...cats];
            
            // Generate mock discounts so they look fantastic on the homepage
            flashProducts = flashProducts.map((p, idx) => {
                const discounts = [25, 15, 30, 10, 20, 15]; // Match template discounts
                const pct = discounts[idx % discounts.length];
                const oldPriceVal = Math.round(p.price / (1 - pct / 100));
                return {
                    ...p,
                    oldPrice: oldPriceVal,
                    tagSale: `-${pct}%`
                };
            });
        }

        flashProducts.forEach(p => {
            flashGrid.appendChild(createProductCard(p));
        });
    }

    if (highlightGrid) {
        const renderHighlight = (category: string) => {
            highlightGrid.innerHTML = '';
            const highlightProducts = PRODUCT_DB.filter(p => p.category === category).slice(0, 12);
            highlightProducts.forEach(p => {
                highlightGrid.appendChild(createProductCard(p));
            });
        };

        // Render default (dog)
        renderHighlight('dog');

        // Setup filter buttons
        const highlightBtns = document.querySelectorAll('.highlight-btn');
        highlightBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Reset all buttons to inactive style
                highlightBtns.forEach(b => {
                    b.classList.remove('active');
                    (b as HTMLElement).style.background = 'transparent';
                    (b as HTMLElement).style.color = '#64748b';
                });
                
                // Set clicked button to active style
                btn.classList.add('active');
                (btn as HTMLElement).style.background = '#0052FF';
                (btn as HTMLElement).style.color = 'white';

                // Filter and render
                const filter = (btn as HTMLElement).dataset.filter || 'dog';
                renderHighlight(filter);
            });
        });
    }

    // Load and render Brands Boss Mê section on the homepage
    const brandsGrid = document.getElementById('home-brands-grid');
    if (brandsGrid) {
        brandsGrid.innerHTML = '';
        fetchApiData('http://localhost:5000/api/sanpham/thuonghieu')
            .then(brands => {
                if (brands.length === 0) return;
                
                brands.forEach((b: any) => {
                    const card = document.createElement('div');
                    card.className = 'brand-card';
                    card.setAttribute('data-brand', b.name);
                    card.innerHTML = `
                        <div class="brand-logo-container">
                            <img src="${b.logo}" alt="${b.name}">
                        </div>
                        <div class="brand-name">${b.name}</div>
                    `;
                    brandsGrid.appendChild(card);
                    
                    // Add click event listener to show products of this brand
                    card.addEventListener('click', () => {
                        const allCards = brandsGrid.querySelectorAll('.brand-card');
                        const isAlreadyActive = card.classList.contains('active');
                        
                        allCards.forEach(c => c.classList.remove('active'));
                        
                        const productsSection = document.getElementById('home-brand-products-section');
                        const productGrid = document.getElementById('home-brand-product-grid');
                        const brandNameSpan = document.getElementById('home-brand-name');
                        
                        if (isAlreadyActive) {
                            if (productsSection) productsSection.style.display = 'none';
                        } else {
                            card.classList.add('active');
                            if (productsSection && productGrid && brandNameSpan) {
                                brandNameSpan.textContent = b.name;
                                productGrid.innerHTML = '';
                                
                                const filteredProducts = PRODUCT_DB.filter(p => p.brand.toLowerCase().trim() === b.name.toLowerCase().trim());
                                if (filteredProducts.length === 0) {
                                    productGrid.innerHTML = `
                                        <div style="grid-column: 1/-1; text-align: center; padding: 40px; background: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; width: 100%;">
                                            <i class="fa-regular fa-folder-open" style="font-size: 48px; color: #9ca3af; margin-bottom: 15px;"></i>
                                            <p style="color: #6b7280; font-size: 15px; font-weight: 500;">Thương hiệu này hiện đang cập nhật sản phẩm lên hệ thống.</p>
                                        </div>
                                    `;
                                } else {
                                    filteredProducts.forEach(p => {
                                        productGrid.appendChild(createProductCard(p));
                                    });
                                }
                                
                                productsSection.style.display = 'block';
                                productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                        }
                    });
                });
            })
            .catch(err => {
                console.error("Lỗi nạp thương hiệu trang chủ:", err);
                notifyLoadError("Không tải được danh sách thương hiệu!");
            });
    }
}

// 4. Run setup
document.addEventListener('DOMContentLoaded', async () => {
    // Tải dữ liệu từ backend Node.js
    await loadProductsFromAPI();
    
    // Detect page context
    const pageId = document.body.id;
    if (pageId === 'dog-catalog-page') {
        new ProductCatalog('dog');
    } else if (pageId === 'cat-catalog-page') {
        new ProductCatalog('cat');
    } else if (pageId === 'home-page') {
        initHomepage();
    }
});
