// =======================
// البيانات
// =======================
const appData = {
    users: {},
    centers: {},
    currentUser: null,
    isLogin: true,
    currentLanguage: 'ar',
    uploadedPhoto: null,
    selectedCenter: null,
    bookings: [],
    requests: []
};

// مراكز تجريبية
const sampleCenters = [
    {
        id: 1,
        name: { ar: 'مركز النيل الأخضر', en: 'Nile Green Center' },
        rating: 4.8,
        distance: 2.3,
        prices: { plastic: 12, paper: 6, metal: 18, glass: 8 },
        location: 'المعادي'
    },
    {
        id: 2,
        name: { ar: 'مركز البيئة الصديقة', en: 'Eco-Friendly Center' },
        rating: 4.6,
        distance: 3.5,
        prices: { plastic: 11, paper: 5, metal: 17, glass: 7 },
        location: 'مدينة نصر'
    },
    {
        id: 3,
        name: { ar: 'مركز إعادة التدوير المتقدم', en: 'Advanced Recycling Center' },
        rating: 4.9,
        distance: 1.8,
        prices: { plastic: 13, paper: 7, metal: 19, glass: 9 },
        location: 'الزمالك'
    }
];

// =======================
// الترجمة
// =======================
function t(key) {
    const lang = appData.currentLanguage;
    const translations = { ar: translations_ar, en: translations_en };
    return translations[lang][key] || key;
}

function updateTranslations() {
    document.querySelectorAll('[data-translate]').forEach(el => {
        el.textContent = t(el.getAttribute('data-translate'));
    });
    
    document.querySelectorAll('[data-translate-placeholder]').forEach(el => {
        el.placeholder = t(el.getAttribute('data-translate-placeholder'));
    });
}

function changeLanguage(lang) {
    appData.currentLanguage = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    updateTranslations();
    
    if (appData.currentUser) {
        if (appData.currentUser.type === 'user') {
            renderCenters();
        }
    }
}

// =======================
// الرسائل
// =======================
function showMessage(message, type = 'success') {
    const div = document.createElement('div');
    div.className = `message ${type}`;
    div.innerHTML = `<i class="fas fa-${type === 'success' ? 'check' : 'info'}-circle"></i> ${message}`;
    document.body.appendChild(div);
    
    setTimeout(() => div.remove(), 4000);
}

function showError(message) {
    const errorMsg = document.getElementById('errorMsg');
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
    setTimeout(() => errorMsg.style.display = 'none', 4000);
}

// =======================
// المصادقة
// =======================
function toggleAuthMode(e) {
    e.preventDefault();
    appData.isLogin = !appData.isLogin;
    
    const groups = ['firstNameGroup', 'lastNameGroup', 'phoneGroup', 'accountTypeGroup'];
    groups.forEach(id => {
        document.getElementById(id).style.display = appData.isLogin ? 'none' : 'block';
    });
    
    updateTranslations();
}

function handleAuth(e) {
    e.preventDefault();
    
    const email = document.getElementById('emailInput').value.trim();
    const password = document.getElementById('passwordInput').value.trim();
    
    if (appData.isLogin) {
        // تسجيل دخول
        const user = appData.users[email] || appData.centers[email];
        if (!user || user.password !== password) {
            showError(t('fillAllFields'));
            return;
        }
        appData.currentUser = user;
    } else {
        // تسجيل جديد
        const firstName = document.getElementById('firstNameInput').value.trim();
        const lastName = document.getElementById('lastNameInput').value.trim();
        const phone = document.getElementById('phoneInput').value.trim();
        const accountType = document.getElementById('accountTypeInput').value;
        
        if (!email || !password || !firstName || !lastName || !phone) {
            showError(t('fillAllFields'));
            return;
        }
        
        const newUser = {
            email, password,
            name: `${firstName} ${lastName}`,
            phone,
            type: accountType,
            points: 0,
            bookings: [],
            stats: { totalRecycled: 0, carbonSaved: 0 }
        };
        
        if (accountType === 'user') {
            appData.users[email] = newUser;
        } else {
            appData.centers[email] = newUser;
        }
        appData.currentUser = newUser;
    }
    
    showDashboard();
}

function showDashboard() {
    document.getElementById('authContainer').style.display = 'none';
    document.getElementById('dashboard').classList.add('active');
    document.getElementById('userName').textContent = appData.currentUser.name;
    
    if (appData.currentUser.type === 'user') {
        document.getElementById('userTabs').style.display = 'grid';
        document.getElementById('centerTabs').style.display = 'none';
        document.getElementById('pointsBadge').style.display = 'flex';
        document.getElementById('userPoints').textContent = appData.currentUser.points;
        document.getElementById('recycleSection').classList.add('active');
    } else {
        document.getElementById('userTabs').style.display = 'none';
        document.getElementById('centerTabs').style.display = 'grid';
        document.getElementById('pointsBadge').style.display = 'none';
        document.getElementById('requestsSection').classList.add('active');
        renderRequests();
    }
}

function logout() {
    appData.currentUser = null;
    appData.uploadedPhoto = null;
    document.getElementById('dashboard').classList.remove('active');
    document.getElementById('authContainer').style.display = 'flex';
    document.getElementById('authForm').reset();
    document.getElementById('photoPreview').classList.remove('active');
    document.getElementById('analysisBox').classList.remove('active');
}

// =======================
// التبويبات
// =======================
function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(tabName + 'Section').classList.add('active');
    
    if (tabName === 'stats') renderStats();
    if (tabName === 'bookings') renderBookings();
}

// =======================
// التصوير والتحليل
// =======================
async function handlePhotoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
        appData.uploadedPhoto = event.target.result;
        
        const preview = document.getElementById('photoPreview');
        preview.src = appData.uploadedPhoto;
        preview.classList.add('active');
        
        // رسالة التحليل
        showMessage(t('analyzing'), 'info');
        
        // محاكاة التحليل بالذكاء الاصطناعي
        setTimeout(() => {
            const materials = ['plastic', 'paper', 'metal', 'glass'];
            const randomMaterial = materials[Math.floor(Math.random() * materials.length)];
            const weight = (Math.random() * 5 + 1).toFixed(1);
            const points = Math.floor(weight * 10);
            
            document.getElementById('materialType').textContent = t(randomMaterial);
            document.getElementById('estimatedWeight').textContent = weight + ' كجم';
            document.getElementById('estimatedPoints').textContent = points + ' نقطة';
            
            document.getElementById('analysisBox').classList.add('active');
            document.getElementById('weightInputGroup').style.display = 'block';
            document.getElementById('findCentersBtn').style.display = 'block';
            
            showMessage(t('photoVerified'));
            setTimeout(() => showMessage(t('aiAnalysis'), 'info'), 1000);
            setTimeout(() => showMessage(t('finalVerification'), 'info'), 2000);
        }, 1500);
    };
    reader.readAsDataURL(file);
}

function findCenters() {
    const weight = document.getElementById('weightInput').value;
    if (!weight || weight <= 0) {
        showMessage(t('enterLocation'), 'info');
        return;
    }
    
    document.getElementById('centersCard').style.display = 'block';
    renderCenters();
    
    // Scroll to centers
    document.getElementById('centersCard').scrollIntoView({ behavior: 'smooth' });
}

function renderCenters() {
    const grid = document.getElementById('centersGrid');
    grid.innerHTML = '';
    
    sampleCenters.forEach(center => {
        const centerName = center.name[appData.currentLanguage];
        
        const card = document.createElement('div');
        card.className = 'center-card';
        card.innerHTML = `
            <h4>${centerName}</h4>
            <div class="center-info">
                <div class="center-info-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${center.location}</span>
                </div>
                <div class="center-info-item">
                    <i class="fas fa-road"></i>
                    <span>${center.distance} كم</span>
                </div>
                <div class="center-info-item rating">
                    <i class="fas fa-star"></i>
                    <span class="stars">${'★'.repeat(Math.floor(center.rating))}${'☆'.repeat(5 - Math.floor(center.rating))}</span>
                    <span>(${center.rating})</span>
                </div>
                <div class="center-info-item">
                    <i class="fas fa-dollar-sign"></i>
                    <span>${center.prices.plastic} ${t('pricePerKg')}</span>
                </div>
            </div>
            <div class="center-actions">
                <button class="btn-book" onclick="openBooking(${center.id})">
                    <i class="fas fa-calendar-check"></i>
                    ${t('bookNow')}
                </button>
                <button class="btn-contact" onclick="showMessage('${t('directContact')}', 'info')">
                    <i class="fas fa-phone"></i>
                    ${t('directContact')}
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// =======================
// الحجز
// =======================
function openBooking(centerId) {
    appData.selectedCenter = sampleCenters.find(c => c.id === centerId);
    const materialType = document.getElementById('materialType').textContent;
    document.getElementById('bookingMaterial').value = materialType;
    document.getElementById('bookingModal').classList.add('active');
}

function closeModal() {
    document.getElementById('bookingModal').classList.remove('active');
}

function handleBooking(e) {
    e.preventDefault();
    
    const time = document.getElementById('bookingTime').value;
    const address = document.getElementById('bookingAddress').value;
    
    if (!time) {
        showMessage(t('fillAllFields'), 'info');
        return;
    }
    
    const booking = {
        id: Date.now(),
        center: appData.selectedCenter,
        material: document.getElementById('materialType').textContent,
        weight: document.getElementById('weightInput').value,
        time: time,
        address: address || 'استلام من المركز',
        status: 'pending',
        date: new Date().toISOString()
    };
    
    appData.currentUser.bookings.push(booking);
    appData.requests.push(booking);
    
    closeModal();
    showMessage(t('bookingSuccess'));
    
    // تحديث النقاط
    const points = parseInt(document.getElementById('estimatedPoints').textContent);
    appData.currentUser.points += points;
    document.getElementById('userPoints').textContent = appData.currentUser.points;
    
    // تحديث الإحصائيات
    const weight = parseFloat(document.getElementById('weightInput').value);
    appData.currentUser.stats.totalRecycled += weight;
    appData.currentUser.stats.carbonSaved += weight * 2.5; // تقدير
    
    // إعادة تعيين
    document.getElementById('bookingForm').reset();
    document.getElementById('photoPreview').classList.remove('active');
    document.getElementById('analysisBox').classList.remove('active');
    document.getElementById('weightInputGroup').style.display = 'none';
    document.getElementById('findCentersBtn').style.display = 'none';
    document.getElementById('centersCard').style.display = 'none';
    appData.uploadedPhoto = null;
}

function renderBookings() {
    const list = document.getElementById('bookingsList');
    
    if (!appData.currentUser.bookings || appData.currentUser.bookings.length === 0) {
        list.innerHTML = `
            <div style="text-align: center; padding: 60px 20px; color: #9ca3af;">
                <i class="fas fa-calendar" style="font-size: 60px; margin-bottom: 20px;"></i>
                <h3>لا توجد حجوزات بعد</h3>
                <p>ابدأ بإعادة التدوير الآن!</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = '';
    appData.currentUser.bookings.forEach(booking => {
        const centerName = booking.center.name[appData.currentLanguage];
        const date = new Date(booking.time).toLocaleString(appData.currentLanguage === 'ar' ? 'ar-EG' : 'en-US');
        
        const div = document.createElement('div');
        div.style.cssText = 'padding: 20px; border: 2px solid #e5e7eb; border-radius: 15px; margin-bottom: 15px;';
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">
                <div>
                    <h4 style="color: #065f46; margin-bottom: 8px;">${centerName}</h4>
                    <p style="color: #6b7280; margin-bottom: 5px;">
                        <i class="fas fa-recycle" style="color: #10b981;"></i> ${booking.material} - ${booking.weight} كجم
                    </p>
                    <p style="color: #6b7280; margin-bottom: 5px;">
                        <i class="fas fa-clock" style="color: #10b981;"></i> ${date}
                    </p>
                    <p style="color: #6b7280;">
                        <i class="fas fa-map-marker-alt" style="color: #10b981;"></i> ${booking.address}
                    </p>
                </div>
                <span style="background: #fef3c7; color: #d97706; padding: 6px 12px; border-radius: 8px; font-size: 14px; font-weight: 600;">
                    قيد الانتظار
                </span>
            </div>
        `;
        list.appendChild(div);
    });
}

// =======================
// الإحصائيات
// =======================
function renderStats() {
    const grid = document.getElementById('statsGrid');
    const stats = appData.currentUser.stats;
    
    grid.innerHTML = `
        <div class="stat-card green">
            <i class="stat-icon fas fa-recycle"></i>
            <div class="stat-value">${stats.totalRecycled.toFixed(1)}</div>
            <div class="stat-label" data-translate="totalRecycled">${t('totalRecycled')} (كجم)</div>
        </div>
        <div class="stat-card blue">
            <i class="stat-icon fas fa-leaf"></i>
            <div class="stat-value">${stats.carbonSaved.toFixed(1)}</div>
            <div class="stat-label" data-translate="carbonSaved">${t('carbonSaved')} (كجم)</div>
        </div>
        <div class="stat-card orange">
            <i class="stat-icon fas fa-star"></i>
            <div class="stat-value">${appData.currentUser.points}</div>
            <div class="stat-label" data-translate="pointsEarned">${t('pointsEarned')}</div>
        </div>
        <div class="stat-card purple">
            <i class="stat-icon fas fa-calendar-check"></i>
            <div class="stat-value">${appData.currentUser.bookings.length}</div>
            <div class="stat-label" data-translate="bookingsCount">${t('bookingsCount')}</div>
        </div>
    `;
}

// =======================
// طلبات المركز
// =======================
function renderRequests() {
    const list = document.getElementById('requestsList');
    
    if (appData.requests.length === 0) {
        list.innerHTML = `
            <div style="text-align: center; padding: 60px 20px; color: #9ca3af;">
                <i class="fas fa-inbox" style="font-size: 60px; margin-bottom: 20px;"></i>
                <h3>لا توجد طلبات جديدة</h3>
            </div>
        `;
        return;
    }
    
    list.innerHTML = '';
    appData.requests.forEach((req, index) => {
        const date = new Date(req.time).toLocaleString('ar-EG');
        
        const div = document.createElement('div');
        div.style.cssText = 'padding: 25px; border: 2px solid #e5e7eb; border-radius: 15px; margin-bottom: 20px;';
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 20px;">
                <div>
                    <h4 style="color: #065f46; margin-bottom: 10px;">طلب جديد #${index + 1}</h4>
                    <p style="color: #6b7280; margin-bottom: 8px;">
                        <i class="fas fa-recycle" style="color: #10b981;"></i> ${req.material} - ${req.weight} كجم
                    </p>
                    <p style="color: #6b7280; margin-bottom: 8px;">
                        <i class="fas fa-clock" style="color: #10b981;"></i> ${date}
                    </p>
                    <p style="color: #6b7280;">
                        <i class="fas fa-map-marker-alt" style="color: #10b981;"></i> ${req.address}
                    </p>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                <button onclick="acceptRequest(${index})" style="padding: 12px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; font-family: 'Tajawal', sans-serif;">
                    <i class="fas fa-check"></i> ${t('accept')}
                </button>
                <button onclick="rejectRequest(${index})" style="padding: 12px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; font-family: 'Tajawal', sans-serif;">
                    <i class="fas fa-times"></i> ${t('reject')}
                </button>
            </div>
        `;
        list.appendChild(div);
    });
}

function acceptRequest(index) {
    appData.requests.splice(index, 1);
    renderRequests();
    showMessage('تم قبول الطلب بنجاح!');
}

function rejectRequest(index) {
    appData.requests.splice(index, 1);
    renderRequests();
    showMessage('تم رفض الطلب', 'info');
}

// =======================
// البداية
// =======================
document.addEventListener('DOMContentLoaded', () => {
    // المصادقة
    document.getElementById('authForm').onsubmit = handleAuth;
    document.getElementById('toggleLink').onclick = toggleAuthMode;
    document.getElementById('logoutBtn').onclick = logout;
    
    // اللغة
    document.getElementById('languageSelector').onchange = (e) => changeLanguage(e.target.value);
    
    // التبويبات
    document.getElementById('userTabs').onclick = (e) => {
        const tab = e.target.closest('.tab');
        if (tab) switchTab(tab.dataset.tab);
    };
    
    document.getElementById('centerTabs').onclick = (e) => {
        const tab = e.target.closest('.tab');
        if (tab) switchTab(tab.dataset.tab);
    };
    
    // التصوير
    document.getElementById('photoInput').onchange = handlePhotoUpload;
    document.getElementById('findCentersBtn').onclick = findCenters;
    
    // الحجز
    document.getElementById('bookingForm').onsubmit = handleBooking;
    document.getElementById('bookingModal').onclick = (e) => {
        if (e.target.id === 'bookingModal') closeModal();
    };
    
    updateTranslations();
});