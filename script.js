// متغیرهای سراسری
let allProducts = [];
let filteredProducts = [];
let categories = [];
let cart = [];
let searchTimeout = null;
let selectedProduct = null;

// کلاس‌های کمکی
class ProductAPI {
    static async fetchProducts() {
        try {
            const response = await fetch('https://fakestoreapi.com/products');
            if (!response.ok) throw new Error('خطا در دریافت داده‌ها');
            return await response.json();
        } catch (error) {
            console.error('Error fetching products:', error);
            return [];
        }
    }

    static async fetchCategories() {
        try {
            const response = await fetch('https://fakestoreapi.com/products/categories');
            if (!response.ok) throw new Error('خطا در دریافت دسته‌بندی‌ها');
            return await response.json();
        } catch (error) {
            console.error('Error fetching categories:', error);
            return [];
        }
    }
}

class StorageManager {
    static saveProducts(products) {
        localStorage.setItem('products', JSON.stringify(products));
        localStorage.setItem('productsTimestamp', Date.now());
    }

    static getProducts() {
        const products = localStorage.getItem('products');
        const timestamp = localStorage.getItem('productsTimestamp');
        
        // اگر داده‌ها قدیمی‌تر از 1 ساعت باشند، null برگردان
        if (timestamp && Date.now() - timestamp > 3600000) {
            return null;
        }
        
        return products ? JSON.parse(products) : null;
    }

    static saveCart(cartItems) {
        localStorage.setItem('cart', JSON.stringify(cartItems));
    }

    static getCart() {
        const cart = localStorage.getItem('cart');
        return cart ? JSON.parse(cart) : [];
    }

    static saveFilters(filters) {
        localStorage.setItem('filters', JSON.stringify(filters));
    }

    static getFilters() {
        const filters = localStorage.getItem('filters');
        return filters ? JSON.parse(filters) : {
            search: '',
            category: 'all',
            maxPrice: 150
        };
    }
}

// توابع اصلی
async function initializeApp() {
    await loadProducts();
    loadCart();
    loadFilters();
    loadAdvancedFeatures(); // اضافه کردن این خط
    setupEventListeners();
}

async function loadProducts() {
    // ابتدا بررسی می‌کنیم آیا داده‌ها در localStorage وجود دارند
    const cachedProducts = StorageManager.getProducts();
    
    if (cachedProducts) {
        allProducts = cachedProducts;
        console.log('داده‌ها از cache بارگیری شدند');
    } else {
        // دریافت داده‌ها از API
        showLoading(true);
        allProducts = await ProductAPI.fetchProducts();
        categories = await ProductAPI.fetchCategories();
        
        // ذخیره در localStorage
        StorageManager.saveProducts(allProducts);
        console.log('داده‌ها از API دریافت و ذخیره شدند');
        showLoading(false);
    }
    
    // اگر دسته‌بندی‌ها در cache نبودند
    if (categories.length === 0) {
        categories = await ProductAPI.fetchCategories();
    }
    
    filteredProducts = [...allProducts];
    populateCategoryFilter();
    renderProducts();
    updateProductCount();
}

function showLoading(show) {
    const productsGrid = document.getElementById('productsGrid');
    if (show) {
        productsGrid.innerHTML = `
            <div class="col-12 text-center">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">در حال بارگیری...</span>
                </div>
                <p class="mt-2">در حال بارگیری محصولات...</p>
            </div>
        `;
    }
}

function populateCategoryFilter() {
    const categoryFilter = document.getElementById('categoryFilter');
    categoryFilter.innerHTML = '<option value="all">همه دسته‌ها</option>';
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        categoryFilter.appendChild(option);
    });
}

function renderProducts(products = filteredProducts) {
    const productsGrid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        productsGrid.innerHTML = `
            <div class="col-12 text-center">
                <i class="fas fa-search fa-3x text-muted mb-3"></i>
                <h4>محصولی یافت نشد</h4>
                <p class="text-muted">لطفاً فیلترهای جستجو را تغییر دهید</p>
            </div>
        `;
        return;
    }
    
    productsGrid.innerHTML = products.map(product => `
        <div class="col-md-4 col-sm-6 mb-4">
            <div class="card product-card h-100">
                <div class="position-relative">
                    <img src="${product.image}" class="card-img-top" alt="${product.title}">
                    <span class="position-absolute top-0 end-0 m-2 badge ${getCategoryBadgeColor(product.category)}">
                        ${product.category}
                    </span>
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title">${product.title}</h5>
                    <div class="rating mb-2">
                        ${generateRatingStars(product.rating.rate)}
                        <small class="text-muted">(${product.rating.count})</small>
                    </div>
                    <p class="price mt-auto mb-2">$${product.price.toFixed(2)}</p>
                    <div class="d-grid gap-2">
                        <button class="btn btn-outline-primary view-details" data-id="${product.id}">
                            <i class="fas fa-eye me-2"></i>مشاهده جزئیات
                        </button>
                        <button class="btn btn-primary add-to-cart" data-id="${product.id}">
                            <i class="fas fa-cart-plus me-2"></i>افزودن به سبد
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function generateRatingStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    
    let stars = '';
    
    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }
    
    if (halfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }
    
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }
    
    return stars;
}

function getCategoryBadgeColor(category) {
    const colors = {
        "electronics": "bg-info",
        "jewelery": "bg-warning",
        "men's clothing": "bg-primary",
        "women's clothing": "bg-danger"
    };
    return colors[category] || "bg-secondary";
}

function updateProductCount() {
    const productCount = document.getElementById('productCount');
    productCount.textContent = filteredProducts.length;
}

function setupEventListeners() {
    // جستجو با Debounce
    const searchInput = document.getElementById('search');
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            applyFilters();
        }, 500);
    });
    
    // فیلتر دسته‌بندی
    const categoryFilter = document.getElementById('categoryFilter');
    categoryFilter.addEventListener('change', applyFilters);
    
    // فیلتر قیمت
    const priceRange = document.getElementById('priceRange');
    const priceValue = document.getElementById('priceValue');
    
    priceRange.addEventListener('input', (e) => {
        priceValue.textContent = `$0 - $${e.target.value}`;
    });
    
    priceRange.addEventListener('change', applyFilters);
    
    // دکمه اعمال فیلتر
    const applyFilterBtn = document.getElementById('applyFilter');
    applyFilterBtn.addEventListener('click', applyFilters);
    
    // مدیریت کلیک روی محصولات (event delegation)
    document.getElementById('productsGrid').addEventListener('click', (e) => {
        if (e.target.closest('.view-details')) {
            const productId = e.target.closest('.view-details').dataset.id;
            showProductDetails(productId);
        }
        
        if (e.target.closest('.add-to-cart')) {
            const productId = e.target.closest('.add-to-cart').dataset.id;
            addToCart(productId);
        }
    });
    
    // دکمه پاک کردن سبد خرید
    document.getElementById('clearCart').addEventListener('click', clearCart);
}

function applyFilters() {
    const searchTerm = document.getElementById('search').value.toLowerCase();
    const selectedCategory = document.getElementById('categoryFilter').value;
    const maxPrice = parseInt(document.getElementById('priceRange').value);
    
    // ذخیره فیلترها
    StorageManager.saveFilters({
        search: searchTerm,
        category: selectedCategory,
        maxPrice: maxPrice
    });
    
    // اعمال فیلترها
    filteredProducts = allProducts.filter(product => {
        const matchesSearch = product.title.toLowerCase().includes(searchTerm) ||
                            product.description.toLowerCase().includes(searchTerm);
        const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
        const matchesPrice = product.price <= maxPrice;
        
        return matchesSearch && matchesCategory && matchesPrice;
    });
    
    renderProducts();
    updateProductCount();
}

function loadFilters() {
    const filters = StorageManager.getFilters();
    
    document.getElementById('search').value = filters.search;
    document.getElementById('categoryFilter').value = filters.category;
    document.getElementById('priceRange').value = filters.maxPrice;
    document.getElementById('priceValue').textContent = `$0 - $${filters.maxPrice}`;
    
    applyFilters();
}

// توابع سبد خرید
function loadCart() {
    cart = StorageManager.getCart();
    updateCartUI();
}

function addToCart(productId) {
    const product = allProducts.find(p => p.id == productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.id == productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    StorageManager.saveCart(cart);
    updateCartUI();
    
    // نمایش پیام موفقیت
    showToast('محصول با موفقیت به سبد خرید اضافه شد', 'success');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id != productId);
    StorageManager.saveCart(cart);
    updateCartUI();
    
    showToast('محصول از سبد خرید حذف شد', 'warning');
}

function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('آیا از پاک کردن سبد خرید مطمئن هستید؟')) {
        cart = [];
        StorageManager.saveCart(cart);
        updateCartUI();
        showToast('سبد خرید پاک شد', 'info');
    }
}

function updateCartUI() {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    
    cartCount.textContent = cart.length;
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <p class="text-muted text-center">
                <i class="fas fa-shopping-cart fa-2x mb-2 d-block"></i>
                سبد خرید خالی است
            </p>
        `;
        return;
    }
    
    let total = 0;
    cartItemsContainer.innerHTML = cart.map(item => {
        total += item.price * item.quantity;
        return `
            <div class="cart-item d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center">
                    <img src="${item.image}" class="me-2" alt="${item.title}" style="width: 40px; height: 40px;">
                    <div>
                        <small class="d-block">${item.title.substring(0, 20)}...</small>
                        <small class="text-muted">${item.quantity} × $${item.price}</small>
                    </div>
                </div>
                <div>
                    <span class="text-success fw-bold">$${(item.price * item.quantity).toFixed(2)}</span>
                    <button class="btn btn-sm btn-outline-danger ms-2 remove-from-cart" data-id="${item.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // اضافه کردن جمع کل
    cartItemsContainer.innerHTML += `
        <div class="cart-total d-flex justify-content-between mt-3 pt-3 border-top">
            <span>جمع کل:</span>
            <span>$${total.toFixed(2)}</span>
        </div>
    `;
    
    // اضافه کردن event listener برای دکمه‌های حذف
    cartItemsContainer.querySelectorAll('.remove-from-cart').forEach(button => {
        button.addEventListener('click', (e) => {
            const productId = e.target.closest('.remove-from-cart').dataset.id;
            removeFromCart(productId);
        });
    });
}

// تابع نمایش جزئیات محصول
async function showProductDetails(productId) {
    const product = allProducts.find(p => p.id == productId);
    if (!product) return;
    
    selectedProduct = product;
    
    // پر کردن modal
    document.getElementById('modalProductImage').src = product.image;
    document.getElementById('modalProductTitle').textContent = product.title;
    document.getElementById('modalProductCategory').textContent = product.category;
    document.getElementById('modalProductDescription').textContent = product.description;
    document.getElementById('modalProductPrice').textContent = `$${product.price.toFixed(2)}`;
    document.getElementById('modalProductRating').innerHTML = `
        ${generateRatingStars(product.rating.rate)}
        <span class="text-muted ms-2">${product.rating.rate} از 5 (${product.rating.count} نظر)</span>
    `;
    
    // تنظیم event listener برای دکمه اضافه به سبد در modal
    const addToCartModalBtn = document.getElementById('addToCartModal');
    addToCartModalBtn.onclick = () => {
        addToCart(product.id);
        const modal = bootstrap.Modal.getInstance(document.getElementById('productModal'));
        modal.hide();
    };
    
    // نمایش modal
    const modal = new bootstrap.Modal(document.getElementById('productModal'));
    modal.show();
    
    // نمایش محصولات مشابه
    showSimilarProducts(product);
}

function showSimilarProducts(product) {
    const similarProductsSection = document.getElementById('similarProductsSection');
    const similarProductsContainer = document.getElementById('similarProducts');
    
    // پیدا کردن محصولات مشابه (همان دسته‌بندی، غیر از خود محصول)
    const similar = allProducts
        .filter(p => p.category === product.category && p.id !== product.id)
        .slice(0, 4); // حداکثر ۴ محصول مشابه
    
    if (similar.length === 0) {
        similarProductsSection.style.display = 'none';
        return;
    }
    
    similarProductsSection.style.display = 'block';
    
    similarProductsContainer.innerHTML = similar.map(p => `
        <div class="col-md-3 col-sm-6 mb-3">
            <div class="card h-100">
                <img src="${p.image}" class="card-img-top" alt="${p.title}" style="height: 150px; object-fit: contain;">
                <div class="card-body">
                    <h6 class="card-title">${p.title.substring(0, 30)}...</h6>
                    <p class="card-text text-success fw-bold">$${p.price.toFixed(2)}</p>
                    <button class="btn btn-sm btn-outline-primary w-100 view-similar" data-id="${p.id}">
                        مشاهده
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    // اضافه کردن event listener برای محصولات مشابه
    similarProductsContainer.querySelectorAll('.view-similar').forEach(button => {
        button.addEventListener('click', (e) => {
            const productId = e.target.closest('.view-similar').dataset.id;
            showProductDetails(productId);
        });
    });
}

// تابع نمایش toast
function showToast(message, type = 'info') {
    // اگر toast container وجود ندارد، ایجاد کن
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        document.body.appendChild(toastContainer);
    }
    
    const toastId = 'toast-' + Date.now();
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-bg-${type} border-0`;
    toast.id = toastId;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'} me-2"></i>
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    const bsToast = new bootstrap.Toast(toast, {
        autohide: true,
        delay: 3000
    });
    
    bsToast.show();
    
    // حذف toast بعد از پنهان شدن
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

// راه‌اندازی برنامه
document.addEventListener('DOMContentLoaded', initializeApp);
// ویژگی‌های پیشرفته

// 1. مرتب‌سازی محصولات
function addSortingFeature() {
    const productsGrid = document.getElementById('productsGrid');
    const header = document.querySelector('.row.mb-3 .col');
    
    header.innerHTML = `
        <div class="d-flex justify-content-between align-items-center">
            <div class="alert alert-info mb-0">
                <i class="fas fa-info-circle me-2"></i>
                <span id="productCount">0</span> محصول یافت شد
            </div>
            <div class="dropdown">
                <button class="btn btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                    <i class="fas fa-sort me-2"></i>
                    مرتب‌سازی
                </button>
                <ul class="dropdown-menu">
                    <li><a class="dropdown-item" href="#" data-sort="price-asc">قیمت: کم به زیاد</a></li>
                    <li><a class="dropdown-item" href="#" data-sort="price-desc">قیمت: زیاد به کم</a></li>
                    <li><a class="dropdown-item" href="#" data-sort="name-asc">نام: الف-ی</a></li>
                    <li><a class="dropdown-item" href="#" data-sort="name-desc">نام: ی-الف</a></li>
                    <li><a class="dropdown-item" href="#" data-sort="rating">بالاترین امتیاز</a></li>
                </ul>
            </div>
        </div>
    `;
    
    // اضافه کردن event listeners برای مرتب‌سازی
    header.querySelectorAll('[data-sort]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            sortProducts(e.target.dataset.sort);
        });
    });
}

function sortProducts(sortType) {
    let sortedProducts = [...filteredProducts];
    
    switch(sortType) {
        case 'price-asc':
            sortedProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-desc':
            sortedProducts.sort((a, b) => b.price - a.price);
            break;
        case 'name-asc':
            sortedProducts.sort((a, b) => a.title.localeCompare(b.title));
            break;
        case 'name-desc':
            sortedProducts.sort((a, b) => b.title.localeCompare(a.title));
            break;
        case 'rating':
            sortedProducts.sort((a, b) => b.rating.rate - a.rating.rate);
            break;
    }
    
    renderProducts(sortedProducts);
    showToast(`مرتب‌سازی بر اساس ${getSortTypeName(sortType)} اعمال شد`, 'info');
}

function getSortTypeName(sortType) {
    const names = {
        'price-asc': 'قیمت (کم به زیاد)',
        'price-desc': 'قیمت (زیاد به کم)',
        'name-asc': 'نام (الف-ی)',
        'name-desc': 'نام (ی-الف)',
        'rating': 'امتیاز'
    };
    return names[sortType] || 'پیش‌فرض';
}

// 2. ویژگی علاقه‌مندی‌ها
function addWishlistFeature() {
    const wishlist = StorageManager.getWishlist() || [];
    
    // اضافه کردن دکمه wishlist به product card template
    const originalRenderProducts = renderProducts;
    window.renderProducts = function(products = filteredProducts) {
        // کد قبلی renderProducts با اضافه شدن دکمه wishlist
        const productsGrid = document.getElementById('productsGrid');
        
        if (products.length === 0) {
            productsGrid.innerHTML = `
                <div class="col-12 text-center">
                    <i class="fas fa-search fa-3x text-muted mb-3"></i>
                    <h4>محصولی یافت نشد</h4>
                    <p class="text-muted">لطفاً فیلترهای جستجو را تغییر دهید</p>
                </div>
            `;
            return;
        }
        
        productsGrid.innerHTML = products.map(product => {
            const isInWishlist = wishlist.some(item => item.id === product.id);
            
            return `
                <div class="col-md-4 col-sm-6 mb-4">
                    <div class="card product-card h-100">
                        <div class="position-relative">
                            <img src="${product.image}" class="card-img-top" alt="${product.title}">
                            <span class="position-absolute top-0 end-0 m-2 badge ${getCategoryBadgeColor(product.category)}">
                                ${product.category}
                            </span>
                            <button class="position-absolute top-0 start-0 m-2 btn btn-sm ${isInWishlist ? 'btn-danger' : 'btn-outline-danger'} wishlist-btn" data-id="${product.id}">
                                <i class="fas ${isInWishlist ? 'fa-heart' : 'fa-heart'}"></i>
                            </button>
                        </div>
                        <div class="card-body d-flex flex-column">
                            <h5 class="card-title">${product.title}</h5>
                            <div class="rating mb-2">
                                ${generateRatingStars(product.rating.rate)}
                                <small class="text-muted">(${product.rating.count})</small>
                            </div>
                            <p class="price mt-auto mb-2">$${product.price.toFixed(2)}</p>
                            <div class="d-grid gap-2">
                                <button class="btn btn-outline-primary view-details" data-id="${product.id}">
                                    <i class="fas fa-eye me-2"></i>مشاهده جزئیات
                                </button>
                                <button class="btn btn-primary add-to-cart" data-id="${product.id}">
                                    <i class="fas fa-cart-plus me-2"></i>افزودن به سبد
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        // اضافه کردن event listener برای دکمه‌های wishlist
        productsGrid.querySelectorAll('.wishlist-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const productId = e.target.closest('.wishlist-btn').dataset.id;
                toggleWishlist(productId);
            });
        });
    };
}

// اضافه کردن متد getWishlist به StorageManager
StorageManager.getWishlist = function() {
    const wishlist = localStorage.getItem('wishlist');
    return wishlist ? JSON.parse(wishlist) : [];
};

StorageManager.saveWishlist = function(wishlist) {
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
};

function toggleWishlist(productId) {
    const product = allProducts.find(p => p.id == productId);
    if (!product) return;
    
    let wishlist = StorageManager.getWishlist();
    const existingIndex = wishlist.findIndex(item => item.id == productId);
    
    if (existingIndex > -1) {
        wishlist.splice(existingIndex, 1);
        showToast('محصول از علاقه‌مندی‌ها حذف شد', 'warning');
    } else {
        wishlist.push(product);
        showToast('محصول به علاقه‌مندی‌ها اضافه شد', 'success');
    }
    
    StorageManager.saveWishlist(wishlist);
    renderProducts();
}

// 3. اضافه کردن قابلیت dark mode
function addDarkModeToggle() {
    const header = document.querySelector('header');
    const darkModeToggle = document.createElement('button');
    darkModeToggle.className = 'btn btn-outline-secondary position-absolute top-0 start-0 m-3';
    darkModeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    darkModeToggle.title = 'تغییر حالت تاریک/روشن';
    
    darkModeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');
        darkModeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        localStorage.setItem('darkMode', isDarkMode);
    });
    
    // بارگذاری حالت ذخیره شده
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
        darkModeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
    
    header.style.position = 'relative';
    header.appendChild(darkModeToggle);
}

// اضافه کردن استایل dark mode
const darkModeStyles = `
    .dark-mode {
        background-color: #121212;
        color: #e0e0e0;
    }
    
    .dark-mode .card {
        background-color: #1e1e1e;
        border-color: #333;
    }
    
    .dark-mode .card-header {
        background-color: #2d2d2d !important;
    }
    
    .dark-mode .text-muted {
        color: #aaa !important;
    }
    
    .dark-mode .alert-info {
        background-color: #1a3a5f;
        color: #b3d9ff;
    }
    
    .dark-mode footer {
        background-color: #1a1a1a !important;
    }
    
    .dark-mode .modal-content {
        background-color: #1e1e1e;
        color: #e0e0e0;
    }
    
    .dark-mode .btn-outline-primary {
        color: #4dabf7;
        border-color: #4dabf7;
    }
    
    .dark-mode .btn-outline-primary:hover {
        background-color: #4dabf7;
        color: #fff;
    }
`;

// تابع برای بارگذاری ویژگی‌های پیشرفته
function loadAdvancedFeatures() {
    // اضافه کردن استایل dark mode
    const style = document.createElement('style');
    style.textContent = darkModeStyles;
    document.head.appendChild(style);
    
    // اضافه کردن ویژگی‌های پیشرفته
    addSortingFeature();
    addWishlistFeature();
    addDarkModeToggle();
    
    console.log('ویژگی‌های پیشرفته بارگیری شدند');
}