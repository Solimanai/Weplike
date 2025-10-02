// ===== متغيرات عامة =====
let invoices = JSON.parse(localStorage.getItem('invoices')) || [];
let stores = JSON.parse(localStorage.getItem('stores')) || [];
let inventory = JSON.parse(localStorage.getItem('inventory')) || [];
let yarnPurchases = JSON.parse(localStorage.getItem('yarnPurchases')) || [];
let yarnToDyer = JSON.parse(localStorage.getItem('yarnToDyer')) || [];
let dyerReceipts = JSON.parse(localStorage.getItem('dyerReceipts')) || [];
let settings = JSON.parse(localStorage.getItem('settings')) || {
    shopName: 'محل الأقمشة الملكية',
    phone1: '',
    phone2: '',
    phone3: '',
    address: '',
    invoiceStartNumber: 1,
    paymentMethods: ['نقدي'],
    shopLogo: ''
};

let currentInvoiceNumber = parseInt(localStorage.getItem('currentInvoiceNumber')) || settings.invoiceStartNumber;
let currentStore = null;
let selectedInvoices = new Set();
let partners = [];
let extraItems = [];

// تحميل بيانات المتاجر والعناصر الإضافية
try {
    const storedPartners = localStorage.getItem('partners');
    if (storedPartners) {
        partners = JSON.parse(storedPartners);
    }
} catch (e) {
    console.error('خطأ في تحميل بيانات المتاجر:', e);
    partners = [];
}

try {
    const storedExtraItems = localStorage.getItem('extraItems');
    if (storedExtraItems) {
        extraItems = JSON.parse(storedExtraItems);
    }
} catch (e) {
    console.error('خطأ في تحميل العناصر الإضافية:', e);
    extraItems = [];
}

// ===== نظام الإشعارات =====
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    notification.style.cssText = `
        position: fixed;
        top: 90px;
        left: 50%;
        transform: translateX(-50%);
        padding: 1rem 2rem;
        background: ${type === 'success' ? '#52C41A' : type === 'error' ? '#FF4D4F' : '#4A90E2'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        animation: slideDown 0.3s ease;
        font-weight: 600;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ===== التنقل بين الصفحات =====
function showPage(pageId) {
    // إخفاء جميع الصفحات
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // إزالة active من جميع أزرار التنقل
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });

    document.querySelectorAll('.main-header .nav-links a').forEach(item => {
        item.classList.remove('active');
    });

    // إظهار الصفحة المطلوبة
    const page = document.getElementById(pageId);
    if (page) {
        page.classList.add('active');
    }

    // تفعيل الزر المناسب
    const activeButton = document.querySelector(`[onclick="showPage('${pageId}')"]`);
    if (activeButton) {
        activeButton.classList.add('active');
    }

    // تحديث اسم الصفحة في القائمة المنسدلة
    document.querySelectorAll('.nav-dropdown a').forEach(link => {
        link.classList.remove('active');
    });
    const activeLink = document.querySelector(`.nav-dropdown a[data-page="${pageId}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
        // تحديث اسم الصفحة المعروض
        const currentPageName = document.getElementById('currentPageName');
        if (currentPageName) {
            currentPageName.textContent = activeLink.textContent.trim();
        }
    }

    // تحديث القائمة الجانبية
    document.querySelectorAll('.sidebar-nav a').forEach(link => {
        link.classList.remove('active');
    });
    const sidebarActiveLink = document.querySelector(`.sidebar-nav a[data-page="${pageId}"]`);
    if (sidebarActiveLink) {
        sidebarActiveLink.classList.add('active');
    }

    // إغلاق القائمة المنسدلة
    const navDropdown = document.querySelector('.nav-dropdown');
    if (navDropdown) {
        navDropdown.classList.remove('show');
    }

    // تحديث البيانات حسب الصفحة
    switch(pageId) {
        case 'dashboard':
            updateDashboard();
            break;
        case 'inventory':
            displayInventory();
            break;
        case 'invoices':
            displayInvoices();
            break;
        case 'stores':
            displayCustomerStatement();
            break;
        case 'partners':
            displayPartners();
            displayExtraItems();
            break;
        case 'yarn':
            displayYarnPurchases();
            displayYarnToDyer();
            break;
        case 'dyer':
            displayDyerReceipts();
            break;
        case 'returns-credit':
            displayCancelledInvoices();
            displayReturnedItems();
            break;
        case 'reports':
            break;
        case 'settings':
            loadSettings();
            break;
    }

    // إغلاق القائمة في الموبايل
    closeMobileMenu();
}

// ===== إدارة القوائم المنسدلة =====
function toggleNavDropdown() {
    const navDropdown = document.querySelector('.nav-dropdown');
    const container = document.querySelector('.nav-dropdown-container');
    
    if (navDropdown) {
        navDropdown.classList.toggle('show');
    }
    if (container) {
        container.classList.toggle('active');
    }
}

function selectPage(element, pageName) {
    event.preventDefault();
    
    // تحديث اسم الصفحة الحالية
    const currentPageName = document.getElementById('currentPageName');
    if (currentPageName) {
        currentPageName.textContent = pageName;
    }
    
    // إزالة active من جميع العناصر في القائمة
    document.querySelectorAll('.nav-dropdown a').forEach(link => {
        link.classList.remove('active');
    });
    
    // إضافة active للعنصر المحدد
    element.classList.add('active');
    
    // إخفاء القائمة المنسدلة
    const navDropdown = document.querySelector('.nav-dropdown');
    const container = document.querySelector('.nav-dropdown-container');
    
    if (navDropdown) {
        navDropdown.classList.remove('show');
    }
    if (container) {
        container.classList.remove('active');
    }
    
    // عرض الصفحة المطلوبة
    const page = element.dataset.page;
    if (page) {
        showPage(page);
    }
}

function closeMobileMenu() {
    const navDropdown = document.querySelector('.nav-dropdown');
    const container = document.querySelector('.nav-dropdown-container');
    
    if (navDropdown) {
        navDropdown.classList.remove('show');
    }
    if (container) {
        container.classList.remove('active');
    }
}

// إغلاق القائمة عند النقر خارجها
document.addEventListener('click', function(e) {
    const navDropdownContainer = document.querySelector('.nav-dropdown-container');
    if (navDropdownContainer && !navDropdownContainer.contains(e.target)) {
        const dropdown = document.querySelector('.nav-dropdown');
        const container = document.querySelector('.nav-dropdown-container');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
        if (container) {
            container.classList.remove('active');
        }
    }
});

function toggleDesktopSidebar() {
    const sidebar = document.getElementById('desktopSidebar');
    if (sidebar) {
        sidebar.classList.toggle('active');
    }
}

// ===== المودال =====
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');

        // تحميل البيانات حسب المودال
        if (modalId === 'addInvoiceModal') {
            loadPaymentMethods();
            setTimeout(() => setupInvoiceItemsAutocomplete(), 100);
        } else if (modalId === 'addDyerReceiptModal') {
            loadDyerNamesForReceipt();
        } else if (modalId === 'payYarnDebtModal') {
            loadDebtInvoices();
        }
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');

        // إعادة تعيين النماذج
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
    }
}

// ===== لوحة التحكم =====
function updateDashboard() {
    // إجمالي المخزون
    const totalInventory = inventory.reduce((sum, item) => sum + parseFloat(item.weight || 0), 0);
    document.getElementById('totalInventory').textContent = totalInventory.toFixed(2) + ' كجم';

    // المبيعات اليوم
    const today = new Date().toISOString().split('T')[0];
    const todaySales = invoices
        .filter(inv => inv.date === today && inv.status !== 'ملغي')
        .reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0);
    document.getElementById('todaySales').textContent = todaySales.toFixed(2) + ' ج.م';

    // المستحقات
    const pendingPayments = invoices
        .filter(inv => inv.status === 'معلق' || inv.status === 'جزئي')
        .reduce((sum, inv) => sum + (parseFloat(inv.total || 0) - parseFloat(inv.paid || 0)), 0);
    document.getElementById('pendingPayments').textContent = pendingPayments.toFixed(2) + ' ج.م';

    // الفواتير اليومية
    const dailyInvoices = invoices.filter(inv => inv.date === today && inv.status !== 'ملغي').length;
    document.getElementById('dailyInvoices').textContent = dailyInvoices;

    // عدد المتاجر
    document.getElementById('totalStores').textContent = stores.length;
}

// ===== الفواتير =====
function displayInvoices(searchTerm = '') {
    const tbody = document.querySelector('#invoicesTable tbody');
    tbody.innerHTML = '';

    let filteredInvoices = invoices.filter(invoice => {
        if (invoice.status === 'ملغي') return false;
        if (searchTerm) {
            return invoice.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   invoice.number.toString().includes(searchTerm);
        }
        return true;
    });

    filteredInvoices.forEach(invoice => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${invoice.number}</td>
            <td>${invoice.date}</td>
            <td>${invoice.customer}</td>
            <td>${parseFloat(invoice.total).toFixed(2)} ج.م</td>
            <td><span class="status-badge status-${invoice.status === 'مدفوع' ? 'paid' : 'pending'}">${invoice.status}</span></td>
            <td>${invoice.paymentMethod || 'نقدي'}</td>
            <td>
                <button onclick="viewInvoice(${invoice.number})" class="btn-secondary btn-sm" title="عرض"><i class="fa fa-eye"></i></button>
                <button onclick="printInvoice(${invoice.number})" class="btn-primary btn-sm" title="طباعة"><i class="fa fa-print"></i></button>
            </td>
        `;
    });
}

function searchInvoices(searchTerm) {
    displayInvoices(searchTerm);
}

function searchYarnPurchases(searchTerm) {
    displayYarnPurchases(searchTerm);
}

function searchYarnToDyer(searchTerm) {
    displayYarnToDyer(searchTerm);
}

function searchDyerReceipts(searchTerm) {
    displayDyerReceipts(searchTerm);
}

function splitColors(input) {
    const item = input.closest('.invoice-item');
    const totalWeight = parseFloat(input.value) || 0;
    const colorsContainer = item.querySelector('.colors-container');

    if (totalWeight <= 0) {
        colorsContainer.style.display = 'none';
        colorsContainer.innerHTML = '<h4 style="margin: 1rem 0 0.5rem 0;">توزيع الألوان</h4>';
        return;
    }

    // تحديد عدد الأقسام بناءً على الكمية
    let divisions = 4;
    if (totalWeight < 10) divisions = 2;
    else if (totalWeight < 25) divisions = 3;

    const perDivision = (totalWeight / divisions).toFixed(2);

    colorsContainer.style.display = 'block';
    let html = '<h4 style="margin: 1rem 0 0.5rem 0;">توزيع الألوان</h4>';
    html += '<div class="color-divisions" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">';

    for (let i = 0; i < divisions; i++) {
        html += `
            <div class="color-division" style="padding: 0.75rem; background: var(--bg-secondary); border-radius: 8px; border: 2px solid var(--border-color);">
                <div class="form-group" style="margin-bottom: 0.5rem;">
                    <label style="font-size: 0.9rem;">اللون ${i + 1}:</label>
                    <input type="text" class="color-name-${i}" placeholder="أدخل اللون" style="padding: 0.5rem; width: 100%;" onchange="checkColorInventory(this)">
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label style="font-size: 0.9rem;">الكمية (كجم):</label>
                    <input type="number" step="0.1" class="color-weight-${i}" value="${perDivision}" style="padding: 0.5rem; width: 100%;" onchange="checkColorInventory(this)">
                </div>
                <div class="color-status-${i}" style="margin-top: 0.5rem; font-size: 0.85rem;"></div>
            </div>
        `;
    }

    html += '</div>';
    colorsContainer.innerHTML = html;
}

function checkColorInventory(input) {
    const colorDiv = input.closest('.color-division');
    if (!colorDiv) return;

    const item = input.closest('.invoice-item');
    const product = item.querySelector('.item-product')?.value;

    const colorNameInput = colorDiv.querySelector('[class^="color-name-"]');
    const colorWeightInput = colorDiv.querySelector('[class^="color-weight-"]');
    const statusDiv = colorDiv.querySelector('[class^="color-status-"]');

    if (!colorNameInput || !colorWeightInput || !statusDiv || !product) return;

    const color = colorNameInput.value;
    const weight = parseFloat(colorWeightInput.value) || 0;

    if (!color || !product) {
        statusDiv.innerHTML = '';
        return;
    }

    const availableItems = inventory.filter(inv => 
        inv.product.toLowerCase() === product.toLowerCase() && 
        inv.color.toLowerCase() === color.toLowerCase()
    );

    const totalAvailable = availableItems.reduce((sum, inv) => sum + parseFloat(inv.weight || 0), 0);

    if (availableItems.length === 0) {
        statusDiv.innerHTML = `<span style="color: #FF4D4F; font-weight: bold;">⚠️ غير متوفر</span>`;
    } else if (totalAvailable < 10) {
        statusDiv.innerHTML = `<span style="color: #FF4D4F; font-weight: bold;">⚠️ قليل: ${totalAvailable.toFixed(2)} كجم</span>`;
    } else if (weight > totalAvailable) {
        statusDiv.innerHTML = `<span style="color: #FAAD14; font-weight: bold;">⚠️ متوفر: ${totalAvailable.toFixed(2)} كجم</span>`;
    } else if (totalAvailable < 50) {
        statusDiv.innerHTML = `<span style="color: #FAAD14; font-weight: bold;">متوفر: ${totalAvailable.toFixed(2)} كجم</span>`;
    } else {
        statusDiv.innerHTML = `<span style="color: #52C41A; font-weight: bold;">✓ متوفر: ${totalAvailable.toFixed(2)} كجم</span>`;
    }
}

function addInvoiceItem() {
    const container = document.getElementById('invoiceItems');
    const newItem = document.createElement('div');
    newItem.className = 'invoice-item';
    newItem.innerHTML = `
        <div class="invoice-item-row">
            <div class="form-group">
                <label>الصنف:</label>
                <input type="text" class="item-product" oninput="checkInventoryStatus(this)" required>
            </div>
            <div class="form-group">
                <label>اللون:</label>
                <input type="text" class="item-color" oninput="checkInventoryStatus(this)" required>
            </div>
            <div class="form-group">
                <label>الوزن (كجم/جم):</label>
                <input type="number" step="0.001" class="item-weight" oninput="checkInventoryStatus(this)" placeholder="مثال: 2.950" required>
            </div>
            <div class="form-group">
                <label>السعر للكيلو:</label>
                <input type="number" step="0.01" class="item-price" oninput="calculateInvoiceTotal()" required>
            </div>
            <button type="button" onclick="this.parentElement.parentElement.remove(); calculateInvoiceTotal();" class="btn-danger btn-delete-item"><i class="fa fa-trash"></i></button>
        </div>
        <div class="inventory-alert" style="margin: 0.75rem 0; padding: 0.75rem; border-radius: 8px; font-weight: 600;"></div>
    `;
    container.appendChild(newItem);
    setupInvoiceItemsAutocomplete();
}

let deleteCallback = null;
let deleteElement = null;

function confirmDelete(element, action) {
    deleteElement = element;
    deleteCallback = action;
    
    let message = 'هل أنت متأكد من الحذف؟';
    if (action === 'removePartner') {
        message = 'هل أنت متأكد من حذف هذا المتجر؟';
    } else if (action === 'removePaymentMethod') {
        message = 'هل أنت متأكد من حذف طريقة الدفع هذه؟';
    }
    
    document.getElementById('deleteMessage').textContent = message;
    document.getElementById('generalDeleteCode').value = '';
    document.getElementById('generalDeleteModal').classList.add('show');
}

function confirmGeneralDelete() {
    const code = document.getElementById('generalDeleteCode').value;
    if (code === '01116279817') {
        if (deleteCallback === 'removePartner') {
            const index = deleteElement;
            partners.splice(index, 1);
            saveData();
            displayPartners();
            showNotification('تم حذف المتجر بنجاح', 'success');
        } else if (deleteCallback === 'removePaymentMethod') {
            const index = deleteElement;
            settings.customPaymentMethods.splice(index, 1);
            saveData();
            loadPaymentMethodsSettings();
            updatePaymentMethodsEverywhere();
            showNotification('تم حذف طريقة الدفع', 'success');
        } else if (deleteCallback === 'deleteInventoryItem') {
            const index = deleteElement;
            deleteInventoryItem(index);
        }
        closeGeneralDeleteModal();
    } else {
        showNotification('الرقم السري غير صحيح', 'error');
        document.getElementById('generalDeleteCode').value = '';
    }
}

function closeGeneralDeleteModal() {
    document.getElementById('generalDeleteModal').classList.remove('show');
    deleteCallback = null;
    deleteElement = null;
}

// إضافة autocomplete لأسماء العملاء
document.addEventListener('DOMContentLoaded', function() {
    const customerNameInput = document.getElementById('customerName');
    if (customerNameInput) {
        setupAutocomplete(customerNameInput, getCustomerSuggestions);
    }
});

function getCustomerSuggestions() {
    const customers = [...new Set(invoices.map(inv => inv.customer))];
    return customers;
}

// تحديث المخزون تلقائياً عند التعديل
function updateInventoryEverywhere(inventoryItem) {
    // تحديث في يارن تو داير
    yarnToDyer.forEach(item => {
        if (item.material === inventoryItem.product && 
            item.color === inventoryItem.color && 
            item.status === 'قيد الانتظار') {
            item.material = inventoryItem.product;
            item.color = inventoryItem.color;
        }
    });
    
    saveData();
    displayYarnToDyer();
}

// إعداد الاقتراحات التلقائية لبنود الفاتورة
function setupInvoiceItemsAutocomplete() {
    document.querySelectorAll('.item-product').forEach(input => {
        if (!input.dataset.autocompleteSetup) {
            setupAutocomplete(input, getProductSuggestions);
            input.dataset.autocompleteSetup = 'true';
            
            input.addEventListener('input', function() {
                const item = this.closest('.invoice-item');
                const colorInput = item?.querySelector('.item-color');
                if (colorInput && this.value) {
                    colorInput.dataset.autocompleteSetup = '';
                    setupAutocomplete(colorInput, getColorSuggestions, this.value);
                    colorInput.dataset.autocompleteSetup = 'true';
                }
            });
        }
    });
    
    document.querySelectorAll('.item-color').forEach(input => {
        if (!input.dataset.autocompleteSetup) {
            const item = input.closest('.invoice-item');
            const productInput = item?.querySelector('.item-product');
            
            input.addEventListener('focus', function() {
                const product = productInput?.value;
                if (product) {
                    this.dataset.autocompleteSetup = '';
                    setupAutocomplete(this, getColorSuggestions, product);
                    this.dataset.autocompleteSetup = 'true';
                }
            });
            
            if (productInput?.value) {
                setupAutocomplete(input, getColorSuggestions, productInput.value);
                input.dataset.autocompleteSetup = 'true';
            }
        }
    });
}

function checkInventoryStatus(element) {
    const item = element.closest('.invoice-item');
    if (!item) return;

    const productInput = item.querySelector('.item-product');
    const colorInput = item.querySelector('.item-color');
    const weightInput = item.querySelector('.item-weight');
    const alertDiv = item.querySelector('.inventory-alert');

    const product = productInput?.value || '';
    const color = colorInput?.value || '';
    const weight = parseFloat(weightInput?.value) || 0;

    if (!alertDiv) return;

    // التحقق فقط إذا كان هناك صنف ولون
    if (!product && !color) {
        alertDiv.innerHTML = '';
        alertDiv.style.display = 'none';
        return;
    }

    // إذا كان هناك صنف ولون، نقوم بالفحص
    if (product && color) {
        alertDiv.style.display = 'block';

        const availableItems = inventory.filter(inv => 
            inv.product.toLowerCase() === product.toLowerCase() && 
            inv.color.toLowerCase() === color.toLowerCase()
        );

        const totalAvailable = availableItems.reduce((sum, inv) => sum + parseFloat(inv.weight || 0), 0);

        let alertMessage = '';
        let alertColor = '';
        let bgColor = '';

        if (availableItems.length === 0 || totalAvailable === 0) {
            alertMessage = '⚠️ غير متوفر في المخزون';
            alertColor = '#FF4D4F';
            bgColor = '#fff5f5';
        } else if (totalAvailable < 10) {
            alertMessage = `⚠️ كمية قليلة جداً - متوفر: ${totalAvailable.toFixed(2)} كجم`;
            alertColor = '#FF4D4F';
            bgColor = '#fff5f5';
        } else if (weight > 0 && weight > totalAvailable) {
            alertMessage = `⚠️ الكمية المطلوبة أكبر من المتوفر - متوفر: ${totalAvailable.toFixed(2)} كجم فقط`;
            alertColor = '#FAAD14';
            bgColor = '#fffbf0';
        } else if (totalAvailable < 50) {
            alertMessage = `⚠️ كمية محدودة - متوفر: ${totalAvailable.toFixed(2)} كجم`;
            alertColor = '#FAAD14';
            bgColor = '#fffbf0';
        } else {
            alertMessage = `✓ متوفر - الكمية: ${totalAvailable.toFixed(2)} كجم`;
            alertColor = '#52C41A';
            bgColor = '#f6ffed';
        }

        alertDiv.innerHTML = `<span style="color: ${alertColor};">${alertMessage}</span>`;
        alertDiv.style.background = bgColor;
        alertDiv.style.border = `2px solid ${alertColor}`;
    }
    
    calculateInvoiceTotal();
}

// دالة للحصول على اقتراحات الأصناف
function getProductSuggestions() {
    const products = [...new Set(inventory.map(item => item.product))];
    return products;
}

// دالة للحصول على اقتراحات الألوان بناءً على الصنف
function getColorSuggestions(product) {
    if (!product) return [];
    const colors = inventory
        .filter(item => item.product.toLowerCase() === product.toLowerCase())
        .map(item => item.color);
    return [...new Set(colors)];
}

// إضافة الاقتراحات التلقائية للإدخال
function setupAutocomplete(input, getSuggestionsFunc, additionalParam = null) {
    let currentFocus = -1;
    
    input.addEventListener('input', function() {
        closeAllLists();
        currentFocus = -1;
        
        const val = this.value;
        if (!val) return;
        
        const suggestions = additionalParam ? getSuggestionsFunc(additionalParam) : getSuggestionsFunc();
        const filteredSuggestions = suggestions.filter(s => 
            s.toLowerCase().includes(val.toLowerCase())
        );
        
        if (filteredSuggestions.length === 0) return;
        
        const listDiv = document.createElement('div');
        listDiv.className = 'autocomplete-items';
        listDiv.style.cssText = `
            position: absolute;
            background: white;
            border: 2px solid var(--primary-color);
            border-top: none;
            z-index: 99;
            max-height: 200px;
            overflow-y: auto;
            border-radius: 0 0 8px 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            width: ${input.offsetWidth}px;
        `;
        
        this.parentNode.style.position = 'relative';
        this.parentNode.appendChild(listDiv);
        
        filteredSuggestions.forEach((suggestion, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'autocomplete-item';
            itemDiv.style.cssText = `
                padding: 10px;
                cursor: pointer;
                border-bottom: 1px solid #ddd;
                transition: background 0.2s;
            `;
            itemDiv.innerHTML = suggestion;
            itemDiv.addEventListener('click', function() {
                input.value = suggestion;
                closeAllLists();
                checkInventoryStatus(input);
            });
            itemDiv.addEventListener('mouseenter', function() {
                this.style.background = 'var(--bg-hover)';
            });
            itemDiv.addEventListener('mouseleave', function() {
                this.style.background = 'white';
            });
            listDiv.appendChild(itemDiv);
        });
    });
    
    input.addEventListener('keydown', function(e) {
        const list = this.parentNode.querySelector('.autocomplete-items');
        if (!list) return;
        const items = list.getElementsByTagName('div');
        
        if (e.keyCode === 40) { // Down arrow
            currentFocus++;
            addActive(items);
            e.preventDefault();
        } else if (e.keyCode === 38) { // Up arrow
            currentFocus--;
            addActive(items);
            e.preventDefault();
        } else if (e.keyCode === 13) { // Enter
            e.preventDefault();
            if (currentFocus > -1 && items[currentFocus]) {
                items[currentFocus].click();
            }
        }
    });
    
    function addActive(items) {
        if (!items) return;
        removeActive(items);
        if (currentFocus >= items.length) currentFocus = 0;
        if (currentFocus < 0) currentFocus = items.length - 1;
        items[currentFocus].style.background = 'var(--primary-color)';
        items[currentFocus].style.color = 'white';
    }
    
    function removeActive(items) {
        for (let i = 0; i < items.length; i++) {
            items[i].style.background = 'white';
            items[i].style.color = 'var(--text-primary)';
        }
    }
    
    function closeAllLists() {
        const lists = document.getElementsByClassName('autocomplete-items');
        Array.from(lists).forEach(list => list.remove());
    }
    
    document.addEventListener('click', function(e) {
        if (e.target !== input) {
            closeAllLists();
        }
    });
}

function checkSimpleInventory(element) {
    checkInventoryStatus(element);
}


function checkInventoryAvailability(element) {
    const item = element.closest('.invoice-item');
    if (!item) return;

    const product = item.querySelector('.item-product')?.value;
    const color = item.querySelector('.item-color')?.value;
    const weight = parseFloat(item.querySelector('.item-weight').value) || 0;
    const statusDiv = item.querySelector('.item-status');

    if (!statusDiv || !product || !color) return;

    const availableItems = inventory.filter(inv => 
        inv.product.toLowerCase() === product.toLowerCase() && 
        inv.color.toLowerCase() === color.toLowerCase()
    );

    const totalAvailable = availableItems.reduce((sum, inv) => sum + parseFloat(inv.weight || 0), 0);

    if (availableItems.length === 0) {
        statusDiv.innerHTML = `<span style="color: #FF4D4F; font-weight: bold;">⚠️ غير متوفر في المخزون</span>`;
        statusDiv.style.background = '#fff5f5';
        statusDiv.style.border = '2px solid #FF4D4F';
    } else if (totalAvailable < 10) {
        statusDiv.innerHTML = `<span style="color: #FF4D4F; font-weight: bold;">⚠️ كمية قليلة جداً - متوفر: ${totalAvailable.toFixed(2)} كجم</span>`;
        statusDiv.style.background = '#fff5f5';
        statusDiv.style.border = '2px solid #FF4D4F';
    } else if (weight > totalAvailable) {
        statusDiv.innerHTML = `<span style="color: #FAAD14; font-weight: bold;">⚠️ الكمية المطلوبة أكبر - متوفر: ${totalAvailable.toFixed(2)} كجم فقط</span>`;
        statusDiv.style.background = '#fffbf0';
        statusDiv.style.border = '2px solid #FAAD14';
    } else if (totalAvailable < 50) {
        statusDiv.innerHTML = `<span style="color: #FAAD14; font-weight: bold;">⚠️ كمية محدودة - متوفر: ${totalAvailable.toFixed(2)} كجم</span>`;
        statusDiv.style.background = '#fffbf0';
        statusDiv.style.border = '2px solid #FAAD14';
    } else {
        statusDiv.innerHTML = `<span style="color: #52C41A; font-weight: bold;">✓ متوفر - الكمية: ${totalAvailable.toFixed(2)} كجم</span>`;
        statusDiv.style.background = '#f6ffed';
        statusDiv.style.border = '2px solid #52C41A';
    }
}

function calculateInvoiceTotal() {
    const items = document.querySelectorAll('.invoice-item');
    let total = 0;

    items.forEach(item => {
        const weight = parseFloat(item.querySelector('.item-weight').value) || 0;
        const price = parseFloat(item.querySelector('.item-price').value) || 0;
        total += weight * price;
    });

    document.getElementById('invoiceTotal').textContent = total.toFixed(2);
}

// ===== المخزون =====
function displayInventory() {
    const tbody = document.querySelector('#inventoryTable tbody');
    tbody.innerHTML = '';

    inventory.forEach((item, index) => {
        const weight = parseFloat(item.weight);
        const isFinished = weight <= 0;
        const isLow = weight > 0 && weight < 10;
        
        const row = tbody.insertRow();
        if (isFinished) {
            row.style.backgroundColor = '#fff5f5';
        } else if (isLow) {
            row.style.backgroundColor = '#fffbf0';
        }
        
        row.innerHTML = `
            <td>${item.product}</td>
            <td>${item.color}</td>
            <td>${item.stage}</td>
            <td>
                ${weight.toFixed(2)}
                ${isFinished ? '<span style="color: #FF4D4F; font-weight: 700; margin-right: 0.5rem;">✖ خلص</span>' : ''}
                ${isLow ? '<span style="color: #FAAD14; font-weight: 700; margin-right: 0.5rem;">⚠ قليل</span>' : ''}
            </td>
            <td>${item.source}</td>
            <td>${item.date}</td>
            <td>
                <button onclick="viewInventoryItem(${index})" class="btn-secondary btn-sm" title="عرض"><i class="fa fa-eye"></i></button>
                <button onclick="editInventoryItem(${index})" class="btn-primary btn-sm" title="تعديل"><i class="fa fa-edit"></i></button>
                <button onclick="confirmDeleteInventoryItem(${index})" class="btn-danger btn-sm" title="حذف"><i class="fa fa-trash"></i></button>
            </td>
        `;
    });
}

function confirmDeleteInventoryItem(index) {
    deleteElement = index;
    deleteCallback = 'deleteInventoryItem';
    
    document.getElementById('deleteMessage').textContent = 'هل أنت متأكد من حذف هذا العنصر من المخزون؟';
    document.getElementById('generalDeleteCode').value = '';
    document.getElementById('generalDeleteModal').classList.add('show');
}

function deleteInventoryItem(index) {
    const item = inventory[index];
    if (!item) return;

    // التحقق من أن المصدر من متجر
    const isFromPartner = item.source && item.source.includes('من متجر:');
    let partnerName = null;
    
    if (isFromPartner) {
        const match = item.source.match(/من متجر: ([^-]+)/);
        if (match) {
            partnerName = match[1].trim();
        }
    }

    // حذف العنصر من المخزون
    inventory.splice(index, 1);

    // إذا كان من متجر، نحذف الفاتورة المرتبطة
    if (isFromPartner && partnerName) {
        // البحث عن الفاتورة المرتبطة بهذا الصنف من المتجر
        const relatedInvoiceIndex = invoices.findIndex(inv => 
            inv.customer.toLowerCase() === partnerName.toLowerCase() &&
            inv.invoiceType === 'outgoing' &&
            inv.status !== 'ملغي' &&
            inv.items && inv.items.some(invItem => 
                invItem.product.toLowerCase() === item.product.toLowerCase() &&
                invItem.color.toLowerCase() === item.color.toLowerCase()
            )
        );

        if (relatedInvoiceIndex !== -1) {
            // حذف الفاتورة
            invoices.splice(relatedInvoiceIndex, 1);
            showNotification('تم حذف العنصر من المخزون والفاتورة المرتبطة من حساب المتجر', 'success');
        } else {
            showNotification('تم حذف العنصر من المخزون', 'success');
        }
    } else {
        showNotification('تم حذف العنصر من المخزون بنجاح', 'success');
    }

    saveData();
    displayInventory();
    displayCustomerStatement();
    displayPartners();
}

function viewInventoryItem(index) {
    const item = inventory[index];
    if (!item) return;

    // التحقق من أن المصدر من متجر
    const isFromPartner = item.source && item.source.includes('من متجر:');
    let partnerName = null;
    
    if (isFromPartner) {
        const match = item.source.match(/من متجر: ([^-]+)/);
        if (match) {
            partnerName = match[1].trim();
        }
    }

    const content = `
        <h2>تفاصيل الصنف</h2>
        <div style="padding: 1.5rem; background: var(--bg-secondary); border-radius: 12px; margin: 1rem 0;">
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>الصنف:</strong> ${item.product}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>اللون:</strong> ${item.color}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>المرحلة:</strong> ${item.stage}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>الكمية:</strong> <span style="color: var(--primary-color); font-weight: 700;">${parseFloat(item.weight).toFixed(2)} كجم</span></p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>المصدر:</strong> ${item.source}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>التاريخ:</strong> ${item.date}</p>
            ${item.notes ? `<p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>ملاحظات:</strong> ${item.notes}</p>` : ''}
        </div>
        
        ${isFromPartner && partnerName ? `
            <div style="background: #fffbf0; padding: 1rem; border-radius: 8px; border: 2px solid #FAAD14; margin: 1rem 0;">
                <h4 style="color: #FAAD14; margin-bottom: 0.5rem;">خيارات الإرجاع:</h4>
                <p style="margin-bottom: 1rem;">هذا الصنف من متجر ${partnerName}. يمكنك إرجاعه للمتجر:</p>
                <button onclick="returnInventoryItemToPartner(${index}, '${partnerName}')" class="btn-primary" style="width: 100%;">
                    <i class="fa fa-store"></i> إرجاع للمتجر
                </button>
            </div>
        ` : ''}
        
        <button onclick="closeModal('inventoryViewModal')" class="btn-secondary">إغلاق</button>
    `;

    document.getElementById('inventoryViewContent').innerHTML = content;
    showModal('inventoryViewModal');
}

function editInventoryItem(index) {
    const item = inventory[index];
    if (!item) return;

    const content = `
        <h2>تعديل بيانات الصنف</h2>
        <form id="editInventoryForm" style="padding: 1rem;">
            <div class="form-group">
                <label>الصنف:</label>
                <input type="text" id="editProduct" value="${item.product}" required style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px;">
            </div>
            <div class="form-group">
                <label>اللون:</label>
                <input type="text" id="editColor" value="${item.color}" required style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px;">
            </div>
            <div class="form-group">
                <label>المرحلة:</label>
                <select id="editStage" required style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px;">
                    <option value="مرحلة 1" ${item.stage === 'مرحلة 1' ? 'selected' : ''}>مرحلة 1</option>
                    <option value="مرحلة 2" ${item.stage === 'مرحلة 2' ? 'selected' : ''}>مرحلة 2</option>
                    <option value="مرحلة 3" ${item.stage === 'مرحلة 3' ? 'selected' : ''}>مرحلة 3</option>
                </select>
            </div>
            <div class="form-group">
                <label>الكمية (كجم):</label>
                <input type="number" step="0.1" id="editWeight" value="${item.weight}" required style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px;">
            </div>
            <div class="form-group">
                <label>المصدر:</label>
                <input type="text" id="editSource" value="${item.source}" required style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px;">
            </div>
            <div class="form-group">
                <label>التاريخ:</label>
                <input type="date" id="editDate" value="${item.date}" required style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px;">
            </div>
            <div class="form-group">
                <label>ملاحظات:</label>
                <textarea id="editNotes" style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px; min-height: 80px;">${item.notes || ''}</textarea>
            </div>
            <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                <button type="submit" class="btn-primary" style="flex: 1;"><i class="fa fa-save"></i> حفظ التعديلات</button>
                <button type="button" onclick="closeModal('inventoryEditModal')" class="btn-secondary" style="flex: 1;"><i class="fa fa-times"></i> إلغاء</button>
            </div>
        </form>
    `;

    document.getElementById('inventoryEditContent').innerHTML = content;
    showModal('inventoryEditModal');

    document.getElementById('editInventoryForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const updatedItem = {
            product: document.getElementById('editProduct').value,
            color: document.getElementById('editColor').value,
            stage: document.getElementById('editStage').value,
            weight: parseFloat(document.getElementById('editWeight').value),
            source: document.getElementById('editSource').value,
            date: document.getElementById('editDate').value,
            notes: document.getElementById('editNotes').value
        };
        
        inventory[index] = updatedItem;
        
        updateInventoryEverywhere(updatedItem);
        displayInventory();
        closeModal('inventoryEditModal');
        showNotification('تم تعديل البيانات بنجاح وتحديث جميع الصفحات', 'success');
    });
}

// ===== الغزل =====
function displayYarnPurchases(searchTerm = '') {
    const tbody = document.querySelector('#yarnPurchasesTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    let filteredPurchases = yarnPurchases.filter(purchase => {
        if (searchTerm) {
            return purchase.materialType.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   purchase.number.toString().includes(searchTerm);
        }
        return true;
    });

    filteredPurchases.forEach((purchase, index) => {
        const row = tbody.insertRow();
        const remaining = parseFloat(purchase.totalPrice) - parseFloat(purchase.paidAmount || 0);
        const status = remaining <= 0 ? 'مدفوع ✓' : 'معلق';

        row.innerHTML = `
            <td>${purchase.number}</td>
            <td>${purchase.date}</td>
            <td>${purchase.materialType}</td>
            <td>${parseFloat(purchase.quantity).toFixed(2)}</td>
            <td>${parseFloat(purchase.unitPrice).toFixed(2)}</td>
            <td>${parseFloat(purchase.totalPrice).toFixed(2)}</td>
            <td>${parseFloat(purchase.paidAmount || 0).toFixed(2)}</td>
            <td>${remaining.toFixed(2)}</td>
            <td><span class="status-badge status-${status.includes('✓') ? 'paid' : 'pending'}">${status}</span></td>
            <td>
                <button onclick="viewYarnPurchase(${index})" class="btn-secondary btn-sm" title="عرض"><i class="fa fa-eye"></i></button>
            </td>
        `;
    });
}

function viewYarnPurchase(index) {
    const purchase = yarnPurchases[index];
    if (!purchase) return;

    const remaining = parseFloat(purchase.totalPrice) - parseFloat(purchase.paidAmount || 0);
    const status = remaining <= 0 ? 'مدفوع' : 'معلق';

    const content = `
        <h2>تفاصيل مشتريات الغزل</h2>
        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: 8px; margin: 1rem 0;">
            <p><strong>رقم الفاتورة:</strong> ${purchase.number}</p>
            <p><strong>التاريخ:</strong> ${purchase.date}</p>
            <p><strong>نوع الخامة:</strong> ${purchase.materialType}</p>
            <p><strong>الكمية:</strong> ${parseFloat(purchase.quantity).toFixed(2)} كجم</p>
            <p><strong>سعر الكيلو:</strong> ${parseFloat(purchase.unitPrice).toFixed(2)} ج.م</p>
            <p><strong>السعر الإجمالي:</strong> ${parseFloat(purchase.totalPrice).toFixed(2)} ج.م</p>
            <p><strong>المبلغ المدفوع:</strong> ${parseFloat(purchase.paidAmount || 0).toFixed(2)} ج.م</p>
            <p><strong>المتبقي:</strong> ${remaining.toFixed(2)} ج.م</p>
            <p><strong>الحالة:</strong> <span class="status-badge status-${status === 'مدفوع' ? 'paid' : 'pending'}">${status}</span></p>
        </div>
        <button onclick="closeModal('invoiceViewModal')" class="btn-primary">إغلاق</button>
    `;

    document.getElementById('invoiceViewContent').innerHTML = content;
    showModal('invoiceViewModal');
}

function displayYarnToDyer(searchTerm = '') {
    const tbody = document.querySelector('#yarnToDyerTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    let filteredItems = yarnToDyer.filter(item => {
        if (searchTerm) {
            return item.dyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   item.material.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   item.color.toLowerCase().includes(searchTerm.toLowerCase());
        }
        return true;
    });

    filteredItems.forEach((item, index) => {
        const row = tbody.insertRow();
        const status = item.status || 'قيد الانتظار';
        const statusDisplay = status === 'مستلم' ? 'مستلم ✓' : status;
        row.innerHTML = `
            <td>${item.date}</td>
            <td>${item.dyerName}</td>
            <td>${item.material}</td>
            <td>${item.color}</td>
            <td>${parseFloat(item.quantity).toFixed(2)}</td>
            <td><span class="status-badge status-${status === 'مستلم' ? 'paid' : 'pending'}">${statusDisplay}</span></td>
            <td>
                <button onclick="viewYarnToDyer(${index})" class="btn-secondary btn-sm" title="عرض"><i class="fa fa-eye"></i></button>
            </td>
        `;
    });
}

function viewYarnToDyer(index) {
    const item = yarnToDyer[index];
    if (!item) return;

    const status = item.status || 'قيد الانتظار';

    const content = `
        <h2>تفاصيل تسليم للمصبغة</h2>
        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: 8px; margin: 1rem 0;">
            <p><strong>التاريخ:</strong> ${item.date}</p>
            <p><strong>اسم المصبغة:</strong> ${item.dyerName}</p>
            <p><strong>نوع الخامة:</strong> ${item.material}</p>
            <p><strong>اللون المطلوب:</strong> ${item.color}</p>
            <p><strong>الكمية:</strong> ${parseFloat(item.quantity).toFixed(2)} كجم</p>
            ${item.notes ? `<p><strong>ملاحظات:</strong> ${item.notes}</p>` : ''}
            <p><strong>الحالة:</strong> <span class="status-badge status-${status === 'مستلم' ? 'paid' : 'pending'}">${status}</span></p>
        </div>
        <button onclick="closeModal('invoiceViewModal')" class="btn-primary">إغلاق</button>
    `;

    document.getElementById('invoiceViewContent').innerHTML = content;
    showModal('invoiceViewModal');
}

// ===== المصبغة =====
function displayDyerReceipts(searchTerm = '') {
    const tbody = document.querySelector('#dyerTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    let filteredReceipts = dyerReceipts.filter(receipt => {
        if (searchTerm) {
            return receipt.dyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   receipt.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   receipt.color.toLowerCase().includes(searchTerm.toLowerCase());
        }
        return true;
    });

    filteredReceipts.forEach((receipt, index) => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${receipt.dyerName}</td>
            <td>${receipt.date}</td>
            <td>${receipt.product}</td>
            <td>${receipt.color}</td>
            <td>${receipt.stage}</td>
            <td>${parseFloat(receipt.weight).toFixed(2)}</td>
            <td>
                <button onclick="viewDyerReceipt(${index})" class="btn-secondary btn-sm" title="عرض"><i class="fa fa-eye"></i></button>
            </td>
        `;
    });
}

function viewDyerReceipt(index) {
    const receipt = dyerReceipts[index];
    if (!receipt) return;

    const content = `
        <h2>تفاصيل استلام من المصبغة</h2>
        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: 8px; margin: 1rem 0;">
            <p><strong>اسم المصبغة:</strong> ${receipt.dyerName}</p>
            <p><strong>التاريخ:</strong> ${receipt.date}</p>
            <p><strong>الصنف:</strong> ${receipt.product}</p>
            <p><strong>اللون:</strong> ${receipt.color}</p>
            <p><strong>المرحلة:</strong> ${receipt.stage}</p>
            <p><strong>الكمية:</strong> ${parseFloat(receipt.weight).toFixed(2)} كجم</p>
        </div>
        <button onclick="closeModal('invoiceViewModal')" class="btn-primary">إغلاق</button>
    `;

    document.getElementById('invoiceViewContent').innerHTML = content;
    showModal('invoiceViewModal');
}

function loadDyerNamesForReceipt() {
    const select = document.getElementById('dyerNameSelect');
    select.innerHTML = '<option value="">اختر المصبغة</option>';

    const dyerNames = [...new Set(yarnToDyer.map(item => item.dyerName))];
    dyerNames.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
    });
}

function loadDyerDeliveries() {
    const dyerName = document.getElementById('dyerNameSelect').value;
    const select = document.getElementById('dyerDeliverySelect');
    select.innerHTML = '<option value="">اختر الفاتورة</option>';

    if (!dyerName) return;

    yarnToDyer.forEach((item, index) => {
        if (item.dyerName === dyerName && item.status === 'قيد الانتظار') {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = `${item.date} - ${item.material} - ${item.color} - ${item.quantity} كجم`;
            select.appendChild(option);
        }
    });
}

function fillReceiptFromDelivery() {
    const deliveryIndex = document.getElementById('dyerDeliverySelect').value;

    if (!deliveryIndex) return;

    const delivery = yarnToDyer[deliveryIndex];

    document.getElementById('dyerProduct').value = delivery.material;
    document.getElementById('dyerColor').value = delivery.color;
    document.getElementById('dyerStage').value = 'مرحلة ' + delivery.stage;
    document.getElementById('dyerWeight').value = delivery.quantity;
    document.getElementById('dyerNotes').value = delivery.notes || '';
}

// ===== كشف الحساب =====
function displayCustomerStatement() {
    const tbody = document.querySelector('#customerStatementTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const searchTerm = document.getElementById('customerSearch')?.value.toLowerCase() || '';

    let filteredInvoices = invoices.filter(invoice => {
        if (invoice.status === 'ملغي') return false;
        
        if (searchTerm) {
            return invoice.customer.toLowerCase().includes(searchTerm) ||
                   invoice.number.toString().includes(searchTerm);
        }
        
        return true;
    });

    // جمع الفواتير حسب اسم العميل
    const customerGroups = {};
    filteredInvoices.forEach(invoice => {
        const customerName = invoice.customer;
        if (!customerGroups[customerName]) {
            customerGroups[customerName] = [];
        }
        customerGroups[customerName].push(invoice);
    });

    // عرض الفواتير المجمعة
    Object.keys(customerGroups).forEach(customerName => {
        const customerInvoices = customerGroups[customerName];
        const totalAmount = customerInvoices.reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0);
        
        // عرض التفاصيل في أعمدة منظمة (نفس طريقة الطباعة)
        let invoiceNumbers = '';
        let products = '';
        let colors = '';
        let weights = '';
        let prices = '';
        
        customerInvoices.forEach(inv => {
            if (inv.items) {
                inv.items.forEach(item => {
                    invoiceNumbers += `<div style="padding: 0.5rem; border-bottom: 1px solid #dee2e6; font-weight: 700;">${inv.number}</div>`;
                    products += `<div style="padding: 0.5rem; border-bottom: 1px solid #dee2e6; font-weight: 700;">${item.product}</div>`;
                    colors += `<div style="padding: 0.5rem; border-bottom: 1px solid #dee2e6; font-weight: 700;">${item.color}</div>`;
                    weights += `<div style="padding: 0.5rem; border-bottom: 1px solid #dee2e6; font-weight: 700;">${parseFloat(item.weight).toFixed(2)} كجم</div>`;
                    prices += `<div style="padding: 0.5rem; border-bottom: 1px solid #dee2e6; font-weight: 700;">${parseFloat(item.price).toFixed(2)} ج.م</div>`;
                });
            }
        });
        
        const row = tbody.insertRow();
        row.innerHTML = `
            <td><input type="checkbox" class="customer-checkbox" data-customer="${customerName}" onchange="updateSelectedStatementCount()"></td>
            <td><div style="max-height: 200px; overflow-y: auto; border: 1px solid #dee2e6; border-radius: 4px;">${invoiceNumbers}</div></td>
            <td><div style="max-height: 200px; overflow-y: auto; border: 1px solid #dee2e6; border-radius: 4px;">${products}</div></td>
            <td><div style="max-height: 200px; overflow-y: auto; border: 1px solid #dee2e6; border-radius: 4px;">${colors}</div></td>
            <td><div style="max-height: 200px; overflow-y: auto; border: 1px solid #dee2e6; border-radius: 4px;">${weights}</div></td>
            <td><div style="max-height: 200px; overflow-y: auto; border: 1px solid #dee2e6; border-radius: 4px;">${prices}</div></td>
            <td style="font-weight: 700;">${customerName}</td>
            <td style="font-weight: 700; color: var(--primary-color); font-size: 1.1rem;">${totalAmount.toFixed(2)} ج.م</td>
            <td>
                <button onclick="viewCustomerInvoices('${customerName}')" class="btn-secondary btn-sm" title="عرض"><i class="fa fa-eye"></i></button>
                <button onclick="printCustomerInvoices('${customerName}')" class="btn-primary btn-sm" title="طباعة"><i class="fa fa-print"></i></button>
            </td>
        `;
    });
}

function viewCustomerInvoices(customerName) {
    const customerInvoices = invoices.filter(inv => inv.customer === customerName && inv.status !== 'ملغي');
    
    if (customerInvoices.length === 0) return;

    const partner = partners.find(p => p.name.toLowerCase() === customerName.toLowerCase());
    const isPartner = !!partner;

    let content = `
        <h2>فواتير العميل: ${customerName}</h2>
        <div style="margin-bottom: 2rem;">
            <p style="font-size: 1.2rem;"><strong>إجمالي الفواتير:</strong> ${customerInvoices.length}</p>
            <p style="font-size: 1.2rem;"><strong>المبلغ الإجمالي:</strong> ${customerInvoices.reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0).toFixed(2)} ج.م</p>
        </div>
    `;

    customerInvoices.forEach(inv => {
        const invoiceType = inv.invoiceType;
        let typeLabel = '';
        let typeColor = '';
        
        if (isPartner) {
            if (invoiceType === 'outgoing') {
                typeLabel = '🔴 خد مني';
                typeColor = '#FF4D4F';
            } else if (invoiceType === 'incoming') {
                typeLabel = '🟢 خدت منه';
                typeColor = '#52C41A';
            } else {
                typeLabel = '⚪ عادي';
                typeColor = '#6C757D';
            }
        }
        
        const itemsDetails = inv.items ? inv.items.map(item => {
            const itemTotal = parseFloat(item.weight) * parseFloat(item.price);
            return `
                <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 0.5rem; padding: 0.5rem; border-bottom: 1px solid #e0e0e0;">
                    <span><strong>${item.product}</strong></span>
                    <span>${item.color}</span>
                    <span>${parseFloat(item.weight).toFixed(2)} كجم</span>
                    <span>${parseFloat(item.price).toFixed(2)} ج.م</span>
                    <span style="font-weight: bold; color: var(--primary-color);">${itemTotal.toFixed(2)} ج.م</span>
                </div>
            `;
        }).join('') : '';
        
        content += `
            <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem; border: 2px solid ${isPartner ? typeColor : 'var(--border-color)'};">
                <div style="display: flex; justify-content: space-between; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 2px solid var(--border-color);">
                    <h3 style="color: var(--primary-color);">فاتورة #${inv.number} ${isPartner ? `<span style="color: ${typeColor};">${typeLabel}</span>` : ''}</h3>
                    <span style="color: var(--text-secondary); font-weight: bold;">${inv.date}</span>
                </div>
                <div style="margin-bottom: 1rem;">
                    <p style="margin: 0.5rem 0;"><strong>البضاعة:</strong></p>
                    <div style="padding: 0.75rem; background: white; border-radius: 8px; font-size: 0.9rem;">
                        <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 0.5rem; padding: 0.5rem; background: var(--primary-color); color: white; border-radius: 6px; margin-bottom: 0.5rem; font-weight: bold;">
                            <span>الصنف</span>
                            <span>اللون</span>
                            <span>الوزن</span>
                            <span>السعر</span>
                            <span>الإجمالي</span>
                        </div>
                        ${itemsDetails}
                    </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: linear-gradient(135deg, #4A90E2, #357ABD); color: white; border-radius: 8px;">
                    <span style="font-size: 1.1rem; font-weight: bold;">الإجمالي:</span>
                    <span style="font-size: 1.3rem; font-weight: bold;">${parseFloat(inv.total).toFixed(2)} ج.م</span>
                </div>
            </div>
        `;
    });

    content += '<button onclick="closeModal(\'invoiceViewModal\')" class="btn-primary">إغلاق</button>';

    document.getElementById('invoiceViewContent').innerHTML = content;
    showModal('invoiceViewModal');
}

function printCustomerInvoices(customerName) {
    const customerInvoices = invoices.filter(inv => inv.customer === customerName && inv.status !== 'ملغي');
    if (customerInvoices.length > 0) {
        printMultipleInvoices(customerInvoices);
    }
}

function selectAllInvoices() {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]');
    checkboxes.forEach(cb => cb.checked = true);
    updateSelectedStatementCount();
}

function clearAllSelections() {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]');
    checkboxes.forEach(cb => cb.checked = false);
    updateSelectedStatementCount();
}

function toggleAllCheckboxes(masterCheckbox) {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]');
    checkboxes.forEach(cb => cb.checked = masterCheckbox.checked);
    updateSelectedStatementCount();
}

function printSelectedInvoices() {
    const selectedInvoicesList = [];
    document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]:checked').forEach(cb => {
        const invoiceNumber = parseInt(cb.dataset.invoice);
        const invoice = invoices.find(inv => inv.number === invoiceNumber);
        if (invoice) selectedInvoicesList.push(invoice);
    });

    if (selectedInvoicesList.length > 0) {
        printMultipleInvoices(selectedInvoicesList);
    } else {
        showNotification('لم يتم اختيار أي فواتير', 'error');
    }
}


// ===== المتاجر الشريكة =====
function displayPartners() {
    const container = document.getElementById('partnersCards');
    if (!container) return;
    container.innerHTML = '';

    if (partners.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">لا توجد متاجر مضافة حتى الآن</p>';
        return;
    }

    partners.forEach((partner, index) => {
        const card = document.createElement('button');
        card.className = 'partner-card';
        card.onclick = () => showPartnerDetails(index);
        
        card.innerHTML = `
            <i class="fa fa-store"></i>
            <span>${partner.name}</span>
        `;
        
        container.appendChild(card);
    });
}

// تحديث اسم المتجر في اللايبل عند الكتابة
document.addEventListener('DOMContentLoaded', function() {
    const partnerNameInput = document.getElementById('partnerName');
    const partnerNameLabel = document.getElementById('partnerNameLabel');
    
    if (partnerNameInput && partnerNameLabel) {
        partnerNameInput.addEventListener('input', function() {
            if (this.value.trim()) {
                partnerNameLabel.textContent = this.value;
            } else {
                partnerNameLabel.textContent = 'المتجر';
            }
        });
    }
});

function showPartnerDetails(partnerIndex) {
    const partner = partners[partnerIndex];
    if (!partner) return;

    const myInvoices = invoices.filter(inv => 
        inv.status !== 'ملغي' && 
        inv.customer.toLowerCase() === partner.name.toLowerCase() &&
        inv.invoiceType === 'outgoing'
    );
    
    const hisInvoices = invoices.filter(inv => 
        inv.status !== 'ملغي' && 
        inv.customer.toLowerCase() === partner.name.toLowerCase() &&
        inv.invoiceType === 'incoming'
    );

    const myTotal = myInvoices.reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0);
    const hisTotal = hisInvoices.reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0);

    let content = `
        <div class="partner-details-container">
            <div class="partner-details-header">
                <h2>${partner.name}</h2>
                <div class="partner-prices">
                    <span style="font-size: 1.1rem; color: var(--text-secondary);">
                        السعر: <strong style="color: var(--primary-color);">${parseFloat(partner.price).toFixed(2)} ج.م/كجم</strong>
                    </span>
                </div>
            </div>
            
            <div class="partner-details-body">
                <div class="details-section my-details">
                    <h3>أنا خدت منه</h3>
                    <div class="section-summary">
                        <div class="summary-item">
                            <span>عدد الفواتير:</span>
                            <span>${hisInvoices.length}</span>
                        </div>
                        <div class="summary-item">
                            <span>الإجمالي:</span>
                            <span>${hisTotal.toFixed(2)} ج.م</span>
                        </div>
                    </div>
                    <div class="invoices-toggle">
                        <button onclick="toggleInvoicesList('myInvoicesList')" class="btn-primary">
                            عرض الفواتير
                        </button>
                    </div>
                    <div id="myInvoicesList" class="invoices-list">
    `;

    hisInvoices.forEach(inv => {
        const itemsDetails = inv.items ? inv.items.map(item => 
            `${item.product} - ${item.color} (${item.weight} كجم)`
        ).join(', ') : '';
        
        content += `
            <div class="invoice-item-card">
                <div class="invoice-header">
                    <span>فاتورة #${inv.number}</span>
                    <span>${parseFloat(inv.total).toFixed(2)} ج.م</span>
                </div>
                <div class="invoice-details">
                    <p>التاريخ: ${inv.date}</p>
                    <p>البضاعة: ${itemsDetails}</p>
                </div>
            </div>
        `;
    });

    content += `
                    </div>
                </div>
                
                <div class="details-section his-details">
                    <h3>هو خد مني</h3>
                    <div class="section-summary">
                        <div class="summary-item">
                            <span>عدد الفواتير:</span>
                            <span>${myInvoices.length}</span>
                        </div>
                        <div class="summary-item">
                            <span>الإجمالي:</span>
                            <span>${myTotal.toFixed(2)} ج.م</span>
                        </div>
                    </div>
                    <div class="invoices-toggle">
                        <button onclick="toggleInvoicesList('hisInvoicesList')" class="btn-secondary">
                            عرض الفواتير
                        </button>
                    </div>
                    <div id="hisInvoicesList" class="invoices-list">
    `;

    myInvoices.forEach(inv => {
        const itemsDetails = inv.items ? inv.items.map(item => 
            `${item.product} - ${item.color} (${item.weight} كجم)`
        ).join(', ') : '';
        
        content += `
            <div class="invoice-item-card">
                <div class="invoice-header">
                    <span>فاتورة #${inv.number}</span>
                    <span>${parseFloat(inv.total).toFixed(2)} ج.م</span>
                </div>
                <div class="invoice-details">
                    <p>التاريخ: ${inv.date}</p>
                    <p>البضاعة: ${itemsDetails}</p>
                </div>
            </div>
        `;
    });

    content += `
                    </div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('partnerDetailsContent').innerHTML = content;
    showModal('partnerDetailsModal');
}

function toggleInvoicesList(listId) {
    const list = document.getElementById(listId);
    if (list) {
        list.classList.toggle('show');
    }
}

function editPartner(index) {
    const partner = partners[index];
    if (!partner) return;
    
    document.getElementById('partnerName').value = partner.name;
    document.getElementById('partnerPhone').value = partner.phone || '';
    document.getElementById('partnerAddress').value = partner.address || '';
    document.getElementById('partnerPrice').value = partner.price || partner.hisPrice || 0;
    document.getElementById('partnerNameLabel').textContent = partner.name;
    
    // حفظ الفهرس للتعديل
    document.getElementById('addPartnerForm').dataset.editIndex = index;
    
    showModal('addPartnerModal');
}

function deletePartner(index) {
    confirmDelete(index, 'removePartner');
}

function displayExtraItems() {
    const container = document.getElementById('extraItemsList');
    if (!container) return;
    container.innerHTML = '';

    if (extraItems.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">لا توجد بضاعة زائدة أو مطلوبة</p>';
        return;
    }

    extraItems.forEach((item, index) => {
        const card = document.createElement('button');
        card.className = 'extra-item-card';
        card.onclick = () => showExtraItemDetails(index);
        
        card.innerHTML = `
            <div class="extra-item-date">
                <i class="fa fa-calendar"></i>
                <span>${item.date}</span>
            </div>
        `;
        
        container.appendChild(card);
    });
}

function showExtraItemDetails(index) {
    const item = extraItems[index];
    if (!item) return;

    const partnerOptions = partners.map(p => 
        `<option value="${p.name}">${p.name}</option>`
    ).join('');

    const content = `
        <h2>${item.type === 'extra' ? 'بضاعة زائدة' : 'بضاعة مطلوبة'}</h2>
        <div style="padding: 1.5rem; background: var(--bg-secondary); border-radius: 12px; margin: 1rem 0;">
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>التاريخ:</strong> ${item.date}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>الصنف:</strong> ${item.product}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>اللون:</strong> ${item.color}</p>
            <p style="margin: 0.75rem 0; font-size: 1.1rem;"><strong>الكمية:</strong> ${parseFloat(item.weight).toFixed(3)} كجم</p>
            ${item.assignedTo ? `
                <p style="margin: 0.75rem 0; font-size: 1.1rem; color: var(--success-color);"><strong>تم التخصيص لـ:</strong> ${item.assignedTo}</p>
                <p style="margin: 0.75rem 0; font-size: 1.1rem; color: var(--success-color);"><strong>المبلغ:</strong> ${parseFloat(item.totalPrice).toFixed(2)} ج.م</p>
            ` : `
                <div style="margin-top: 1.5rem; padding: 1rem; background: white; border-radius: 8px;">
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">تخصيص لمتجر:</label>
                    <select id="partnerSelectModal${index}" style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 8px; margin-bottom: 1rem;">
                        <option value="">اختر المتجر</option>
                        ${partnerOptions}
                    </select>
                    <button onclick="assignExtraItemFromModal(${index})" class="btn-primary" style="width: 100%;">تخصيص</button>
                </div>
            `}
        </div>
        <button onclick="closeModal('inventoryViewModal')" class="btn-secondary">إغلاق</button>
    `;

    document.getElementById('inventoryViewContent').innerHTML = content;
    showModal('inventoryViewModal');
}

function assignExtraItemFromModal(itemIndex) {
    const selectElement = document.getElementById(`partnerSelectModal${itemIndex}`);
    const partnerName = selectElement.value;
    
    if (!partnerName) {
        showNotification('يرجى اختيار متجر', 'error');
        return;
    }

    const partner = partners.find(p => p.name === partnerName);
    if (!partner) {
        showNotification('المتجر غير موجود', 'error');
        return;
    }

    const item = extraItems[itemIndex];
    const partnerPrice = partner.price || partner.hisPrice || 0;
    const totalPrice = parseFloat(item.weight) * parseFloat(partnerPrice);

    item.assignedTo = partnerName;
    item.totalPrice = totalPrice;

    const invoice = {
        number: currentInvoiceNumber++,
        date: new Date().toISOString().split('T')[0],
        customer: partnerName,
        items: [{
            product: item.product,
            color: item.color,
            weight: item.weight,
            price: partnerPrice
        }],
        total: totalPrice,
        paid: totalPrice,
        status: 'مدفوع',
        paymentMethod: 'نقدي',
        invoiceType: 'incoming'
    };

    invoices.push(invoice);
    localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
    saveData();
    displayExtraItems();
    displayPartners();
    closeModal('inventoryViewModal');
    showNotification('تم تخصيص البضاعة وإنشاء الفاتورة', 'success');
}

function assignExtraItemToPartner(itemIndex) {
    const selectElement = document.getElementById(`partnerSelect${itemIndex}`);
    const partnerName = selectElement.value;
    
    if (!partnerName) {
        showNotification('يرجى اختيار متجر', 'error');
        return;
    }

    const partner = partners.find(p => p.name === partnerName);
    if (!partner) {
        showNotification('المتجر غير موجود', 'error');
        return;
    }

    const item = extraItems[itemIndex];
    const partnerPrice = partner.price || partner.hisPrice || 0;
    const totalPrice = parseFloat(item.weight) * parseFloat(partnerPrice);

    item.assignedTo = partnerName;
    item.totalPrice = totalPrice;

    // إنشاء فاتورة تلقائية
    const invoice = {
        number: currentInvoiceNumber++,
        date: new Date().toISOString().split('T')[0],
        customer: partnerName,
        items: [{
            product: item.product,
            color: item.color,
            weight: item.weight,
            price: partnerPrice
        }],
        total: totalPrice,
        paid: totalPrice,
        status: 'مدفوع',
        paymentMethod: 'نقدي',
        invoiceType: 'incoming'
    };

    invoices.push(invoice);
    localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
    saveData();
    displayExtraItems();
    displayPartners();
    showNotification('تم تخصيص البضاعة وإنشاء الفاتورة', 'success');
}

function saveData() {
    try {
        localStorage.setItem('invoices', JSON.stringify(invoices));
        localStorage.setItem('stores', JSON.stringify(stores));
        localStorage.setItem('inventory', JSON.stringify(inventory));
        localStorage.setItem('yarnPurchases', JSON.stringify(yarnPurchases));
        localStorage.setItem('yarnToDyer', JSON.stringify(yarnToDyer));
        localStorage.setItem('dyerReceipts', JSON.stringify(dyerReceipts));
        localStorage.setItem('settings', JSON.stringify(settings));
        localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
        localStorage.setItem('partners', JSON.stringify(partners));
        localStorage.setItem('extraItems', JSON.stringify(extraItems));
    } catch (error) {
        console.error('خطأ في حفظ البيانات:', error);
        showNotification('خطأ في حفظ البيانات', 'error');
    }
}

// نموذج إضافة متجر
document.addEventListener('DOMContentLoaded', function() {
    const partnerForm = document.getElementById('addPartnerForm');
    if (partnerForm) {
        partnerForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const name = document.getElementById('partnerName').value;
            const phone = document.getElementById('partnerPhone').value;
            const address = document.getElementById('partnerAddress').value;
            const price = parseFloat(document.getElementById('partnerPrice').value);
            const editIndex = this.dataset.editIndex;

            if (editIndex !== undefined && editIndex !== '') {
                // تعديل متجر موجود
                const index = parseInt(editIndex);
                partners[index] = {
                    ...partners[index],
                    name: name,
                    phone: phone,
                    address: address,
                    price: price
                };
                
                delete this.dataset.editIndex;
                showNotification('تم تعديل المتجر بنجاح', 'success');
            } else {
                // إضافة متجر جديد
                if (partners.find(p => p.name.toLowerCase() === name.toLowerCase())) {
                    showNotification('المتجر موجود مسبقاً', 'error');
                    return;
                }

                const partner = {
                    name: name,
                    phone: phone,
                    address: address,
                    price: price,
                    createdDate: new Date().toISOString().split('T')[0]
                };

                partners.push(partner);
                showNotification('تم إضافة المتجر بنجاح', 'success');
            }

            saveData();
            this.reset();
            document.getElementById('partnerNameLabel').textContent = 'المتجر';
            closeModal('addPartnerModal');
            displayPartners();
        });
    }
});


function filterCustomerInvoices() {
    displayCustomerStatement();
}

function updateSelectedStatementCount() {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]:checked');
    const count = checkboxes.length;
    const countDisplay = document.getElementById('selectedCount');
    const printBtn = document.getElementById('printSelectedBtn');
    
    if (countDisplay) countDisplay.textContent = count;
    if (printBtn) printBtn.disabled = count === 0;
}

function toggleAllCustomerCheckboxes(checkbox) {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]');
    checkboxes.forEach(cb => {
        cb.checked = checkbox.checked;
    });
    updateSelectedStatementCount();
}

function selectAllCustomers() {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]');
    checkboxes.forEach(cb => {
        cb.checked = true;
    });
    updateSelectedStatementCount();
}

function clearAllCustomerSelections() {
    const checkboxes = document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]');
    checkboxes.forEach(cb => {
        cb.checked = false;
    });
    updateSelectedStatementCount();
}

function printSelectedCustomers() {
    const selectedCustomers = [];
    document.querySelectorAll('#customerStatementTable tbody input[type="checkbox"]:checked').forEach(cb => {
        const customerName = cb.dataset.customer;
        const customerInvoices = invoices.filter(inv => inv.customer === customerName && inv.status !== 'ملغي');
        selectedCustomers.push(...customerInvoices);
    });

    if (selectedCustomers.length > 0) {
        printMultipleInvoices(selectedCustomers);
    } else {
        showNotification('لم يتم اختيار أي عملاء', 'error');
    }
}

function selectAllInvoices() {
    selectAllCustomers();
}

function clearAllSelections() {
    clearAllCustomerSelections();
}

function printSelectedInvoices() {
    printSelectedCustomers();
}

// ===== المرتجع =====
function displayCancelledInvoices() {
    const tbody = document.querySelector('#cancelledInvoicesTable tbody');
    tbody.innerHTML = '';

    invoices.forEach(invoice => {
        if (invoice.status === 'ملغي') {
            const partner = partners.find(p => p.name.toLowerCase() === invoice.customer.toLowerCase());
            const isFromPartner = partner && invoice.invoiceType === 'outgoing';
            const source = isFromPartner ? `من متجر: ${partner.name}` : 'من شغلي';
            
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${invoice.number}</td>
                <td>${invoice.date}</td>
                <td>${invoice.customer}</td>
                <td>${parseFloat(invoice.total || 0).toFixed(2)} ج.م</td>
                <td style="color: ${isFromPartner ? '#FF6B00' : '#52C41A'}; font-weight: bold;">${source}</td>
                <td><span class="status-badge status-cancelled">ملغي</span></td>
            `;
        }
    });
}

// نظام إدارة المرتجعات
let returnedItems = JSON.parse(localStorage.getItem('returnedItems')) || [];

function searchReturnInvoice() {
    const invoiceNumber = parseInt(document.getElementById('cancelInvoiceNumber').value);
    const invoice = invoices.find(inv => inv.number === invoiceNumber);

    if (!invoiceNumber) {
        showNotification('يرجى إدخال رقم الفاتورة', 'error');
        return;
    }

    if (!invoice) {
        showNotification('الفاتورة غير موجودة', 'error');
        return;
    }

    if (invoice.status === 'ملغي') {
        showNotification('الفاتورة ملغية مسبقاً', 'error');
        return;
    }

    showInvoiceReturnDetails(invoice);
}

function showInvoiceReturnDetails(invoice) {
    const partner = partners.find(p => p.name.toLowerCase() === invoice.customer.toLowerCase());
    const isFromPartner = partner && invoice.invoiceType === 'outgoing';
    
    let itemsHTML = '';
    if (invoice.items) {
        invoice.items.forEach((item, index) => {
            itemsHTML += `
                <div class="return-item-row" style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 120px; gap: 1rem; align-items: center; padding: 1rem; background: var(--bg-secondary); border-radius: 8px; margin-bottom: 0.75rem;">
                    <div><strong>${item.product}</strong> - ${item.color}</div>
                    <div style="text-align: center;">${parseFloat(item.weight).toFixed(2)} كجم</div>
                    <div style="text-align: center;">${parseFloat(item.price).toFixed(2)} ج.م</div>
                    <div style="text-align: center; font-weight: bold; color: var(--primary-color);">${(item.weight * item.price).toFixed(2)} ج.م</div>
                    <button onclick="returnSingleItem(${invoice.number}, ${index})" class="btn-danger btn-sm" style="width: 100%;">
                        <i class="fa fa-undo"></i> إرجاع
                    </button>
                </div>
            `;
        });
    }

    const content = `
        <h2>إرجاع فاتورة #${invoice.number}</h2>
        <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem;">
            <p style="margin: 0.5rem 0;"><strong>العميل:</strong> ${invoice.customer}</p>
            <p style="margin: 0.5rem 0;"><strong>التاريخ:</strong> ${invoice.date}</p>
            <p style="margin: 0.5rem 0;"><strong>المصدر:</strong> ${isFromPartner ? `متجر: ${partner.name}` : 'من شغلي'}</p>
            <p style="margin: 0.5rem 0;"><strong>الإجمالي:</strong> ${parseFloat(invoice.total).toFixed(2)} ج.م</p>
        </div>
        
        <h3 style="margin-bottom: 1rem;">البنود:</h3>
        ${itemsHTML}
        
        <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
            <button onclick="returnFullInvoice(${invoice.number})" class="btn-danger" style="flex: 1;">
                <i class="fa fa-undo"></i> إرجاع الفاتورة كاملة
            </button>
            <button onclick="closeModal('returnInvoiceModal')" class="btn-secondary" style="flex: 1;">
                <i class="fa fa-times"></i> إلغاء
            </button>
        </div>
    `;

    document.getElementById('returnInvoiceContent').innerHTML = content;
    showModal('returnInvoiceModal');
}

function returnSingleItem(invoiceNumber, itemIndex) {
    const invoice = invoices.find(inv => inv.number === invoiceNumber);
    if (!invoice || !invoice.items[itemIndex]) return;

    const item = invoice.items[itemIndex];
    const partner = partners.find(p => p.name.toLowerCase() === invoice.customer.toLowerCase());
    const isFromPartner = partner && invoice.invoiceType === 'outgoing';
    
    const source = isFromPartner ? `من متجر: ${partner.name}` : 'من شغلي';
    const returnDate = new Date().toISOString().split('T')[0];

    // إنشاء كارد المرتجع
    const returnedItem = {
        id: Date.now(),
        invoiceNumber: invoiceNumber,
        customer: invoice.customer,
        product: item.product,
        color: item.color,
        weight: item.weight,
        price: item.price,
        source: source,
        sourceType: isFromPartner ? 'partner' : 'own',
        partnerName: isFromPartner ? partner.name : null,
        returnDate: returnDate,
        status: 'pending', // pending, returned_to_partner, sold
        originalInvoiceDate: invoice.date
    };

    returnedItems.push(returnedItem);

    // إضافة للمخزون
    inventory.push({
        product: item.product,
        color: item.color,
        stage: 'مرحلة 3',
        weight: item.weight,
        source: `مرتجع - ${source} - فاتورة #${invoiceNumber}`,
        date: returnDate,
        notes: `مرتجع من فاتورة #${invoiceNumber} بتاريخ ${invoice.date}`
    });

    // حذف البند من الفاتورة
    invoice.items.splice(itemIndex, 1);
    
    // تحديث إجمالي الفاتورة
    if (invoice.items.length === 0) {
        invoice.status = 'ملغي';
        invoice.total = 0;
    } else {
        invoice.total = invoice.items.reduce((sum, i) => sum + (i.weight * i.price), 0);
    }

    saveData();
    localStorage.setItem('returnedItems', JSON.stringify(returnedItems));
    
    displayInventory();
    displayReturnedItems();
    closeModal('returnInvoiceModal');
    showNotification('✓ تم إرجاع البند بنجاح', 'success');
}

function returnFullInvoice(invoiceNumber) {
    const invoice = invoices.find(inv => inv.number === invoiceNumber);
    if (!invoice) return;

    const partner = partners.find(p => p.name.toLowerCase() === invoice.customer.toLowerCase());
    const isFromPartner = partner && invoice.invoiceType === 'outgoing';
    
    const source = isFromPartner ? `من متجر: ${partner.name}` : 'من شغلي';
    const returnDate = new Date().toISOString().split('T')[0];

    // إنشاء كارد لكل بند
    invoice.items.forEach(item => {
        const returnedItem = {
            id: Date.now() + Math.random(),
            invoiceNumber: invoiceNumber,
            customer: invoice.customer,
            product: item.product,
            color: item.color,
            weight: item.weight,
            price: item.price,
            source: source,
            sourceType: isFromPartner ? 'partner' : 'own',
            partnerName: isFromPartner ? partner.name : null,
            returnDate: returnDate,
            status: 'pending',
            originalInvoiceDate: invoice.date
        };

        returnedItems.push(returnedItem);

        // إضافة للمخزون
        inventory.push({
            product: item.product,
            color: item.color,
            stage: 'مرحلة 3',
            weight: item.weight,
            source: `مرتجع - ${source} - فاتورة #${invoiceNumber}`,
            date: returnDate,
            notes: `مرتجع من فاتورة #${invoiceNumber} بتاريخ ${invoice.date}`
        });
    });

    // إلغاء الفاتورة
    invoice.status = 'ملغي';

    saveData();
    localStorage.setItem('returnedItems', JSON.stringify(returnedItems));
    
    displayInventory();
    displayCancelledInvoices();
    displayReturnedItems();
    closeModal('returnInvoiceModal');
    showNotification('✓ تم إرجاع الفاتورة كاملة بنجاح', 'success');
}

function displayReturnedItems() {
    const container = document.getElementById('returnedItemsCards');
    if (!container) return;
    
    container.innerHTML = '';

    if (returnedItems.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">لا توجد مرتجعات</p>';
        return;
    }

    // عرض المرتجعات قيد الانتظار والمرتجعة للمتجر
    const visibleReturns = returnedItems.filter(item => item.status === 'pending' || item.status === 'returned_to_partner');

    visibleReturns.forEach((item, index) => {
        const isReturned = item.status === 'returned_to_partner';
        const cardColor = isReturned ? '#FF4D4F' : (item.sourceType === 'partner' ? '#FF6B00' : '#52C41A');
        
        const card = document.createElement('div');
        card.className = 'returned-item-card';
        card.style.borderColor = cardColor;
        card.style.background = isReturned ? '#fff5f5' : 'var(--bg-primary)';
        
        card.innerHTML = `
            <div class="returned-item-header">
                <h4 style="color: ${cardColor};">${isReturned ? '✓ تم الإرجاع للمتجر' : `مرتجع من فاتورة #${item.invoiceNumber}`}</h4>
                <span class="return-date">${item.returnDate}</span>
            </div>
            <div class="returned-item-body">
                <p><strong>العميل:</strong> ${item.customer}</p>
                <p><strong>الصنف:</strong> ${item.product}</p>
                <p><strong>اللون:</strong> ${item.color}</p>
                <p><strong>الوزن:</strong> ${parseFloat(item.weight).toFixed(2)} كجم</p>
                <p><strong>المصدر:</strong> <span style="color: ${cardColor}; font-weight: bold;">${item.source}</span></p>
                ${isReturned ? `<p style="color: ${cardColor}; font-weight: bold; margin-top: 0.5rem;"><i class="fa fa-check-circle"></i> تم الإرجاع بتاريخ ${item.returnedDate || item.returnDate}</p>` : ''}
            </div>
            <div class="returned-item-actions">
                <button onclick="viewReturnedItem(${returnedItems.findIndex(r => r.id === item.id)})" class="btn-secondary btn-sm" title="عرض">
                    <i class="fa fa-eye"></i>
                </button>
                ${!isReturned && item.sourceType === 'partner' ? `
                    <button onclick="returnToPartner(${visibleReturns.findIndex(r => r.id === item.id)})" class="btn-primary btn-sm" title="إرجاع للمتجر">
                        <i class="fa fa-store"></i> إرجاع للمتجر
                    </button>
                ` : ''}
            </div>
        `;
        container.appendChild(card);
    });
}

function viewReturnedItem(index) {
    const item = returnedItems.filter(i => i.status === 'pending')[index];
    if (!item) return;

    const content = `
        <h2>تفاصيل المرتجع</h2>
        <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: 12px; margin: 1rem 0;">
            <p style="margin: 0.75rem 0;"><strong>رقم الفاتورة الأصلية:</strong> #${item.invoiceNumber}</p>
            <p style="margin: 0.75rem 0;"><strong>تاريخ الفاتورة الأصلية:</strong> ${item.originalInvoiceDate}</p>
            <p style="margin: 0.75rem 0;"><strong>تاريخ الإرجاع:</strong> ${item.returnDate}</p>
            <p style="margin: 0.75rem 0;"><strong>العميل:</strong> ${item.customer}</p>
            <p style="margin: 0.75rem 0;"><strong>الصنف:</strong> ${item.product}</p>
            <p style="margin: 0.75rem 0;"><strong>اللون:</strong> ${item.color}</p>
            <p style="margin: 0.75rem 0;"><strong>الوزن:</strong> ${parseFloat(item.weight).toFixed(2)} كجم</p>
            <p style="margin: 0.75rem 0;"><strong>السعر:</strong> ${parseFloat(item.price).toFixed(2)} ج.م/كجم</p>
            <p style="margin: 0.75rem 0;"><strong>المصدر:</strong> <span style="color: ${item.sourceType === 'partner' ? '#FF6B00' : '#52C41A'}; font-weight: bold;">${item.source}</span></p>
            <p style="margin: 0.75rem 0;"><strong>الحالة:</strong> <span style="color: #FAAD14;">في المخزون - قيد الانتظار</span></p>
        </div>
        
        ${item.sourceType === 'partner' ? `
            <div style="background: #fffbf0; padding: 1rem; border-radius: 8px; border: 2px solid #FAAD14; margin: 1rem 0;">
                <h4 style="color: #FAAD14; margin-bottom: 0.5rem;">خيارات الإرجاع:</h4>
                <p style="margin-bottom: 1rem;">هذا المرتجع من متجر ${item.partnerName}. يمكنك:</p>
                <div style="display: flex; gap: 1rem;">
                    <button onclick="returnToPartnerFromView(${item.id})" class="btn-primary" style="flex: 1;">
                        <i class="fa fa-store"></i> إرجاع للمتجر
                    </button>
                    <button onclick="closeModal('returnedItemViewModal')" class="btn-secondary" style="flex: 1;">
                        <i class="fa fa-box"></i> إبقاء في المخزون
                    </button>
                </div>
            </div>
        ` : ''}
        
        <button onclick="closeModal('returnedItemViewModal')" class="btn-secondary">إغلاق</button>
    `;

    document.getElementById('returnedItemViewContent').innerHTML = content;
    showModal('returnedItemViewModal');
}

function returnToPartner(index) {
    const pendingItems = returnedItems.filter(i => i.status === 'pending');
    const item = pendingItems[index];
    if (!item) return;

    returnToPartnerFromView(item.id);
}

function returnInventoryItemToPartner(inventoryIndex, partnerName) {
    const item = inventory[inventoryIndex];
    if (!item) return;

    const partner = partners.find(p => p.name === partnerName);
    if (!partner) {
        showNotification('المتجر غير موجود', 'error');
        return;
    }

    const partnerPrice = partner.price || partner.hisPrice || 0;

    // إنشاء فاتورة للمتجر (هو خد مني)
    const invoice = {
        number: currentInvoiceNumber++,
        date: new Date().toISOString().split('T')[0],
        customer: partnerName,
        items: [{
            product: item.product,
            color: item.color,
            weight: item.weight,
            price: partnerPrice
        }],
        total: item.weight * partnerPrice,
        paid: item.weight * partnerPrice,
        status: 'مدفوع',
        paymentMethod: 'مرتجع',
        invoiceType: 'incoming'
    };

    invoices.push(invoice);

    // إضافة للمرتجعات كسجل دائم
    const returnRecord = {
        id: Date.now(),
        invoiceNumber: invoice.number,
        customer: partnerName,
        product: item.product,
        color: item.color,
        weight: item.weight,
        price: partnerPrice,
        source: `من متجر: ${partnerName}`,
        sourceType: 'partner',
        partnerName: partnerName,
        returnDate: new Date().toISOString().split('T')[0],
        status: 'returned_to_partner',
        originalInvoiceDate: item.date,
        returnedFromInventory: true
    };

    returnedItems.push(returnRecord);

    // حذف الصنف من المخزون
    inventory.splice(inventoryIndex, 1);

    localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
    saveData();
    localStorage.setItem('returnedItems', JSON.stringify(returnedItems));
    
    displayReturnedItems();
    displayInventory();
    displayPartners();
    closeModal('inventoryViewModal');
    showNotification('✓ تم إرجاع الصنف للمتجر وإنشاء فاتورة', 'success');
}

function returnToPartnerFromView(itemId) {
    const itemIndex = returnedItems.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;
    
    const item = returnedItems[itemIndex];
    
    if (!item.partnerName) {
        showNotification('هذا المرتجع ليس من متجر', 'error');
        return;
    }

    // إنشاء فاتورة للمتجر (هو خد مني)
    const invoice = {
        number: currentInvoiceNumber++,
        date: new Date().toISOString().split('T')[0],
        customer: item.partnerName,
        items: [{
            product: item.product,
            color: item.color,
            weight: item.weight,
            price: item.price
        }],
        total: item.weight * item.price,
        paid: item.weight * item.price,
        status: 'مدفوع',
        paymentMethod: 'مرتجع',
        invoiceType: 'incoming'
    };

    invoices.push(invoice);

    // تحديث حالة المرتجع
    item.status = 'returned_to_partner';
    item.returnedDate = new Date().toISOString().split('T')[0];

    // حذف من المخزون
    const invIndex = inventory.findIndex(inv => 
        inv.product.toLowerCase() === item.product.toLowerCase() &&
        inv.color.toLowerCase() === item.color.toLowerCase() &&
        inv.source.includes(`مرتجع`) &&
        inv.source.includes(`#${item.invoiceNumber}`)
    );
    
    if (invIndex !== -1) {
        const invItem = inventory[invIndex];
        if (parseFloat(invItem.weight) <= parseFloat(item.weight)) {
            inventory.splice(invIndex, 1);
        } else {
            invItem.weight = parseFloat(invItem.weight) - parseFloat(item.weight);
        }
    }

    localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
    saveData();
    localStorage.setItem('returnedItems', JSON.stringify(returnedItems));
    
    displayReturnedItems();
    displayInventory();
    displayPartners();
    closeModal('returnedItemViewModal');
    showNotification('✓ تم إرجاع البضاعة للمتجر وإنشاء فاتورة', 'success');
}

function cancelInvoice() {
    searchReturnInvoice();
}

// ===== التقارير =====
function generateReport() {
    const fromDate = document.getElementById('reportFromDate').value;
    const toDate = document.getElementById('reportToDate').value;
    const filterType = document.getElementById('invoiceFilterType').value;

    if (!fromDate || !toDate) {
        showNotification('يرجى اختيار تاريخ البداية والنهاية', 'error');
        return;
    }

    const filteredInvoices = invoices.filter(inv => {
        return inv.date >= fromDate && inv.date <= toDate && inv.status !== 'ملغي';
    });

    const filteredDyerReceipts = dyerReceipts.filter(receipt => {
        return receipt.date >= fromDate && receipt.date <= toDate;
    });
    
    // حساب الكميات المستلمة والمنتهية
    const receivedItems = {};
    const finishedItems = {};
    
    filteredDyerReceipts.forEach(receipt => {
        const key = `${receipt.product}-${receipt.color}`;
        if (!receivedItems[key]) {
            receivedItems[key] = { product: receipt.product, color: receipt.color, weight: 0 };
        }
        receivedItems[key].weight += parseFloat(receipt.weight);
    });
    
    filteredInvoices.forEach(inv => {
        if (inv.items) {
            inv.items.forEach(item => {
                const key = `${item.product}-${item.color}`;
                if (!finishedItems[key]) {
                    finishedItems[key] = { product: item.product, color: item.color, weight: 0 };
                }
                finishedItems[key].weight += parseFloat(item.weight);
            });
        }
    });

    const totalSales = filteredInvoices.reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0);
    const paidAmount = filteredInvoices.filter(inv => inv.status === 'مدفوع').reduce((sum, inv) => sum + parseFloat(inv.total || 0), 0);
    const pendingAmount = filteredInvoices.filter(inv => inv.status === 'معلق' || inv.status === 'جزئي').reduce((sum, inv) => sum + parseFloat(inv.total || 0) - parseFloat(inv.paid || 0), 0);

    let reportHTML = `
        <div class="report-header" style="text-align: center; margin-bottom: 2rem;">
            <h2 style="color: var(--primary-color); font-size: 2rem;">تقرير شامل</h2>
            <p style="color: var(--text-secondary);">من ${fromDate} إلى ${toDate}</p>
        </div>

        <div class="report-summary" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
            <div style="background: linear-gradient(135deg, #4A90E2, #357ABD); color: white; padding: 1.5rem; border-radius: 12px; text-align: center;">
                <h4 style="margin-bottom: 0.5rem; font-size: 0.9rem;">عدد الفواتير</h4>
                <p style="font-size: 2rem; font-weight: bold;">${filteredInvoices.length}</p>
            </div>
            <div style="background: linear-gradient(135deg, #52C41A, #3ea315); color: white; padding: 1.5rem; border-radius: 12px; text-align: center;">
                <h4 style="margin-bottom: 0.5rem; font-size: 0.9rem;">إجمالي المبيعات</h4>
                <p style="font-size: 2rem; font-weight: bold;">${totalSales.toFixed(2)} ج.م</p>
            </div>
            <div style="background: linear-gradient(135deg, #7B68EE, #5a47d4); color: white; padding: 1.5rem; border-radius: 12px; text-align: center;">
                <h4 style="margin-bottom: 0.5rem; font-size: 0.9rem;">المبالغ المحصلة</h4>
                <p style="font-size: 2rem; font-weight: bold;">${paidAmount.toFixed(2)} ج.م</p>
            </div>
            <div style="background: linear-gradient(135deg, #FAAD14, #d89610); color: white; padding: 1.5rem; border-radius: 12px; text-align: center;">
                <h4 style="margin-bottom: 0.5rem; font-size: 0.9rem;">المستحقات</h4>
                <p style="font-size: 2rem; font-weight: bold;">${pendingAmount.toFixed(2)} ج.م</p>
            </div>
        </div>
    `;

    // تفاصيل الفواتير
    if (filterType === 'all' || filterType === 'count') {
        reportHTML += `
            <div class="report-section" style="background: var(--bg-primary); padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem;">
                <h3 style="color: var(--primary-color); margin-bottom: 1rem;">تفاصيل الفواتير</h3>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: linear-gradient(135deg, var(--primary-color), var(--primary-hover)); color: white;">
                                <th style="padding: 0.75rem; text-align: right;">رقم الفاتورة</th>
                                <th style="padding: 0.75rem; text-align: right;">التاريخ</th>
                                <th style="padding: 0.75rem; text-align: right;">العميل</th>
                                <th style="padding: 0.75rem; text-align: right;">الأصناف</th>
                                <th style="padding: 0.75rem; text-align: right;">المبلغ</th>
                                <th style="padding: 0.75rem; text-align: right;">الحالة</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        filteredInvoices.forEach(inv => {
            const itemsDetails = inv.items ? inv.items.map(item => 
                `${item.product} (${item.color}) - ${item.weight} كجم`
            ).join('<br>') : '-';

            reportHTML += `
                <tr style="border-bottom: 1px solid var(--border-color);">
                    <td style="padding: 0.75rem;">${inv.number}</td>
                    <td style="padding: 0.75rem;">${inv.date}</td>
                    <td style="padding: 0.75rem;">${inv.customer}</td>
                    <td style="padding: 0.75rem; font-size: 0.85rem;">${itemsDetails}</td>
                    <td style="padding: 0.75rem;">${parseFloat(inv.total).toFixed(2)} ج.م</td>
                    <td style="padding: 0.75rem;"><span class="status-badge status-${inv.status === 'مدفوع' ? 'paid' : 'pending'}">${inv.status}</span></td>
                </tr>
            `;
        });

        reportHTML += '</tbody></table></div></div>';
    }

    // تفاصيل استلام المصبغة
    if (filterType === 'all' || filterType === 'receipts') {
        reportHTML += `
            <div class="report-section" style="background: var(--bg-primary); padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem;">
                <h3 style="color: var(--primary-color); margin-bottom: 1rem;">استلام من المصبغة</h3>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: linear-gradient(135deg, var(--secondary-color), #6a59d9); color: white;">
                                <th style="padding: 0.75rem; text-align: right;">التاريخ</th>
                                <th style="padding: 0.75rem; text-align: right;">المصبغة</th>
                                <th style="padding: 0.75rem; text-align: right;">الصنف</th>
                                <th style="padding: 0.75rem; text-align: right;">اللون</th>
                                <th style="padding: 0.75rem; text-align: right;">المرحلة</th>
                                <th style="padding: 0.75rem; text-align: right;">الكمية</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        filteredDyerReceipts.forEach(receipt => {
            reportHTML += `
                <tr style="border-bottom: 1px solid var(--border-color);">
                    <td style="padding: 0.75rem;">${receipt.date}</td>
                    <td style="padding: 0.75rem;">${receipt.dyerName}</td>
                    <td style="padding: 0.75rem;">${receipt.product}</td>
                    <td style="padding: 0.75rem;">${receipt.color}</td>
                    <td style="padding: 0.75rem;">مرحلة ${receipt.stage}</td>
                    <td style="padding: 0.75rem;">${parseFloat(receipt.weight).toFixed(2)} كجم</td>
                </tr>
            `;
        });

        reportHTML += '</tbody></table></div></div>';
    }

    // تفاصيل المخزون الحالي
    reportHTML += `
        <div class="report-section" style="background: var(--bg-primary); padding: 1.5rem; border-radius: 12px;">
            <h3 style="color: var(--primary-color); margin-bottom: 1rem;">حالة المخزون الحالية</h3>
            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: linear-gradient(135deg, #52C41A, #3ea315); color: white;">
                            <th style="padding: 0.75rem; text-align: right;">الصنف</th>
                            <th style="padding: 0.75rem; text-align: right;">اللون</th>
                            <th style="padding: 0.75rem; text-align: right;">المرحلة</th>
                            <th style="padding: 0.75rem; text-align: right;">الكمية</th>
                            <th style="padding: 0.75rem; text-align: right;">المصدر</th>
                            <th style="padding: 0.75rem; text-align: right;">التاريخ</th>
                        </tr>
                    </thead>
                    <tbody>
    `;

    inventory.forEach(item => {
        reportHTML += `
            <tr style="border-bottom: 1px solid var(--border-color);">
                <td style="padding: 0.75rem;">${item.product}</td>
                <td style="padding: 0.75rem;">${item.color}</td>
                <td style="padding: 0.75rem;">${item.stage}</td>
                <td style="padding: 0.75rem; font-weight: bold;">${parseFloat(item.weight).toFixed(2)} كجم</td>
                <td style="padding: 0.75rem; font-size: 0.85rem;">${item.source}</td>
                <td style="padding: 0.75rem;">${item.date}</td>
            </tr>
        `;
    });

    const totalInventory = inventory.reduce((sum, item) => sum + parseFloat(item.weight || 0), 0);

    reportHTML += `
            <tr style="background: var(--bg-secondary); font-weight: bold;">
                <td colspan="3" style="padding: 0.75rem; text-align: right;">الإجمالي الكلي</td>
                <td style="padding: 0.75rem; color: var(--primary-color);">${totalInventory.toFixed(2)} كجم</td>
                <td colspan="2"></td>
            </tr>
        </tbody></table></div></div>
    `;
    
    // إضافة قسم الكميات المستلمة والمنتهية
    reportHTML += `
        <div class="report-section" style="background: var(--bg-primary); padding: 1.5rem; border-radius: 12px; margin-top: 1.5rem;">
            <h3 style="color: var(--primary-color); margin-bottom: 1rem;">تحليل الكميات خلال الفترة</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
                <div>
                    <h4 style="color: var(--success-color); margin-bottom: 0.75rem;">الكميات المستلمة من المصبغة</h4>
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="background: var(--success-color); color: white;">
                                    <th style="padding: 0.5rem; text-align: right;">الصنف</th>
                                    <th style="padding: 0.5rem; text-align: right;">اللون</th>
                                    <th style="padding: 0.5rem; text-align: center;">الكمية</th>
                                </tr>
                            </thead>
                            <tbody>
    `;
    
    Object.values(receivedItems).forEach(item => {
        reportHTML += `
            <tr style="border-bottom: 1px solid var(--border-color);">
                <td style="padding: 0.5rem;">${item.product}</td>
                <td style="padding: 0.5rem;">${item.color}</td>
                <td style="padding: 0.5rem; text-align: center; font-weight: bold;">${item.weight.toFixed(2)} كجم</td>
            </tr>
        `;
    });
    
    const totalReceived = Object.values(receivedItems).reduce((sum, item) => sum + item.weight, 0);
    
    reportHTML += `
                            <tr style="background: var(--bg-secondary); font-weight: bold;">
                                <td colspan="2" style="padding: 0.5rem;">الإجمالي</td>
                                <td style="padding: 0.5rem; text-align: center; color: var(--success-color);">${totalReceived.toFixed(2)} كجم</td>
                            </tr>
                        </tbody></table>
                    </div>
                </div>
                <div>
                    <h4 style="color: var(--danger-color); margin-bottom: 0.75rem;">الكميات المباعة (المنتهية)</h4>
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="background: var(--danger-color); color: white;">
                                    <th style="padding: 0.5rem; text-align: right;">الصنف</th>
                                    <th style="padding: 0.5rem; text-align: right;">اللون</th>
                                    <th style="padding: 0.5rem; text-align: center;">الكمية</th>
                                </tr>
                            </thead>
                            <tbody>
    `;
    
    Object.values(finishedItems).forEach(item => {
        reportHTML += `
            <tr style="border-bottom: 1px solid var(--border-color);">
                <td style="padding: 0.5rem;">${item.product}</td>
                <td style="padding: 0.5rem;">${item.color}</td>
                <td style="padding: 0.5rem; text-align: center; font-weight: bold;">${item.weight.toFixed(2)} كجم</td>
            </tr>
        `;
    });
    
    const totalFinished = Object.values(finishedItems).reduce((sum, item) => sum + item.weight, 0);
    
    reportHTML += `
                            <tr style="background: var(--bg-secondary); font-weight: bold;">
                                <td colspan="2" style="padding: 0.5rem;">الإجمالي</td>
                                <td style="padding: 0.5rem; text-align: center; color: var(--danger-color);">${totalFinished.toFixed(2)} كجم</td>
                            </tr>
                        </tbody></table>
                    </div>
                </div>
            </div>
        </div>
    `;

    const reportContent = document.getElementById('reportContent');
    if (reportContent) {
        reportContent.innerHTML = reportHTML;
    }
}

function printReport() {
    const reportContent = document.getElementById('reportContent').innerHTML;
    if (!reportContent) {
        alert('يرجى إنشاء التقرير أولاً');
        return;
    }

    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>طباعة التقرير</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                th { background-color: #4A90E2; color: white; }
                @media print { button { display: none; } }
            </style>
        </head>
        <body>
            <h1>${settings.shopName}</h1>
            ${reportContent}
            <button onclick="window.print()">طباعة</button>
        </body>
        </html>
    `);
    printWindow.document.close();
}

// ===== الطباعة =====
function printInvoice(invoiceNumber) {
    const invoice = invoices.find(inv => inv.number === invoiceNumber);
    if (!invoice) return;

    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(generateInvoicePrintHTML(invoice));
    printWindow.document.close();
    printWindow.print();
}

function printMultipleInvoices(invoicesList) {
    const printWindow = window.open('', '', 'width=800,height=600');
    let html = '<html dir="rtl"><head><style>body{font-family:Arial;padding:20px;}.invoice{page-break-after:always;margin-bottom:40px;}</style></head><body>';

    invoicesList.forEach(invoice => {
        html += '<div class="invoice">' + generateInvoicePrintHTML(invoice) + '</div>';
    });

    html += '</body></html>';
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
}

function generateInvoicePrintHTML(invoice) {
    const itemsTotal = invoice.items ? invoice.items.reduce((sum, item) => sum + (item.weight * item.price), 0) : 0;
    
    // التحقق من نوع الفاتورة والحصول على سعر المتجر إن وجد
    let priceInfo = '';
    if (invoice.invoiceType === 'incoming') {
        const partner = partners.find(p => p.name.toLowerCase() === invoice.customer.toLowerCase());
        if (partner) {
            const priceUsed = partner.price || partner.hisPrice || 0;
            priceInfo = `<p style="margin: 5px 0; color: #7B68EE; font-weight: bold;">💰 السعر المحدد: ${priceUsed.toFixed(2)} ج.م/كجم</p>`;
        }
    }

    return `
        <div style="max-width: 800px; margin: 0 auto; padding: 20px; font-family: 'Cairo', Arial, sans-serif; direction: rtl;">
            <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #4A90E2;">
                ${settings.shopLogo ? `<img src="${settings.shopLogo}" style="max-height: 100px; margin-bottom: 10px;">` : ''}
                <h1 style="color: #4A90E2; margin: 10px 0; font-size: 2.5rem;">${settings.shopName}</h1>
                <div style="color: #6C757D; font-size: 1rem;">
                    ${settings.phone1 ? `<p style="margin: 5px 0;">📱 ${settings.phone1}</p>` : ''}
                    ${settings.phone2 ? `<p style="margin: 5px 0;">📱 ${settings.phone2}</p>` : ''}
                    ${settings.address ? `<p style="margin: 5px 0;">📍 ${settings.address}</p>` : ''}
                </div>
            </div>

            <div style="background: linear-gradient(135deg, #4A90E2, #357ABD); color: white; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                <h2 style="margin: 0; font-size: 1.8rem;">فاتورة رقم: ${invoice.number}</h2>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; background: #F8F9FA; padding: 15px; border-radius: 8px;">
                <div>
                    <p style="margin: 5px 0;"><strong>📅 التاريخ:</strong> ${invoice.date}</p>
                    <p style="margin: 5px 0;"><strong>👤 العميل:</strong> ${invoice.customer}</p>
                    ${priceInfo}
                </div>
                <div>
                    <p style="margin: 5px 0;"><strong>💳 طريقة الدفع:</strong> ${invoice.paymentMethod || 'نقدي'}</p>
                    <p style="margin: 5px 0;"><strong>📊 الحالة:</strong> <span style="color: ${invoice.status === 'مدفوع' ? '#52C41A' : '#FAAD14'}; font-weight: bold;">${invoice.status}</span></p>
                </div>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <thead>
                    <tr style="background: linear-gradient(135deg, #4A90E2, #357ABD); color: white;">
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">الصنف</th>
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">اللون</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">الكمية (كجم)</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">السعر/كجم</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoice.items ? invoice.items.map((item, index) => `
                        <tr style="background: ${index % 2 === 0 ? '#FFFFFF' : '#F8F9FA'};">
                            <td style="padding: 10px; border: 1px solid #ddd;">${item.product}</td>
                            <td style="padding: 10px; border: 1px solid #ddd;">${item.color}</td>
                            <td style="padding: 10px; text-align: center; border: 1px solid #ddd; font-weight: bold;">${parseFloat(item.weight).toFixed(2)}</td>
                            <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${parseFloat(item.price).toFixed(2)} ج.م</td>
                            <td style="padding: 10px; text-align: center; border: 1px solid #ddd; font-weight: bold; color: #4A90E2;">${(item.weight * item.price).toFixed(2)} ج.م</td>
                        </tr>
                    `).join('') : ''}
                </tbody>
                <tfoot>
                    <tr style="background: linear-gradient(135deg, #52C41A, #3ea315); color: white; font-weight: bold;">
                        <td colspan="4" style="padding: 15px; text-align: right; border: 1px solid #ddd; font-size: 1.2rem;">الإجمالي الكلي</td>
                        <td style="padding: 15px; text-align: center; border: 1px solid #ddd; font-size: 1.3rem;">${parseFloat(invoice.total).toFixed(2)} ج.م</td>
                    </tr>
                </tfoot>
            </table>

            <div style="margin-top: 40px; padding-top: 20px; border-top: 2px dashed #DEE2E6; text-align: center; color: #6C757D; font-size: 0.9rem;">
                <p style="margin: 5px 0;">شكراً لتعاملكم معنا 🙏</p>
                <p style="margin: 5px 0;">نتمنى لكم يوماً سعيداً</p>
            </div>
        </div>
    `;
}

function viewInvoice(invoiceNumber) {
    const invoice = invoices.find(inv => inv.number === invoiceNumber);
    if (!invoice) return;

    document.getElementById('invoiceViewContent').innerHTML = generateInvoicePrintHTML(invoice);
    showModal('invoiceViewModal');
}

// ===== الإعدادات =====
function loadSettings() {
    const shopNameInput = document.getElementById('shopName');
    const phone1Input = document.getElementById('phone1');
    const phone2Input = document.getElementById('phone2');
    const phone3Input = document.getElementById('phone3');
    const addressInput = document.getElementById('address');
    const invoiceStartInput = document.getElementById('invoiceStartNumber');
    const logoPreview = document.getElementById('logoPreview');

    if (shopNameInput) shopNameInput.value = settings.shopName || '';
    if (phone1Input) phone1Input.value = settings.phone1 || '';
    if (phone2Input) phone2Input.value = settings.phone2 || '';
    if (phone3Input) phone3Input.value = settings.phone3 || '';
    if (addressInput) addressInput.value = settings.address || '';
    if (invoiceStartInput) invoiceStartInput.value = settings.invoiceStartNumber || 1;

    if (settings.shopLogo && logoPreview) {
        logoPreview.innerHTML = `<img src="${settings.shopLogo}" style="max-width: 200px; border-radius: 8px;">`;
    }

    // تحميل طرق الدفع
    loadPaymentMethodsSettings();
}

// تخزين طرق الدفع المخصصة مع الأيقونات
if (!settings.customPaymentMethods) {
    settings.customPaymentMethods = [
        { name: 'نقدي', icon: 'fa-money-bill-wave', color: '#52C41A', isDefault: true },
        { name: 'فودافون كاش', icon: 'fa-mobile-alt', color: '#E60000', isDefault: false },
        { name: 'فوري', icon: 'fa-credit-card', color: '#FF6B00', isDefault: false },
        { name: 'بريد', icon: 'fa-envelope', color: '#0066CC', isDefault: false }
    ];
}

let selectedPaymentIcon = null;

function loadPaymentMethodsSettings() {
    const container = document.getElementById('paymentMethods');
    if (!container) return;

    container.innerHTML = '';

    settings.customPaymentMethods.forEach((method, index) => {
        const div = document.createElement('div');
        div.className = 'custom-payment-method';
        div.innerHTML = `
            <i class="fa ${method.icon} payment-method-icon" style="color: ${method.color};"></i>
            <span class="payment-method-name">${method.name}</span>
            <div class="payment-method-actions">
                ${method.isDefault ? 
                    '<button type="button" disabled class="btn-secondary btn-sm">افتراضي</button>' : 
                    `<button type="button" onclick="removePaymentMethod(${index})" class="btn-danger btn-sm" title="حذف"><i class="fa fa-trash"></i></button>`
                }
            </div>
        `;
        container.appendChild(div);
    });
}

function showAddPaymentMethodModal() {
    selectedPaymentIcon = null;
    document.querySelectorAll('.icon-option').forEach(icon => {
        icon.classList.remove('selected');
    });
    showModal('addPaymentMethodModal');
}

function selectPaymentIcon(element) {
    document.querySelectorAll('.icon-option').forEach(icon => {
        icon.classList.remove('selected');
    });
    element.classList.add('selected');
    selectedPaymentIcon = element.dataset.icon;
}

function removePaymentMethod(index) {
    confirmDelete(index, 'removePaymentMethod');
}

function updatePaymentMethodsEverywhere() {
    // تحديث طرق الدفع في قائمة الإعدادات
    loadPaymentMethodsSettings();
    
    // تحديث طرق الدفع في نموذج الفاتورة إذا كان مفتوحاً
    const invoiceModal = document.getElementById('addInvoiceModal');
    if (invoiceModal && invoiceModal.classList.contains('show')) {
        loadPaymentMethods();
    }
}

function loadPaymentMethods() {
    const container = document.getElementById('paymentMethodsContainer');
    if (!container) return;
    
    container.innerHTML = '';
    
    settings.customPaymentMethods.forEach(method => {
        const div = document.createElement('div');
        div.className = 'payment-method-option';
        div.innerHTML = `
            <input type="checkbox" id="payment_${method.name.replace(/\s/g, '_')}" name="paymentMethods" value="${method.name}">
            <label for="payment_${method.name.replace(/\s/g, '_')}" style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <i class="fa ${method.icon}" style="color: ${method.color}; font-size: 1.5rem;"></i>
                <span>${method.name}</span>
            </label>
        `;
        container.appendChild(div);
    });
}

// ===== حفظ البيانات =====
function saveData() {
    try {
        localStorage.setItem('invoices', JSON.stringify(invoices));
        localStorage.setItem('stores', JSON.stringify(stores));
        localStorage.setItem('inventory', JSON.stringify(inventory));
        localStorage.setItem('yarnPurchases', JSON.stringify(yarnPurchases));
        localStorage.setItem('yarnToDyer', JSON.stringify(yarnToDyer));
        localStorage.setItem('dyerReceipts', JSON.stringify(dyerReceipts));
        localStorage.setItem('settings', JSON.stringify(settings));
        localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
        localStorage.setItem('partners', JSON.stringify(partners));
        localStorage.setItem('extraItems', JSON.stringify(extraItems));
    } catch (error) {
        console.error('خطأ في حفظ البيانات:', error);
        showNotification('خطأ في حفظ البيانات', 'error');
    }
}

// تحميل قائمة فواتير الغزل للدفع
function loadDebtInvoices() {
    const select = document.getElementById('debtInvoiceSelect');
    if (!select) return;

    select.innerHTML = '<option value="">اختر الفاتورة</option>';

    yarnPurchases.forEach((purchase, index) => {
        const remaining = parseFloat(purchase.totalPrice) - parseFloat(purchase.paidAmount || 0);
        if (remaining > 0) {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = `فاتورة #${purchase.number} - متبقي: ${remaining.toFixed(2)} ج.م`;
            select.appendChild(option);
        }
    });
}

// نموذج دفع مديونية الغزل
document.getElementById('payYarnDebtForm')?.addEventListener('submit', function(e) {
    e.preventDefault();

    const invoiceIndex = parseInt(document.getElementById('debtInvoiceSelect').value);
    const paymentAmount = parseFloat(document.getElementById('debtPaymentAmount').value);

    if (isNaN(invoiceIndex)) {
        showNotification('يرجى اختيار الفاتورة', 'error');
        return;
    }

    const purchase = yarnPurchases[invoiceIndex];
    const remaining = parseFloat(purchase.totalPrice) - parseFloat(purchase.paidAmount || 0);

    if (paymentAmount > remaining) {
        showNotification('المبلغ المدفوع أكبر من المتبقي', 'error');
        return;
    }

    purchase.paidAmount = parseFloat(purchase.paidAmount || 0) + paymentAmount;

    saveData();
    closeModal('payYarnDebtModal');
    showNotification('تم دفع المبلغ بنجاح', 'success');
    displayYarnPurchases();
});

// ===== معالجات النماذج =====
document.addEventListener('DOMContentLoaded', function() {
    // تحميل الإعدادات
    if (settings.shopLogo) {
        document.getElementById('shopLogo').src = settings.shopLogo;
        document.getElementById('shopLogo').style.display = 'block';
    }
    document.getElementById('shopNameHeader').textContent = settings.shopName;
    
    // تحميل طرق الدفع عند فتح المودال
    const addInvoiceModal = document.getElementById('addInvoiceModal');
    if (addInvoiceModal) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'class' && addInvoiceModal.classList.contains('show')) {
                    loadPaymentMethods();
                }
            });
        });
        observer.observe(addInvoiceModal, { attributes: true });
    }

    // نموذج إضافة فاتورة
    document.getElementById('addInvoiceForm')?.addEventListener('submit', function(e) {
        e.preventDefault();

        const customer = document.getElementById('customerName').value;
        const items = [];
        const extraItemsToAdd = [];

        document.querySelectorAll('.invoice-item').forEach(item => {
            const product = item.querySelector('.item-product').value;
            const color = item.querySelector('.item-color').value;
            const weight = parseFloat(item.querySelector('.item-weight').value);
            const price = parseFloat(item.querySelector('.item-price').value);

            if (product && color && weight > 0 && price >= 0) {
                items.push({ product, color, weight, price });

                // خصم من المخزون
                const invItem = inventory.find(i => 
                    i.product.toLowerCase() === product.toLowerCase() && 
                    i.color.toLowerCase() === color.toLowerCase()
                );
                
                if (invItem) {
                    const availableWeight = parseFloat(invItem.weight);
                    if (weight > availableWeight) {
                        // بضاعة زائدة مطلوبة
                        const extraWeight = weight - availableWeight;
                        extraItemsToAdd.push({
                            product: product,
                            color: color,
                            weight: extraWeight,
                            type: 'needed',
                            date: new Date().toISOString().split('T')[0]
                        });
                        invItem.weight = 0;
                    } else {
                        invItem.weight = availableWeight - weight;
                    }
                } else {
                    // الصنف غير موجود في المخزون
                    extraItemsToAdd.push({
                        product: product,
                        color: color,
                        weight: weight,
                        type: 'needed',
                        date: new Date().toISOString().split('T')[0]
                    });
                }
            }
        });

        if (items.length === 0) {
            showNotification('لا توجد بنود صالحة في الفاتورة', 'error');
            return;
        }

        const total = items.reduce((sum, item) => sum + (item.weight * item.price), 0);
        
        // الحصول على طرق الدفع المختارة
        const selectedPaymentMethods = [];
        document.querySelectorAll('input[name="paymentMethods"]:checked').forEach(cb => {
            selectedPaymentMethods.push(cb.value);
        });
        
        const paymentMethod = selectedPaymentMethods.length > 0 ? selectedPaymentMethods.join(', ') : 'نقدي';

        // التحقق من وجود المتجر
        const partner = partners.find(p => p.name.toLowerCase() === customer.toLowerCase());
        
        const invoice = {
            number: currentInvoiceNumber++,
            date: new Date().toISOString().split('T')[0],
            customer,
            items,
            total,
            paid: total,
            status: 'مدفوع',
            paymentMethod,
            invoiceType: partner ? 'outgoing' : 'regular'
        };

        invoices.push(invoice);
        
        // إضافة البضاعة الزائدة إن وجدت
        if (extraItemsToAdd.length > 0) {
            extraItems.push(...extraItemsToAdd);
            showNotification('✓ تم حفظ الفاتورة مع إضافة البضاعة المطلوبة', 'success');
        } else {
            showNotification('✓ تم حفظ الفاتورة بنجاح', 'success');
        }
        
        saveData();
        closeModal('addInvoiceModal');
        displayInvoices();
        displayInventory();
        displayExtraItems();
        if (partner) displayPartners();
        
        // إعادة تعيين النموذج
        this.reset();
        document.getElementById('invoiceItems').innerHTML = `
            <h3>البنود</h3>
            <div class="invoice-item">
                <div class="form-row">
                    <div class="form-group">
                        <label>الصنف:</label>
                        <input type="text" class="item-product" oninput="checkInventoryStatus(this)" required>
                    </div>
                    <div class="form-group">
                        <label>اللون:</label>
                        <input type="text" class="item-color" oninput="checkInventoryStatus(this)" required>
                    </div>
                    <div class="form-group">
                        <label>الكمية (كجم):</label>
                        <input type="number" step="0.1" class="item-weight" oninput="checkInventoryStatus(this)" required>
                    </div>
                    <div class="form-group">
                        <label>السعر للكيلو:</label>
                        <input type="number" step="0.01" class="item-price" oninput="calculateInvoiceTotal()" required>
                    </div>
                </div>
                <div class="inventory-alert" style="margin: 0.75rem 0; padding: 0.75rem; border-radius: 8px; font-weight: 600;"></div>
            </div>
        `;
        calculateInvoiceTotal();
        setupInvoiceItemsAutocomplete();
    });

    // نموذج الإعدادات
    document.getElementById('settingsForm')?.addEventListener('submit', function(e) {
        e.preventDefault();

        settings.shopName = document.getElementById('shopName').value;
        settings.phone1 = document.getElementById('phone1').value;
        settings.phone2 = document.getElementById('phone2').value;
        settings.phone3 = document.getElementById('phone3').value;
        settings.address = document.getElementById('address').value;
        
        const newStartNumber = parseInt(document.getElementById('invoiceStartNumber').value);
        if (newStartNumber && newStartNumber > 0) {
            settings.invoiceStartNumber = newStartNumber;
            // تحديث رقم الفاتورة الحالي إذا كان الرقم الجديد أكبر
            if (currentInvoiceNumber < newStartNumber) {
                currentInvoiceNumber = newStartNumber;
                localStorage.setItem('currentInvoiceNumber', currentInvoiceNumber.toString());
            }
        }

        saveData();
        document.getElementById('shopNameHeader').textContent = settings.shopName;
        showNotification('تم حفظ الإعدادات بنجاح', 'success');
    });

    // نموذج شراء الغزل
    document.getElementById('addYarnPurchaseForm')?.addEventListener('submit', function(e) {
        e.preventDefault();

        const purchase = {
            number: yarnPurchases.length + 1,
            date: new Date().toISOString().split('T')[0],
            materialType: document.getElementById('yarnMaterialType').value,
            quantity: parseFloat(document.getElementById('yarnQuantity').value),
            unitPrice: parseFloat(document.getElementById('yarnUnitPrice').value),
            totalPrice: parseFloat(document.getElementById('yarnTotalPrice').value),
            paidAmount: parseFloat(document.getElementById('yarnPaidAmount').value || 0)
        };

        yarnPurchases.push(purchase);
        saveData();
        closeModal('addYarnPurchaseModal');
        showNotification('تم إضافة مشتريات الغزل بنجاح', 'success');
        displayYarnPurchases();
    });

    // نموذج تسليم للمصبغة
    document.getElementById('addYarnToDyerForm')?.addEventListener('submit', function(e) {
        e.preventDefault();

        const yarnItem = {
            date: new Date().toISOString().split('T')[0],
            dyerName: document.getElementById('dyerNameYarn').value,
            material: document.getElementById('yarnMaterial').value,
            color: document.getElementById('yarnColor').value,
            stage: document.getElementById('yarnStage').value,
            quantity: parseFloat(document.getElementById('yarnToDyerQuantity').value),
            notes: document.getElementById('yarnToDyerNotes')?.value || '',
            status: 'قيد الانتظار'
        };

        yarnToDyer.push(yarnItem);
        saveData();
        closeModal('addYarnToDyerModal');
        showNotification('تم إضافة التسليم للمصبغة بنجاح', 'success');
        displayYarnToDyer();
    });

    // نموذج استلام من المصبغة
    document.getElementById('addDyerReceiptForm')?.addEventListener('submit', function(e) {
        e.preventDefault();

        const deliveryIndex = document.getElementById('dyerDeliverySelect').value;
        const dyerName = document.getElementById('dyerNameSelect').value;
        const product = document.getElementById('dyerProduct').value;
        const color = document.getElementById('dyerColor').value;
        const stage = document.getElementById('dyerStage').value;
        const weight = parseFloat(document.getElementById('dyerWeight').value);
        const notes = document.getElementById('dyerNotes').value;
        const date = new Date().toISOString().split('T')[0];

        const receipt = {
            dyerName: dyerName,
            date: date,
            product: product,
            color: color,
            stage: stage,
            weight: weight
        };

        // تحديث حالة التسليم
        if (deliveryIndex !== '') {
            yarnToDyer[deliveryIndex].status = 'مستلم';
            yarnToDyer[deliveryIndex].receivedDate = date;
            yarnToDyer[deliveryIndex].receivedWeight = weight;
        }

        // إضافة للمخزون
        inventory.push({
            product: product,
            color: color,
            stage: stage,
            weight: weight,
            source: `استلام من المصبغة - ${dyerName}`,
            date: date,
            notes: notes
        });

        dyerReceipts.push(receipt);

        saveData();
        closeModal('addDyerReceiptModal');
        showNotification('تم حفظ الاستلام في المخزون بنجاح ✓', 'success');
        displayDyerReceipts();
        displayInventory();
        displayYarnToDyer();
    });

    // تهيئة الصفحة الرئيسية
    showPage('dashboard');

    // إضافة مستمع للنقر على الروابط في الهيدر
    document.querySelectorAll('.main-header .nav-links a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            if (page) {
                showPage(page);
            }
        });
    });

    // إضافة مستمع للنقر على الروابط في القائمة الجانبية
    document.querySelectorAll('.sidebar-nav a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            if (page) {
                showPage(page);
                // إغلاق القائمة بعد الاختيار
                const sidebar = document.getElementById('desktopSidebar');
                if (sidebar) {
                    sidebar.classList.remove('active');
                }
            }
        });
    });

    // إغلاق المودال عند النقر خارجه
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('show');
            }
        });
    });

    // نموذج إضافة طريقة دفع
    const addPaymentMethodForm = document.getElementById('addPaymentMethodForm');
    if (addPaymentMethodForm) {
        addPaymentMethodForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const methodName = document.getElementById('newPaymentMethodName').value.trim();
            
            if (!methodName) {
                showNotification('يرجى إدخال اسم طريقة الدفع', 'error');
                return;
            }

            if (!selectedPaymentIcon) {
                showNotification('يرجى اختيار أيقونة', 'error');
                return;
            }

            // التحقق من عدم تكرار الاسم
            const exists = settings.customPaymentMethods.find(m => 
                m.name.toLowerCase() === methodName.toLowerCase()
            );

            if (exists) {
                showNotification('طريقة الدفع موجودة مسبقاً', 'error');
                return;
            }

            // إضافة طريقة الدفع الجديدة
            const colors = ['#4A90E2', '#52C41A', '#FF6B00', '#E60000', '#7B68EE', '#FAAD14'];
            const randomColor = colors[Math.floor(Math.random() * colors.length)];

            settings.customPaymentMethods.push({
                name: methodName,
                icon: selectedPaymentIcon,
                color: randomColor,
                isDefault: false
            });

            saveData();
            closeModal('addPaymentMethodModal');
            updatePaymentMethodsEverywhere();
            showNotification('تم إضافة طريقة الدفع بنجاح ✓', 'success');
            
            this.reset();
            selectedPaymentIcon = null;
        });
    }

    // إغلاق مودال حذف البيانات عند النقر خارجه
    const deleteDataModal = document.getElementById('deleteDataModal');
    if (deleteDataModal) {
        deleteDataModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeDeleteDataModal();
            }
        });
    }

    // مستمع لحساب إجمالي فاتورة الغزل
    document.getElementById('yarnQuantity')?.addEventListener('input', calculateYarnTotal);
    document.getElementById('yarnUnitPrice')?.addEventListener('input', calculateYarnTotal);
});

function calculateYarnTotal() {
    const quantity = parseFloat(document.getElementById('yarnQuantity')?.value) || 0;
    const unitPrice = parseFloat(document.getElementById('yarnUnitPrice')?.value) || 0;
    const total = quantity * unitPrice;

    const totalField = document.getElementById('yarnTotalPrice');
    if (totalField) {
        totalField.value = total.toFixed(2);
    }
}

// إضافة مستمع لحساب إجمالي الفاتورة
document.addEventListener('input', function(e) {
    if (e.target.classList.contains('item-weight') || e.target.classList.contains('item-price')) {
        calculateInvoiceTotal();
    }
});

// وظائف إضافية مطلوبة
function handlePaymentMethodChange() {
    const method = document.getElementById('invoicePaymentMethod')?.value;
    const imagesDiv = document.getElementById('paymentImages');

    if (method && method !== 'نقدي' && imagesDiv) {
        imagesDiv.style.display = 'block';
    } else if (imagesDiv) {
        imagesDiv.style.display = 'none';
    }
}

function filterCustomerInvoices() {
    const searchTerm = document.getElementById('customerSearch')?.value.toLowerCase();
    const fromDate = document.getElementById('statementFromDate')?.value;
    const toDate = document.getElementById('statementToDate')?.value;

    displayCustomerStatement();
}

function showDeleteDataModal() {
    const modal = document.getElementById('deleteDataModal');
    if (modal) {
        modal.classList.add('show');
        document.getElementById('deleteConfirmationCode').value = '';
    }
}

function closeDeleteDataModal() {
    const modal = document.getElementById('deleteDataModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

function confirmDeleteData() {
    const code = document.getElementById('deleteConfirmationCode').value;
    if (code === '01116279817') {
        localStorage.clear();
        showNotification('تم حذف جميع البيانات', 'success');
        setTimeout(() => {
            location.reload();
        }, 1000);
    } else {
        showNotification('الرقم السري غير صحيح', 'error');
        document.getElementById('deleteConfirmationCode').value = '';
    }
}

function clearWebsiteData() {
    showDeleteDataModal();
}

function uploadShopLogo(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            settings.shopLogo = e.target.result;
            document.getElementById('shopLogo').src = e.target.result;
            document.getElementById('shopLogo').style.display = 'block';
            document.getElementById('logoPreview').innerHTML = `<img src="${e.target.result}" style="max-width: 200px;">`;
            saveData();
        };
        reader.readAsDataURL(input.files[0]);
    }
}