/**
 * Winter Gaming Platform - Main JavaScript
 * Complete Top-up System: Cart, Checkout, Order Tracking, Admin Panel
 */

// ========================================
// Configuration & Constants
// ========================================

const CONFIG = {
  apiBase: '/.netlify/functions',
  storageKeys: {
    token: 'wg_admin_token',
    user: 'wg_admin_user',
    customerToken: 'wg_customer_token',
    customerUser: 'wg_customer_user',
    cart: 'wg_cart',
    orders: 'wg_user_orders',
    theme: 'wg_theme',
    checkoutStep: 'wg_checkout_step',
    checkoutData: 'wg_checkout_data',
    savedGameIds: 'wg_saved_game_ids',
    notifications: 'wg_notifications'
  },
  games: {
    pubg: { name: 'PUBG Mobile', currency: 'UC', color: '#f05a22', icon: '🎮', idField: 'Player ID' },
    freefire: { name: 'Free Fire', currency: 'Diamonds', color: '#ff6b35', icon: '💎', idField: 'Player ID' },
    cod: { name: 'Call of Duty Mobile', currency: 'CP', color: '#e84545', icon: '🔫', idField: 'Player ID' },
    roblox: { name: 'Roblox', currency: 'Robux', color: '#00a2ff', icon: '🧱', idField: 'Username' },
    steam: { name: 'Steam Wallet', currency: 'USD', color: '#1b2838', icon: '🎮', idField: 'Email/Username' },
    playstation: { name: 'PlayStation Store', currency: 'USD', color: '#0066cc', icon: '🎮', idField: 'PSN Email' },
    xbox: { name: 'Xbox Gift Card', currency: 'USD', color: '#107c10', icon: '🎮', idField: 'Xbox Email' },
    googleplay: { name: 'Google Play', currency: 'USD', color: '#4285f4', icon: '▶️', idField: 'Gmail' },
    apple: { name: 'Apple App Store', currency: 'USD', color: '#999999', icon: '🍎', idField: 'Apple ID' }
  },
  paymentMethods: [
    { id: 'vodafone_cash', name: 'فودافون كاش', icon: '📱', desc: 'تحويل فوري من تطبيق فودافون كاش إلى 01055080486', color: '#e81f2d', instructions: '1. افتح تطبيق فودافون كاش\n2. اختر "تحويل فلوس"\n3. أدخل الرقم: 01055080486\n4. أدخل المبلغ\n5. أرسل لقطة شاشة بعد التحويل' },
    { id: 'instapay', name: 'إنستاباي', icon: '⚡', desc: 'تحويل بنكي فوري عبر إنستاباي', color: '#007bff', instructions: '1. افتح تطبيق إنستاباي أو تطبيق بنكك\n2. اختر تحويل إلى رقم حساب/موبايل\n3. أدخل الرقم: 01055080486\n4. أدخل المبلغ والسبب "شحن ألعاب"\n5. أرسل لقطة شاشة' },
    { id: 'fawry', name: 'فوري', icon: '🏪', desc: 'ادفع من أي منفذ فوري أو تطبيق بنكي', color: '#ff6b00', instructions: '1. اذهب لأقرب منفذ فوري أو افتح تطبيق بنكك\n2. اختر "خدمات فوري" → "شحن رصيد/ألعاب"\n3. أدخل كود الخدمة: 12345\n5. ادفع المبلغ + 2 جنيه رسوم\n6. احتفظ بالإيصال وأرسل صورة منه' },
    { id: 'paypal', name: 'PayPal', icon: '💙', desc: 'الدفع الآمن عالمياً عبر باي بال', color: '#0070ba', instructions: 'سيتم توجيهك لصفحة PayPal لإتمام الدفع بأمان' },
    { id: 'card', name: 'فيزا / ماستركارد', icon: '💳', desc: 'بطاقات بنكية عبر بوابة دفع آمنة', color: '#1a1a2e', instructions: 'سيتم توجيهك لصفحة دفع آمنة لإدخال بيانات البطاقة' }
  ],
  orderStatuses: {
    pending: { label: 'قيد المراجعة', color: '#ffb800', icon: '⏳' },
    processing: { label: 'قيد التنفيذ', color: '#00d4ff', icon: '⚙️' },
    completed: { label: 'مكتمل', color: '#00ff88', icon: '✅' },
    cancelled: { label: 'ملغي', color: '#ff4757', icon: '❌' },
    failed: { label: 'فشل الدفع', color: '#ff4757', icon: '💳' }
  }
};

// ========================================
// Utility Functions
// ========================================

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

const createElement = (html) => {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstChild;
};

const formatNumber = (num) => new Intl.NumberFormat('ar-EG').format(num);

const formatCurrency = (amount, currency = 'EGP') => {
  if (currency === 'USD') return `$${formatNumber(amount)}`;
  return `${formatNumber(amount)} ${currency === 'EGP' ? 'ج.م' : currency}`;
};

const debounce = (fn, delay) => {
  let timeoutId;
  return (...args) => { clearTimeout(timeoutId); timeoutId = setTimeout(() => fn(...args), delay); };
};

const throttle = (fn, limit) => {
  let inThrottle;
  return (...args) => { if (!inThrottle) { fn(...args); inThrottle = true; setTimeout(() => inThrottle = false, limit); } };
};

const generateOrderId = () => `WG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

// ========================================
// State Management
// ========================================

const State = {
  user: null,
  token: null,
  cart: [],
  userOrders: [],
  content: { videos: [], products: [], settings: {} },
  isLoading: false,
  checkoutData: {
    step: 1,
    customerInfo: {},
    paymentMethod: null,
    proofImage: null
  },

  init() {
    this.token = localStorage.getItem(CONFIG.storageKeys.token);
    const userStr = localStorage.getItem(CONFIG.storageKeys.user);
    if (userStr) this.user = JSON.parse(userStr);
    
    // Customer auth
    this.customerToken = localStorage.getItem(CONFIG.storageKeys.customerToken);
    const customerStr = localStorage.getItem(CONFIG.storageKeys.customerUser);
    if (customerStr) this.customer = JSON.parse(customerStr);
    
    const cartStr = localStorage.getItem(CONFIG.storageKeys.cart);
    if (cartStr) this.cart = JSON.parse(cartStr);
    
    const ordersStr = localStorage.getItem(CONFIG.storageKeys.orders);
    if (ordersStr) this.userOrders = JSON.parse(ordersStr);
    
    const savedIdsStr = localStorage.getItem(CONFIG.storageKeys.savedGameIds);
    if (savedIdsStr) this.savedGameIds = JSON.parse(savedIdsStr);
    
    const checkoutStep = localStorage.getItem(CONFIG.storageKeys.checkoutStep);
    if (checkoutStep) this.checkoutData.step = parseInt(checkoutStep);
    
    const checkoutData = localStorage.getItem(CONFIG.storageKeys.checkoutData);
    if (checkoutData) this.checkoutData = { ...this.checkoutData, ...JSON.parse(checkoutData) };
    
    this.loadContent();
    this.updateCartUI();
    this.updateAuthUI();
  },

  // Customer Authentication
  async customerLogin(email, password) {
    // In production, call API endpoint
    // For now, simulate with localStorage
    const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
    const user = users[email];
    
    if (!user || user.password !== this.hashPassword(password)) {
      throw new Error('بريد إلكتروني أو كلمة مرور غير صحيحة');
    }
    
    this.customerToken = this.generateCustomerToken();
    this.customer = { ...user, token: this.customerToken };
    
    localStorage.setItem(CONFIG.storageKeys.customerToken, this.customerToken);
    localStorage.setItem(CONFIG.storageKeys.customerUser, JSON.stringify(this.customer));
    
    this.updateAuthUI();
    return true;
  },

  async customerRegister(data) {
    const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
    
    if (users[data.email]) {
      throw new Error('هذا البريد الإلكتروني مسجل بالفعل');
    }
    
    const user = {
      id: 'CUST-' + Date.now().toString(36).toUpperCase(),
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      password: this.hashPassword(data.password),
      createdAt: new Date().toISOString(),
      savedGameIds: {},
      preferences: {
        notifications: true,
        newsletter: data.newsletter || false,
        language: 'ar',
        currency: 'EGP'
      }
    };
    
    users[data.email] = user;
    localStorage.setItem('wg_customers', JSON.stringify(users));
    
    // Auto login after registration
    return this.customerLogin(data.email, data.password);
  },

  customerLogout() {
    this.customerToken = null;
    this.customer = null;
    localStorage.removeItem(CONFIG.storageKeys.customerToken);
    localStorage.removeItem(CONFIG.storageKeys.customerUser);
    this.updateAuthUI();
    UI.showToast('تم تسجيل الخروج بنجاح', 'success');
  },

  async customerForgotPassword(email) {
    const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
    const user = users[email];
    
    if (!user) {
      // Don't reveal if email exists
      UI.showToast('إذا كان البريد الإلكتروني مسجلاً، سنرسل لك رابط الاستعادة', 'success');
      return;
    }
    
    // In production: send email with reset token
    // For demo: show success
    UI.showToast('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني', 'success');
  },

  async customerResetPassword(token, newPassword) {
    // In production: verify token and update password
    UI.showToast('تم إعادة تعيين كلمة المرور بنجاح', 'success');
  },

  updateCustomerProfile(data) {
    if (!this.customer) return false;
    
    this.customer = { ...this.customer, ...data };
    localStorage.setItem(CONFIG.storageKeys.customerUser, JSON.stringify(this.customer));
    
    // Update in users DB
    const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
    if (users[this.customer.email]) {
      users[this.customer.email] = { ...users[this.customer.email], ...data };
      localStorage.setItem('wg_customers', JSON.stringify(users));
    }
    
    this.updateAuthUI();
    return true;
  },

  changeCustomerPassword(currentPassword, newPassword) {
    if (!this.customer) return false;
    
    const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
    const user = users[this.customer.email];
    
    if (!user || user.password !== this.hashPassword(currentPassword)) {
      throw new Error('كلمة المرور الحالية غير صحيحة');
    }
    
    user.password = this.hashPassword(newPassword);
    localStorage.setItem('wg_customers', JSON.stringify(users));
    
    UI.showToast('تم تغيير كلمة المرور بنجاح', 'success');
    return true;
  },

  deleteCustomerAccount() {
    if (!this.customer) return false;
    
    const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
    delete users[this.customer.email];
    localStorage.setItem('wg_customers', JSON.stringify(users));
    
    this.customerLogout();
    UI.showToast('تم حذف الحساب نهائياً', 'success');
  },

  // Saved Game IDs
  saveGameId(gameKey, gameId) {
    if (!this.customer) return false;
    
    if (!this.savedGameIds) this.savedGameIds = {};
    this.savedGameIds[gameKey] = gameId;
    
    localStorage.setItem(CONFIG.storageKeys.savedGameIds, JSON.stringify(this.savedGameIds));
    
    // Update in customer data
    if (this.customer) {
      this.customer.savedGameIds = this.savedGameIds;
      localStorage.setItem(CONFIG.storageKeys.customerUser, JSON.stringify(this.customer));
      
      const users = JSON.parse(localStorage.getItem('wg_customers') || '{}');
      if (users[this.customer.email]) {
        users[this.customer.email].savedGameIds = this.savedGameIds;
        localStorage.setItem('wg_customers', JSON.stringify(users));
      }
    }
    
    return true;
  },

  removeGameId(gameKey) {
    if (!this.savedGameIds) return;
    delete this.savedGameIds[gameKey];
    localStorage.setItem(CONFIG.storageKeys.savedGameIds, JSON.stringify(this.savedGameIds));
    
    if (this.customer) {
      this.customer.savedGameIds = this.savedGameIds;
      localStorage.setItem(CONFIG.storageKeys.customerUser, JSON.stringify(this.customer));
    }
  },

  getSavedGameId(gameKey) {
    return this.savedGameIds?.[gameKey] || '';
  },

  // Password hashing (simple demo - use bcrypt in production)
  hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return 'sha256_' + Math.abs(hash).toString(16) + '_' + password.length;
  },

  generateCustomerToken() {
    return 'cust_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 15);
  },

  isCustomerLoggedIn() {
    return !!this.customerToken && !!this.customer;
  },

  isAdminLoggedIn() {
    return !!this.token && !!this.user;
  },

  async loadContent() {
    try {
      const res = await fetch(`${CONFIG.apiBase}/get-content`);
      if (res.ok) {
        this.content = await res.json();
        this.renderContent();
      }
    } catch (e) {
      console.warn('Using default content');
      this.content = this.getDefaultContent();
      this.renderContent();
    }
  },

  getDefaultContent() {
    return {
      videos: [
        { id: 1, title: 'أفضل إعدادات PUBG Mobile للموسم الجديد', platform: 'youtube', game: 'pubg', thumbnail: '', duration: '12:34', views: '45K', date: '2024-01-15', url: '#' },
        { id: 2, title: 'طريقة شحن UC مجاناً - حقيقة أم نصب؟', platform: 'tiktok', game: 'pubg', thumbnail: '', duration: '0:59', views: '120K', date: '2024-01-14', url: '#' },
        { id: 3, title: 'مراجعة تحديث Free Fire الجديد OB43', platform: 'instagram', game: 'freefire', thumbnail: '', duration: '3:21', views: '89K', date: '2024-01-13', url: '#' },
        { id: 4, title: 'أفضل 5 أسلحة في COD Mobile بعد التحديث', platform: 'youtube', game: 'cod', thumbnail: '', duration: '8:45', views: '67K', date: '2024-01-12', url: '#' },
        { id: 5, title: 'بناء لعبة في Roblox Studio - للمبتدئين', platform: 'tiktok', game: 'roblox', thumbnail: '', duration: '0:55', views: '230K', date: '2024-01-11', url: '#' },
        { id: 6, title: 'أكواد استرداد مجانية للعبة PUBG', platform: 'instagram', game: 'pubg', thumbnail: '', duration: '1:30', views: '156K', date: '2024-01-10', url: '#' }
      ],
      products: [
        // PUBG Mobile
        { id: 'pubg_60', game: 'pubg', title: '60 UC', denom: '60 UC', price: 35, original: 45, badge: 'popular', description: 'مناسب للباقات الصغيرة والمبتدئين' },
        { id: 'pubg_325', game: 'pubg', title: '325 UC', denom: '325 UC', price: 165, original: 190, badge: 'best', description: 'الأكثر مبيعاً - قيمة ممتازة' },
        { id: 'pubg_660', game: 'pubg', title: '660 UC', denom: '660 UC', price: 320, original: 370, badge: '', description: 'مثالي لشراء Royale Pass' },
        { id: 'pubg_1800', game: 'pubg', title: '1800 UC', denom: '1800 UC', price: 850, original: 980, badge: '', description: 'للمحترفين - يغطي عدة مواسم' },
        { id: 'pubg_3850', game: 'pubg', title: '3850 UC', denom: '3850 UC', price: 1750, original: 2000, badge: 'best', description: 'باقة ضخمة - توفير 250 ج.م' },
        { id: 'pubg_8100', game: 'pubg', title: '8100 UC', denom: '8100 UC', price: 3600, original: 4200, badge: '', description: 'للفرق واللاعبين المحترفين' },
        
        // Free Fire
        { id: 'ff_100', game: 'freefire', title: '100 Diamonds', denom: '100 جواهر', price: 25, original: 30, badge: 'popular', description: 'للبداية - صناديق وأزياء' },
        { id: 'ff_310', game: 'freefire', title: '310 Diamonds', denom: '310 جواهر', price: 70, original: 85, badge: 'best', description: 'الأكثر طلباً - Elite Pass' },
        { id: 'ff_520', game: 'freefire', title: '520 Diamonds', denom: '520 جواهر', price: 115, original: 135, badge: '', description: 'مناسب لموسم كامل' },
        { id: 'ff_1060', game: 'freefire', title: '1060 Diamonds', denom: '1060 جواهر', price: 225, original: 260, badge: 'best', description: 'قيمة ممتازة - 2 Elite Pass' },
        { id: 'ff_2180', game: 'freefire', title: '2180 Diamonds', denom: '2180 جواهر', price: 450, original: 520, badge: '', description: 'للمحترفين والمنشئين' },
        { id: 'ff_5600', game: 'freefire', title: '5600 Diamonds', denom: '5600 جواهر', price: 1100, original: 1300, badge: '', description: 'باقة ضخمة للفرق' },
        
        // COD Mobile
        { id: 'cod_80', game: 'cod', title: '80 CP', denom: '80 CP', price: 30, original: 38, badge: 'popular', description: 'للباتل باس والأسلحة' },
        { id: 'cod_400', game: 'cod', title: '400 CP', denom: '400 CP', price: 140, original: 165, badge: 'best', description: 'Battle Pass + أزياء' },
        { id: 'cod_800', game: 'cod', title: '800 CP', denom: '800 CP', price: 270, original: 320, badge: '', description: 'موسم كامل + إضافات' },
        { id: 'cod_2000', game: 'cod', title: '2000 CP', denom: '2000 CP', price: 650, original: 750, badge: 'best', description: 'للمحترفين - عدة مواسم' },
        { id: 'cod_4000', game: 'cod', title: '4000 CP', denom: '4000 CP', price: 1250, original: 1450, badge: '', description: 'باقة الفرق والكلانات' },
        { id: 'cod_8000', game: 'cod', title: '8000 CP', denom: '8000 CP', price: 2400, original: 2800, badge: '', description: 'للإنفاق الكبير' },
        
        // Roblox
        { id: 'roblox_400', game: 'roblox', title: '400 Robux', denom: '400 روبوكس', price: 45, original: 55, badge: 'popular', description: 'للأزياء والإكسسوارات' },
        { id: 'roblox_800', game: 'roblox', title: '800 Robux', denom: '800 روبوكس', price: 85, original: 100, badge: 'best', description: 'Game Passes + أزياء' },
        { id: 'roblox_1700', game: 'roblox', title: '1700 Robux', denom: '1700 روبوكس', price: 170, original: 200, badge: '', description: 'مطورين - إعلانات الألعاب' },
        { id: 'roblox_4500', game: 'roblox', title: '4500 Robux', denom: '4500 روبوكس', price: 420, original: 500, badge: 'best', description: 'للأستديوهات والمشاريع الكبيرة' },
        { id: 'roblox_10000', game: 'roblox', title: '10000 Robux', denom: '10000 روبوكس', price: 900, original: 1100, badge: '', description: 'باقة احترافية' },
        
        // Gift Cards - Steam
        { id: 'steam_5', game: 'steam', title: '$5 Steam Wallet', denom: '$5', price: 180, original: 200, badge: 'popular', description: 'ألعاب رخيصة وإضافات' },
        { id: 'steam_10', game: 'steam', title: '$10 Steam Wallet', denom: '$10', price: 350, original: 390, badge: 'best', description: 'ألعاب متوسطة + DLC' },
        { id: 'steam_20', game: 'steam', title: '$20 Steam Wallet', denom: '$20', price: 680, original: 750, badge: '', description: 'ألعاب AAA الحديثة' },
        { id: 'steam_50', game: 'steam', title: '$50 Steam Wallet', denom: '$50', price: 1650, original: 1850, badge: 'best', description: 'مكتبة ألعاب كاملة' },
        { id: 'steam_100', game: 'steam', title: '$100 Steam Wallet', denom: '$100', price: 3250, original: 3650, badge: '', description: 'للجامعيين والفرق' },
        
        // PlayStation
        { id: 'ps_10', game: 'playstation', title: '$10 PSN Card', denom: '$10', price: 350, original: 390, badge: 'popular', description: 'إضافات وألعاب صغيرة' },
        { id: 'ps_25', game: 'playstation', title: '$25 PSN Card', denom: '$25', price: 850, original: 950, badge: 'best', description: 'ألعاب PS4/PS5 + اشتراكات' },
        { id: 'ps_50', game: 'playstation', title: '$50 PSN Card', denom: '$50', price: 1650, original: 1850, badge: '', description: 'ألعاب كاملة + PS Plus' },
        { id: 'ps_100', game: 'playstation', title: '$100 PSN Card', denom: '$100', price: 3250, original: 3650, badge: '', description: 'لللاعبين المحترفين' },
        
        // Xbox
        { id: 'xbox_10', game: 'xbox', title: '$10 Xbox Gift Card', denom: '$10', price: 350, original: 390, badge: 'popular', description: 'Game Pass + ألعاب' },
        { id: 'xbox_25', game: 'xbox', title: '$25 Xbox Gift Card', denom: '$25', price: 850, original: 950, badge: 'best', description: 'Game Pass Ultimate' },
        { id: 'xbox_50', game: 'xbox', title: '$50 Xbox Gift Card', denom: '$50', price: 1650, original: 1850, badge: '', description: 'ألعاب + اشتراكات' },
        { id: 'xbox_100', game: 'xbox', title: '$100 Xbox Gift Card', denom: '$100', price: 3250, original: 3650, badge: '', description: 'باقة احترافية' },
        
        // Google Play
        { id: 'gp_5', game: 'googleplay', title: '$5 Google Play', denom: '$5', price: 180, original: 200, badge: 'popular', description: 'تطبيقات وألعاب أندرويد' },
        { id: 'gp_10', game: 'googleplay', title: '$10 Google Play', denom: '$10', price: 350, original: 390, badge: 'best', description: 'اشتراكات + مشتريات داخل التطبيق' },
        { id: 'gp_25', game: 'googleplay', title: '$25 Google Play', denom: '$25', price: 850, original: 950, badge: '', description: 'سنوي للتطبيقات المدفوعة' },
        { id: 'gp_50', game: 'googleplay', title: '$50 Google Play', denom: '$50', price: 1650, original: 1850, badge: '', description: 'للاستخدام المكثف' },
        
        // Apple
        { id: 'apple_5', game: 'apple', title: '$5 Apple Gift Card', denom: '$5', price: 180, original: 200, badge: 'popular', description: 'App Store + iCloud + Music' },
        { id: 'apple_10', game: 'apple', title: '$10 Apple Gift Card', denom: '$10', price: 350, original: 390, badge: 'best', description: 'اشتراكات iCloud + تطبيقات' },
        { id: 'apple_25', game: 'apple', title: '$25 Apple Gift Card', denom: '$25', price: 850, original: 950, badge: '', description: 'سنوي للخدمات' },
        { id: 'apple_50', game: 'apple', title: '$50 Apple Gift Card', denom: '$50', price: 1650, original: 1850, badge: '', description: 'للاستخدام العائلي' }
      ],
      settings: {
        siteName: 'Winter Gaming',
        siteDesc: 'منصتك الموثوقة لشحن الألعاب والبطاقات الرقمية',
        discordUrl: 'https://discord.com/invite/3PD8UGx4Ak',
        tiktokUrl: 'https://www.tiktok.com/@winter_gaming0',
        instagramUrl: 'https://www.instagram.com/winter_gaming0?psln=ZGJmN3dranNhbzI4',
        youtubeUrl: 'https://www.youtube.com/@winter_gaming0',
        kickUrl: 'https://kick.com/wintergaming0',
        whatsappChannelUrl: 'https://www.whatsapp.com/channel/0029VbDgfinLSmbWKSHB8x3K',
        donationUrl: 'https://tikalert-eg.com/WinterGaming',
        contactEmail: 'ofadel805@gmail.com',
        phone: '+20 10 5508 0486',
        address: 'القاهرة، مصر',
        vodafoneNumber: '01055080486',
        fawryCode: '12345'
      }
    };
  },

  // Cart Management
  addToCart(productId, quantity = 1) {
    const product = this.content.products.find(p => p.id === productId);
    if (!product) return false;
    
    const existing = this.cart.find(item => item.id === productId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      this.cart.push({ 
        ...product, 
        quantity,
        addedAt: new Date().toISOString()
      });
    }
    this.saveCart();
    this.updateCartUI();
    UI.showToast(`تم إضافة ${product.title} للسلة`, 'success');
    return true;
  },

  removeFromCart(productId) {
    this.cart = this.cart.filter(item => item.id !== productId);
    this.saveCart();
    this.updateCartUI();
  },

  updateQuantity(productId, quantity) {
    const item = this.cart.find(i => i.id === productId);
    if (item) {
      if (quantity <= 0) {
        this.removeFromCart(productId);
      } else {
        item.quantity = quantity;
        this.saveCart();
        this.updateCartUI();
      }
    }
  },

  getCartTotal() {
    return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  },

  getCartCount() {
    return this.cart.reduce((sum, item) => sum + item.quantity, 0);
  },

  clearCart() {
    this.cart = [];
    this.saveCart();
    this.updateCartUI();
  },

  saveCart() {
    localStorage.setItem(CONFIG.storageKeys.cart, JSON.stringify(this.cart));
  },

  updateCartUI() {
    // Update cart count in header
    $$('.cart-count').forEach(el => el.textContent = this.getCartCount());
    $$('.cart-total').forEach(el => el.textContent = formatCurrency(this.getCartTotal()));
    
    // Update cart dropdown if open
    const cartDropdown = $('#cart-dropdown');
    if (cartDropdown && cartDropdown.classList.contains('active')) {
      this.renderCartDropdown();
    }
  },

  renderCartDropdown() {
    const dropdown = $('#cart-dropdown');
    if (!dropdown) return;
    
    if (this.cart.length === 0) {
      dropdown.querySelector('.cart-items').innerHTML = `
        <div class="cart-empty">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>
          <p>السلة فارغة</p>
        </div>
      `;
      return;
    }
    
    dropdown.querySelector('.cart-items').innerHTML = this.cart.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <div class="cart-item-info">
          <span class="cart-item-name">${CONFIG.games[item.game].icon} ${item.title}</span>
          <span class="cart-item-price">${formatCurrency(item.price)} × ${item.quantity}</span>
        </div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="State.updateQuantity('${item.id}', ${item.quantity - 1})">−</button>
          <span class="qty-value">${item.quantity}</span>
          <button class="qty-btn" onclick="State.updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
          <button class="remove-btn" onclick="State.removeFromCart('${item.id}')" aria-label="حذف">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
    `).join('');
    
    dropdown.querySelector('.cart-footer').innerHTML = `
      <div class="cart-summary">
        <span>الإجمالي:</span>
        <span class="cart-total">${formatCurrency(this.getCartTotal())}</span>
      </div>
      <button class="btn btn-primary btn-full" onclick="UI.openCheckout()">الذهاب للدفع</button>
    `;
  },

  // Checkout Flow
  startCheckout() {
    if (this.cart.length === 0) {
      UI.showToast('السلة فارغة', 'error');
      return false;
    }
    this.checkoutData = { step: 1, customerInfo: {}, paymentMethod: null, proofImage: null };
    this.saveCheckoutState();
    UI.openCheckoutModal();
    return true;
  },

  nextCheckoutStep() {
    if (this.checkoutData.step < 4) {
      this.checkoutData.step++;
      this.saveCheckoutState();
      UI.renderCheckoutStep(this.checkoutData.step);
    }
  },

  prevCheckoutStep() {
    if (this.checkoutData.step > 1) {
      this.checkoutData.step--;
      this.saveCheckoutState();
      UI.renderCheckoutStep(this.checkoutData.step);
    }
  },

  setCustomerInfo(info) {
    this.checkoutData.customerInfo = { ...this.checkoutData.customerInfo, ...info };
    this.saveCheckoutState();
  },

  setPaymentMethod(methodId) {
    this.checkoutData.paymentMethod = methodId;
    this.saveCheckoutState();
  },

  setProofImage(file) {
    this.checkoutData.proofImage = file;
    this.saveCheckoutState();
  },

  saveCheckoutState() {
    localStorage.setItem(CONFIG.storageKeys.checkoutStep, this.checkoutData.step);
    localStorage.setItem(CONFIG.storageKeys.checkoutData, JSON.stringify(this.checkoutData));
  },

  clearCheckoutState() {
    this.checkoutData = { step: 1, customerInfo: {}, paymentMethod: null, proofImage: null };
    localStorage.removeItem(CONFIG.storageKeys.checkoutStep);
    localStorage.removeItem(CONFIG.storageKeys.checkoutData);
  },

  async submitOrder() {
    const { customerInfo, paymentMethod, cart } = this.checkoutData;
    
    // Validation
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.gameId) {
      UI.showToast('يرجى إكمال بياناتك أولاً', 'error');
      return false;
    }
    if (!paymentMethod) {
      UI.showToast('اختر طريقة دفع', 'error');
      return false;
    }
    if (this.cart.length === 0) {
      UI.showToast('السلة فارغة', 'error');
      return false;
    }
    
    const orderData = {
      orderId: generateOrderId(),
      items: this.cart.map(item => ({
        productId: item.id,
        title: item.title,
        game: item.game,
        denom: item.denom,
        price: item.price,
        quantity: item.quantity
      })),
      total: this.getCartTotal(),
      customerInfo,
      paymentMethod,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    UI.showLoading('جاري إرسال طلبك...');
    
    try {
      const res = await fetch(`${CONFIG.apiBase}/submit-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      const data = await res.json();
      
      if (data.success) {
        // Save to user orders
        this.userOrders.unshift({ ...orderData, orderNumber: data.orderNumber });
        localStorage.setItem(CONFIG.storageKeys.orders, JSON.stringify(this.userOrders));
        
        // Clear cart and checkout
        this.clearCart();
        this.clearCheckoutState();
        
        UI.closeModal('checkout-modal');
        UI.showOrderSuccess(orderData.orderId, data.orderNumber);
        return true;
      } else {
        throw new Error(data.message || 'فشل في إنشاء الطلب');
      }
    } catch (err) {
      UI.showToast(err.message, 'error');
      return false;
    } finally {
      UI.hideLoading();
    }
  },

  // User Orders
  getUserOrders() {
    return this.userOrders;
  },

  getOrderById(orderId) {
    return this.userOrders.find(o => o.orderId === orderId);
  },

  // Auth
  async login(email, password) {
    const res = await fetch(`${CONFIG.apiBase}/admin-auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email, password })
    });
    const data = await res.json();
    if (data.success) {
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem(CONFIG.storageKeys.token, data.token);
      localStorage.setItem(CONFIG.storageKeys.user, JSON.stringify(data.user));
      return true;
    }
    throw new Error(data.message || 'فشل تسجيل الدخول');
  },

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem(CONFIG.storageKeys.token);
    localStorage.removeItem(CONFIG.storageKeys.user);
    window.location.href = '/admin.html';
  },

  // Content Rendering
  renderContent() {
    this.renderVideos();
    this.renderProducts();
    this.updateSiteInfo();
  },

  renderVideos(filter = 'all') {
    const container = $('#videos-grid');
    if (!container) return;
    let videos = this.content.videos;
    if (filter !== 'all') videos = videos.filter(v => v.platform === filter);
    container.innerHTML = videos.map(v => this.createVideoCard(v)).join('');
  },

  createVideoCard(video) {
    const game = CONFIG.games[video.game] || { name: video.game, color: '#666', icon: '🎮' };
    const platformIcons = { youtube: '▶️', tiktok: '🎵', instagram: '📷' };
    return `
      <article class="video-card" data-game="${video.game}" data-platform="${video.platform}">
        <div class="video-thumb">
          <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem;background:linear-gradient(135deg,${game.color},${CONFIG.accentPrimary});">${game.icon}</div>
          <span class="video-duration">${video.duration}</span>
          <span class="video-platform platform-${video.platform}">${platformIcons[video.platform]}</span>
        </div>
        <div class="video-info">
          <h3 class="video-title">${this.escapeHtml(video.title)}</h3>
          <div class="video-meta">
            <span class="video-game" style="background:${game.color}20;color:${game.color}">${game.name}</span>
            <span>${this.escapeHtml(video.views)} مشاهدة</span>
            <span>${this.formatDate(video.date)}</span>
          </div>
        </div>
      </article>
    `;
  },

  renderProducts(filter = 'all') {
    const container = $('#products-grid');
    if (!container) return;
    let products = this.content.products;
    if (filter !== 'all') products = products.filter(p => p.game === filter);
    container.innerHTML = products.map(p => this.createProductCard(p)).join('');
  },

  createProductCard(product) {
    const game = CONFIG.games[product.game] || { name: product.game, color: '#666', icon: '🎮' };
    const badge = product.badge ? `<span class="product-badge badge-${product.badge}">${this.getBadgeText(product.badge)}</span>` : '';
    const discount = product.original ? Math.round((1 - product.price / product.original) * 100) : 0;
    return `
      <article class="product-card" data-game="${product.game}" style="--product-color: ${game.color};">
        <div class="product-image">
          ${badge}
          ${discount ? `<span class="discount-badge">-${discount}%</span>` : ''}
          <span>${game.icon}</span>
        </div>
        <div class="product-info">
          <span class="product-game">${game.name}</span>
          <h3 class="product-title">${this.escapeHtml(product.title)}</h3>
          ${product.description ? `<p class="product-desc">${this.escapeHtml(product.description)}</p>` : ''}
          <div class="product-pricing">
            <span class="product-price">${formatCurrency(product.price)}</span>
            ${product.original ? `<span class="product-original">${formatCurrency(product.original)}</span>` : ''}
            <span class="product-denom">(${product.denom})</span>
          </div>
          <button class="btn btn-primary btn-full" onclick="State.addToCart('${product.id}')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>
            أضف للسلة
          </button>
        </div>
      </article>
    `;
  },

  getBadgeText(badge) {
    const texts = { popular: 'الأكثر طلباً', best: 'الأفضل قيمة', new: 'جديد' };
    return texts[badge] || badge;
  },

  updateSiteInfo() {
    const s = this.content.settings;
    $$('.logo-text').forEach(el => el.textContent = s.siteName);
    const metaDesc = $('meta[name="description"]');
    if (metaDesc) metaDesc.content = s.siteDesc;
    $('#discord-link')?.setAttribute('href', s.discordUrl);
    $('#tiktok-link')?.setAttribute('href', s.tiktokUrl);
    $('#instagram-link')?.setAttribute('href', s.instagramUrl);
    $('#youtube-link')?.setAttribute('href', s.youtubeUrl);
    $('#kick-link')?.setAttribute('href', s.kickUrl);
    $('#whatsapp-link')?.setAttribute('href', s.whatsappChannelUrl);
    $('#donation-link')?.setAttribute('href', s.donationUrl);
    $('#footer-email')?.textContent = s.contactEmail;
    $('#footer-phone')?.textContent = s.phone;
    $('#footer-address')?.textContent = s.address;
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  formatDate(dateStr) {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  }
};

// ========================================
// UI Module - Complete Interface
// ========================================

const UI = {
  modals: new Map(),
  loadingOverlay: null,

  init() {
    this.setupModals();
    this.setupNavigation();
    this.setupTabs();
    this.setupForms();
    this.setupScrollEffects();
    this.setupCartDropdown();
    this.createLoadingOverlay();
    this.restoreCheckoutIfNeeded();
  },

  setupModals() {
    $$('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) this.closeModal(overlay.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAllModals();
    });
    $$('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal(btn.closest('.modal-overlay').id));
    });
  },

  openModal(modalId) {
    const modal = $(`#${modalId}`);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        const input = modal.querySelector('input, select, textarea');
        if (input) input.focus();
      }, 100);
    }
  },

  closeModal(modalId) {
    const modal = $(`#${modalId}`);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
      const form = modal.querySelector('form');
      if (form) form.reset();
    }
  },

  closeAllModals() {
    $$('.modal-overlay.active').forEach(m => this.closeModal(m.id));
  },

  // Cart Dropdown
  setupCartDropdown() {
    const cartBtn = $('#cart-btn');
    const cartDropdown = $('#cart-dropdown');
    
    if (cartBtn && cartDropdown) {
      cartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        cartDropdown.classList.toggle('active');
        if (cartDropdown.classList.contains('active')) {
          State.renderCartDropdown();
        }
      });
      
      document.addEventListener('click', (e) => {
        if (!cartDropdown.contains(e.target) && !cartBtn.contains(e.target)) {
          cartDropdown.classList.remove('active');
        }
      });
    }
  },

  // Checkout Modal
  openCheckoutModal() {
    const modal = $('#checkout-modal');
    if (!modal) return;
    
    // Build checkout HTML if not exists
    if (!modal.querySelector('.checkout-steps')) {
      this.buildCheckoutModal();
    }
    
    this.renderCheckoutStep(State.checkoutData.step);
    this.openModal('checkout-modal');
  },

  buildCheckoutModal() {
    const modal = $('#checkout-modal');
    modal.innerHTML = `
      <div class="modal" style="max-width: 600px; max-height: 90vh; overflow-y: auto;">
        <header class="modal-header">
          <div class="checkout-progress">
            <div class="progress-steps">
              <div class="progress-step" data-step="1"><span>1</span><span class="step-label">البيانات</span></div>
              <div class="progress-line"></div>
              <div class="progress-step" data-step="2"><span>2</span><span class="step-label">الدفع</span></div>
              <div class="progress-line"></div>
              <div class="progress-step" data-step="3"><span>3</span><span class="step-label">الإثبات</span></div>
              <div class="progress-line"></div>
              <div class="progress-step" data-step="4"><span>4</span><span class="step-label">تأكيد</span></div>
            </div>
          </div>
          <button class="modal-close" aria-label="إغلاق"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </header>
        <div class="modal-body">
          <form id="checkout-form" novalidate>
            <div class="checkout-steps"></div>
          </form>
        </div>
      </div>
    `;
    
    // Re-attach close handler
    modal.querySelector('.modal-close').addEventListener('click', () => this.closeModal('checkout-modal'));
  },

  renderCheckoutStep(step) {
    const container = $('.checkout-steps');
    if (!container) return;
    
    // Update progress indicators
    $$('.progress-step').forEach((el, i) => {
      const stepNum = i + 1;
      el.classList.toggle('active', stepNum === step);
      el.classList.toggle('completed', stepNum < step);
      el.querySelector('span').textContent = stepNum < step ? '✓' : stepNum;
    });
    
    const steps = {
      1: this.renderStepCustomerInfo(),
      2: this.renderStepPaymentMethod(),
      3: this.renderStepProofUpload(),
      4: this.renderStepConfirmation()
    };
    
    container.innerHTML = steps[step] || steps[1];
    this.bindCheckoutEvents(step);
  },

  renderStepCustomerInfo() {
    const games = State.content.products.map(p => p.game).filter((v, i, a) => a.indexOf(v) === i);
    return `
      <div class="checkout-step">
        <h3>معلومات العميل</h3>
        <p class="step-hint">سيتم التواصل معك على هذا الرقم لإتمام الشحن</p>
        
        <div class="form-group">
          <label class="form-label" for="customer_name">الاسم الكامل <span class="required">*</span></label>
          <input type="text" id="customer_name" name="customer_name" class="form-input" required value="${State.checkoutData.customerInfo.name || ''}" placeholder="أحمد محمد علي">
          <div class="form-error"></div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="customer_phone">رقم الهاتف (واتساب) <span class="required">*</span></label>
          <input type="tel" id="customer_phone" name="customer_phone" class="form-input" required value="${State.checkoutData.customerInfo.phone || ''}" placeholder="01055080486" pattern="^01[0-25]\\d{8}$">
          <div class="form-error"></div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="customer_email">الإيميل (اختياري)</label>
          <input type="email" id="customer_email" name="customer_email" class="form-input" value="${State.checkoutData.customerInfo.email || ''}" placeholder="ahmed@example.com">
          <div class="form-error"></div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="customer_game">اللعبة <span class="required">*</span></label>
          <select id="customer_game" name="customer_game" class="form-select" required>
            <option value="">اختر اللعبة</option>
            ${Object.entries(CONFIG.games).map(([key, g]) => `
              <option value="${key}" ${State.checkoutData.customerInfo.game === key ? 'selected' : ''}>${g.icon} ${g.name}</option>
            `).join('')}
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="customer_game_id">${CONFIG.games[State.checkoutData.customerInfo.game]?.idField || 'معرف اللاعب/الحساب'} <span class="required">*</span></label>
          <input type="text" id="customer_game_id" name="customer_game_id" class="form-input" required value="${State.checkoutData.customerInfo.gameId || ''}" placeholder="مثال: 123456789 أو UserName#1234">
          <div class="form-error"></div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="customer_notes">ملاحظات إضافية</label>
          <textarea id="customer_notes" name="customer_notes" class="form-textarea" rows="3" placeholder="أي تعليمات خاصة...">${State.checkoutData.customerInfo.notes || ''}</textarea>
        </div>
        
        <div class="checkout-actions">
          <button type="button" class="btn btn-secondary btn-full" onclick="UI.prevCheckoutStep()">العودة</button>
          <button type="button" class="btn btn-primary btn-full" onclick="UI.validateAndNextStep(1)">التالي</button>
        </div>
      </div>
    `;
  },

  renderStepPaymentMethod() {
    return `
      <div class="checkout-step">
        <h3>اختر طريقة الدفع</h3>
        <p class="step-hint">اختر الطريقة المناسبة لك، ستظهر التعليمات بعد الاختيار</p>
        
        <div class="payment-methods-grid">
          ${CONFIG.paymentMethods.map(method => `
            <label class="payment-method-card ${State.checkoutData.paymentMethod === method.id ? 'selected' : ''}" data-method="${method.id}">
              <input type="radio" name="payment_method" value="${method.id}" ${State.checkoutData.paymentMethod === method.id ? 'checked' : ''}>
              <div class="method-icon" style="background: ${method.color}20; color: ${method.color};">${method.icon}</div>
              <div class="method-info">
                <span class="method-name">${method.name}</span>
                <span class="method-desc">${method.desc}</span>
              </div>
              <div class="method-check"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></div>
            </label>
          `).join('')}
        </div>
        
        <div id="payment-instructions" class="payment-instructions" style="display: none;">
          <h4>تعليمات الدفع:</h4>
          <pre class="instructions-text"></pre>
        </div>
        
        <div class="checkout-actions">
          <button type="button" class="btn btn-secondary btn-full" onclick="UI.prevCheckoutStep()">العودة</button>
          <button type="button" class="btn btn-primary btn-full" onclick="UI.validateAndNextStep(2)">التالي</button>
        </div>
      </div>
    `;
  },

  renderStepProofUpload() {
    const method = CONFIG.paymentMethods.find(m => m.id === State.checkoutData.paymentMethod);
    const instructions = method ? method.instructions : '';
    
    return `
      <div class="checkout-step">
        <h3>رفع إثبات الدفع</h3>
        <p class="step-hint">أرسل لقطة شاشة أو صورة الإيصال لتأكيد الدفع</p>
        
        ${method ? `
          <div class="payment-instructions">
            <h4>تعليمات ${method.name}:</h4>
            <pre class="instructions-text">${instructions}</pre>
          </div>
        ` : ''}
        
        <div class="form-group">
          <label class="form-label">صورة إثبات التحويل <span class="required">*</span></label>
          <div class="file-upload-area" id="file-upload-area">
            <input type="file" id="proof_image" name="proof_image" accept="image/*" capture="environment" style="display: none;">
            <div class="upload-placeholder">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>اضغط أو اسحب الصورة هنا</span>
              <small>JPG, PNG, WebP - حد أقصى 5 ميجابايت</small>
            </div>
            <div class="upload-preview" style="display: none;"></div>
          </div>
          <div class="form-error"></div>
        </div>
        
        <div class="checkout-actions">
          <button type="button" class="btn btn-secondary btn-full" onclick="UI.prevCheckoutStep()">العودة</button>
          <button type="button" class="btn btn-primary btn-full" onclick="UI.validateAndNextStep(3)">التالي</button>
        </div>
      </div>
    `;
  },

  renderStepConfirmation() {
    const { customerInfo, paymentMethod } = State.checkoutData;
    const method = CONFIG.paymentMethods.find(m => m.id === paymentMethod);
    const total = State.getCartTotal();
    
    return `
      <div class="checkout-step">
        <h3>تأكيد الطلب</h3>
        <p class="step-hint">راجع بياناتك ثم أكد الطلب</p>
        
        <div class="confirmation-summary">
          <div class="confirm-section">
            <h4>المنتجات</h4>
            ${State.cart.map(item => `
              <div class="confirm-item">
                <span>${CONFIG.games[item.game].icon} ${item.title} × ${item.quantity}</span>
                <span>${formatCurrency(item.price * item.quantity)}</span>
              </div>
            `).join('')}
          </div>
          
          <div class="confirm-section">
            <h4>بيانات العميل</h4>
            <div class="confirm-row"><span>الاسم:</span><span>${customerInfo.name || '-'}</span></div>
            <div class="confirm-row"><span>الهاتف:</span><span>${customerInfo.phone || '-'}</span></div>
            <div class="confirm-row"><span>اللعبة:</span><span>${CONFIG.games[customerInfo.game]?.name || '-'}</span></div>
            <div class="confirm-row"><span>المعرف:</span><span>${customerInfo.gameId || '-'}</span></div>
          </div>
          
          <div class="confirm-section">
            <h4>طريقة الدفع</h4>
            <div class="confirm-row"><span>${method?.icon || ''} ${method?.name || 'غير محدد'}</span></div>
          </div>
          
          <div class="confirm-total">
            <span>الإجمالي</span>
            <span>${formatCurrency(total)}</span>
          </div>
        </div>
        
        <div class="form-check" style="margin: var(--space-lg) 0;">
          <input type="checkbox" id="confirm_terms" class="form-check-input" required>
          <span class="form-check-mark"></span>
          <label class="form-check-label" for="confirm_terms">أوافق على <a href="#" class="text-accent">شروط الخدمة</a> وأقر بصحة البيانات المدخلة</label>
        </div>
        
        <div class="checkout-actions">
          <button type="button" class="btn btn-secondary btn-full" onclick="UI.prevCheckoutStep()">العودة للتعديل</button>
          <button type="button" class="btn btn-success btn-full" onclick="State.submitOrder()">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            تأكيد الطلب والدفع
          </button>
        </div>
      </div>
    `;
  },

  bindCheckoutEvents(step) {
    // Form validation on blur
    $$('#checkout-form .form-input, #checkout-form .form-select, #checkout-form .form-textarea').forEach(input => {
      input.addEventListener('blur', () => this.validateField(input));
      input.addEventListener('input', () => {
        if (input.classList.contains('error')) this.validateField(input);
      });
    });
    
    // Customer info auto-save
    if (step === 1) {
      $$('#customer_name, #customer_phone, #customer_email, #customer_game, #customer_game_id, #customer_notes').forEach(input => {
        input.addEventListener('input', () => {
          State.setCustomerInfo({ [input.name]: input.value });
          if (input.id === 'customer_game') {
            // Update game ID field label
            const game = CONFIG.games[input.value];
            const label = document.querySelector('label[for="customer_game_id"]');
            if (label && game) label.textContent = `${game.idField} *`;
          }
        });
      });
    }
    
    // Payment method selection
    if (step === 2) {
      $$('.payment-method-card').forEach(card => {
        card.addEventListener('click', () => {
          const methodId = card.dataset.method;
          State.setPaymentMethod(methodId);
          $$('.payment-method-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          card.querySelector('input').checked = true;
          
          // Show instructions
          const method = CONFIG.paymentMethods.find(m => m.id === methodId);
          const instEl = $('#payment-instructions');
          const textEl = instEl?.querySelector('.instructions-text');
          if (instEl && textEl && method) {
            textEl.textContent = method.instructions;
            instEl.style.display = 'block';
          }
        });
      });
    }
    
    // File upload
    if (step === 3) {
      const uploadArea = $('#file-upload-area');
      const fileInput = $('#proof_image');
      const preview = uploadArea?.querySelector('.upload-preview');
      
      if (uploadArea && fileInput) {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(event => {
          uploadArea.addEventListener(event, e => { e.preventDefault(); e.stopPropagation(); });
        });
        
        ['dragenter', 'dragover'].forEach(event => {
          uploadArea.addEventListener(event, () => uploadArea.classList.add('drag-over'));
        });
        
        ['dragleave', 'drop'].forEach(event => {
          uploadArea.addEventListener(event, () => uploadArea.classList.remove('drag-over'));
        });
        
        uploadArea.addEventListener('drop', (e) => {
          const file = e.dataTransfer.files[0];
          if (file && file.type.startsWith('image/')) {
            this.handleProofFile(file);
          }
        });
        
        uploadArea.addEventListener('click', () => fileInput.click());
        
        fileInput.addEventListener('change', (e) => {
          if (e.target.files[0]) this.handleProofFile(e.target.files[0]);
        });
      }
    }
    
    // Confirmation checkbox
    if (step === 4) {
      const checkbox = $('#confirm_terms');
      const submitBtn = $('#checkout-form .btn-success');
      if (checkbox && submitBtn) {
        checkbox.addEventListener('change', () => {
          submitBtn.disabled = !checkbox.checked;
        });
        submitBtn.disabled = !checkbox.checked;
      }
    }
  },

  handleProofFile(file) {
    if (file.size > 5 * 1024 * 1024) {
      this.showToast('حجم الملف كبير جداً (الحد الأقصى 5 ميجابايت)', 'error');
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.showToast('يجب أن يكون الملف صورة', 'error');
      return;
    }
    
    State.setProofImage(file);
    
    const uploadArea = $('#file-upload-area');
    const preview = uploadArea?.querySelector('.upload-preview');
    const placeholder = uploadArea?.querySelector('.upload-placeholder');
    
    if (preview && placeholder) {
      placeholder.style.display = 'none';
      preview.style.display = 'block';
      preview.innerHTML = `
        <img src="${URL.createObjectURL(file)}" alt="إثبات الدفع" style="max-width: 100%; border-radius: var(--radius-md);">
        <div class="preview-info">
          <span>${file.name}</span>
          <span>(${formatNumber(file.size / 1024)} KB)</span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="UI.removeProofFile()">إزالة</button>
      `;
    }
  },

  removeProofFile() {
    State.setProofImage(null);
    const uploadArea = $('#file-upload-area');
    const preview = uploadArea?.querySelector('.upload-preview');
    const placeholder = uploadArea?.querySelector('.upload-placeholder');
    const fileInput = $('#proof_image');
    
    if (preview) preview.style.display = 'none';
    if (placeholder) placeholder.style.display = 'flex';
    if (fileInput) fileInput.value = '';
  },

  validateAndNextStep(currentStep) {
    const form = $('#checkout-form');
    if (!form) return;
    
    let valid = true;
    
    if (currentStep === 1) {
      $$('#customer_name, #customer_phone, #customer_game, #customer_game_id').forEach(input => {
        if (!this.validateField(input)) valid = false;
      });
    } else if (currentStep === 2) {
      if (!State.checkoutData.paymentMethod) {
        this.showToast('اختر طريقة دفع', 'error');
        valid = false;
      }
    } else if (currentStep === 3) {
      if (!State.checkoutData.proofImage) {
        this.showToast('يرجى رفع إثبات الدفع', 'error');
        valid = false;
      }
    }
    
    if (valid && currentStep < 4) {
      State.nextCheckoutStep();
    } else if (valid && currentStep === 4) {
      State.submitOrder();
    }
  },

  validateField(input) {
    const errorEl = input.parentNode.querySelector('.form-error');
    let isValid = true;
    let message = '';
    
    if (input.required && !input.value.trim()) {
      isValid = false;
      message = 'هذا الحقل مطلوب';
    } else if (input.type === 'email' && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
      isValid = false;
      message = 'بريد إلكتروني غير صحيح';
    } else if (input.type === 'tel' && input.value && !/^01[0-25]\d{8}$/.test(input.value)) {
      isValid = false;
      message = 'رقم هاتف مصري غير صحيح (مثال: 01012345678)';
    } else if (input.pattern && input.value && !new RegExp(input.pattern).test(input.value)) {
      isValid = false;
      message = 'تنسيق غير صحيح';
    }
    
    input.classList.toggle('error', !isValid);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.toggle('visible', !isValid);
    }
    
    return isValid;
  },

  showOrderSuccess(orderId, orderNumber) {
    this.showToast(`تم إنشاء طلبك بنجاح! رقم الطلب: ${orderNumber}`, 'success');
    // Could open a success modal with order details
  },

  // Navigation
  setupNavigation() {
    const menuBtn = $('#mobile-menu-btn');
    const nav = $('#nav-menu');
    if (menuBtn && nav) {
      menuBtn.addEventListener('click', () => {
        nav.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', nav.classList.contains('open'));
      });
    }
    
    $$('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        nav?.classList.remove('open');
        menuBtn?.setAttribute('aria-expanded', 'false');
      });
    });
    
    const header = $('.header');
    if (header) {
      window.addEventListener('scroll', throttle(() => {
        header.classList.toggle('scrolled', window.scrollY > 50);
      }, 100));
    }
    
    $$('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (targetId === '#') return;
        const target = $(targetId);
        if (target) {
          e.preventDefault();
          const headerHeight = header?.offsetHeight || 72;
          const targetPos = target.getBoundingClientRect().top + window.scrollY - headerHeight;
          window.scrollTo({ top: targetPos, behavior: 'smooth' });
        }
      });
    });
  },

  setupTabs() {
    $$('.tab-btn[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.tab-btn[data-tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        State.renderVideos(btn.dataset.tab);
      });
    });
    
    $$('.category-btn[data-category]').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.category-btn[data-category]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        State.renderProducts(btn.dataset.category);
      });
    });
  },

  setupForms() {
    // Order form (legacy)
    const orderForm = $('#order-form');
    if (orderForm) {
      orderForm.addEventListener('submit', this.handleOrderSubmit.bind(this));
    }
    
    // Contact form
    const contactForm = $('#contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', this.handleContactSubmit.bind(this));
    }
    
    // Admin login
    const adminLoginForm = $('#admin-login-form');
    if (adminLoginForm) {
      adminLoginForm.addEventListener('submit', this.handleAdminLogin.bind(this));
    }
    
    // Admin content forms
    $$('.admin-content-form').forEach(form => {
      form.addEventListener('submit', this.handleAdminContentSave.bind(this));
    });
    
    // Auth forms
    this.setupAuthForms();
  },

  setupAuthForms() {
    // Auth tab switching
    $$('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchAuthTab(tab.dataset.tab));
    });
    
    // Auth switch buttons
    $$('.auth-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchAuthTab(btn.dataset.tab));
    });
    
    // Password toggles
    $$('.password-toggle').forEach(toggle => {
      toggle.addEventListener('click', () => this.togglePasswordVisibility(toggle));
    });
    
    // Password strength meter
    $$('#register_password, #new_password').forEach(input => {
      input.addEventListener('input', () => this.updatePasswordStrength(input));
    });
    
    // Login form
    const loginForm = $('#login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', this.handleLogin.bind(this));
    }
    
    // Register form
    const registerForm = $('#register-form');
    if (registerForm) {
      registerForm.addEventListener('submit', this.handleRegister.bind(this));
    }
    
    // Forgot password
    const forgotLink = $('#forgot-password-link');
    if (forgotLink) {
      forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        UI.openModal('forgot-password-modal');
        UI.closeModal('login-modal');
      });
    }
    
    const forgotForm = $('#forgot-password-form');
    if (forgotForm) {
      forgotForm.addEventListener('submit', this.handleForgotPassword.bind(this));
    }
    
    // Profile forms
    const profileForm = $('#profile-form');
    if (profileForm) {
      profileForm.addEventListener('submit', this.handleProfileUpdate.bind(this));
    }
    
    const changePasswordForm = $('#change-password-form');
    if (changePasswordForm) {
      changePasswordForm.addEventListener('submit', this.handleChangePassword.bind(this));
    }
    
    // Logout button
    const logoutBtn = $('#logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => State.customerLogout());
    }
    
    // User menu dropdown
    const userMenuBtn = $('#user-menu-btn');
    const userDropdown = $('#user-dropdown');
    if (userMenuBtn && userDropdown) {
      userMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const expanded = userMenuBtn.getAttribute('aria-expanded') === 'true';
        userMenuBtn.setAttribute('aria-expanded', !expanded);
        userDropdown.classList.toggle('active');
      });
      
      document.addEventListener('click', (e) => {
        if (!userDropdown.contains(e.target) && !userMenuBtn.contains(e.target)) {
          userDropdown.classList.remove('active');
          userMenuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
    
    // User dashboard tabs
    $$('.tab-btn[data-order-tab]').forEach(btn => {
      btn.addEventListener('click', () => this.switchOrderTab(btn.dataset.orderTab));
    });
    
    // Profile tabs
    const addGameIdBtn = $('#add-game-id-btn');
    if (addGameIdBtn) {
      addGameIdBtn.addEventListener('click', () => this.addSavedGameId());
    }
    
    // Delete account
    const deleteAccountBtn = $('#delete-account-btn');
    if (deleteAccountBtn) {
      deleteAccountBtn.addEventListener('click', () => {
        if (confirm('هل أنت متأكد من حذف حسابك نهائياً؟ لا يمكن التراجع عن هذا الإجراء.')) {
          State.deleteCustomerAccount();
        }
      });
    }
    
    // User menu navigation
    $('#my-orders-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      UI.showUserSection('orders');
      UI.closeAllModals();
    });
    
    $('#my-profile-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      UI.showUserSection('profile');
      UI.closeAllModals();
    });
    
    $('#my-settings-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      UI.showUserSection('settings');
      UI.closeAllModals();
    });
  },

  switchAuthTab(tab) {
    $$('.auth-tab').forEach(t => t.classList.remove('active'));
    $$('.auth-form').forEach(f => f.classList.remove('active'));
    
    $(`.auth-tab[data-tab="${tab}"]`)?.classList.add('active');
    $(`.auth-form[data-tab="${tab}"]`)?.classList.add('active');
  },

  togglePasswordVisibility(toggle) {
    const wrapper = toggle.closest('.password-input-wrapper');
    const input = wrapper?.querySelector('.form-input');
    if (!input) return;
    
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    toggle.classList.toggle('active', isPassword);
  },

  updatePasswordStrength(input) {
    const password = input.value;
    const strengthBar = input.id === 'register_password' 
      ? $('#password-strength .strength-fill')
      : $('#profile-password-strength .strength-fill');
    const strengthText = input.id === 'register_password'
      ? $('#password-strength .strength-text')
      : $('#profile-password-strength .strength-text');
    
    if (!strengthBar || !strengthText) return;
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    const levels = ['weak', 'fair', 'good', 'strong', 'strong'];
    const texts = ['ضعيفة', 'متوسطة', 'جيدة', 'قوية', 'قوية جداً'];
    
    strengthBar.className = 'strength-fill ' + levels[strength];
    strengthText.textContent = `قوة كلمة المرور: ${texts[strength]}`;
  },

  async handleLogin(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const email = form.querySelector('[name="email"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    const remember = form.querySelector('[name="remember"]')?.checked;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الدخول...';
    
    try {
      await State.customerLogin(email, password);
      this.showToast('مرحباً بعودتك!', 'success');
      this.closeModal('login-modal');
      
      if (State.checkoutData.step > 1 && State.cart.length > 0) {
        this.openCheckoutModal();
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'تسجيل الدخول';
    }
  },

  async handleRegister(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    const data = {
      firstName: form.querySelector('[name="firstName"]').value.trim(),
      lastName: form.querySelector('[name="lastName"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim(),
      phone: form.querySelector('[name="phone"]').value.trim(),
      password: form.querySelector('[name="password"]').value,
      confirmPassword: form.querySelector('[name="confirmPassword"]').value,
      newsletter: form.querySelector('[name="newsletter"]')?.checked
    };
    
    // Validation
    let valid = true;
    $$('#register-form .form-input[required]').forEach(input => {
      if (!this.validateField(input)) valid = false;
    });
    
    if (data.password !== data.confirmPassword) {
      this.showToast('كلمات المرور غير متطابقة', 'error');
      valid = false;
    }
    
    if (data.password.length < 8) {
      this.showToast('كلمة المرور يجب أن تكون 8 أحرف على الأقل', 'error');
      valid = false;
    }
    
    if (!valid) return;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري إنشاء الحساب...';
    
    try {
      await State.customerRegister(data);
      this.showToast('تم إنشاء حسابك بنجاح! مرحباً بك في Winter Gaming', 'success');
      this.closeModal('login-modal');
      
      if (State.checkoutData.step > 1 && State.cart.length > 0) {
        this.openCheckoutModal();
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'إنشاء الحساب';
    }
  },

  async handleForgotPassword(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const email = form.querySelector('[name="email"]').value.trim();
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الإرسال...';
    
    try {
      await State.customerForgotPassword(email);
      this.closeModal('forgot-password-modal');
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'إرسال رابط الاستعادة';
    }
  },

  async handleProfileUpdate(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    const data = {
      firstName: form.querySelector('[name="firstName"]').value.trim(),
      lastName: form.querySelector('[name="lastName"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim(),
      phone: form.querySelector('[name="phone"]').value.trim()
    };
    
    let valid = true;
    $$('#profile-form .form-input[required]').forEach(input => {
      if (!this.validateField(input)) valid = false;
    });
    
    if (!valid) return;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الحفظ...';
    
    try {
      const success = State.updateCustomerProfile(data);
      if (success) {
        this.showToast('تم تحديث البيانات بنجاح', 'success');
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'حفظ التغييرات';
    }
  },

  async handleChangePassword(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    const currentPassword = form.querySelector('[name="currentPassword"]').value;
    const newPassword = form.querySelector('[name="newPassword"]').value;
    const confirmPassword = form.querySelector('[name="confirmNewPassword"]').value;
    
    if (newPassword !== confirmPassword) {
      this.showToast('كلمات المرور غير متطابقة', 'error');
      return;
    }
    
    if (newPassword.length < 8) {
      this.showToast('كلمة المرور يجب أن تكون 8 أحرف على الأقل', 'error');
      return;
    }
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري التغيير...';
    
    try {
      State.changeCustomerPassword(currentPassword, newPassword);
      this.showToast('تم تغيير كلمة المرور بنجاح', 'success');
      form.reset();
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'تغيير كلمة المرور';
    }
  },

  addSavedGameId() {
    const gameSelect = $('#game-id-game');
    const gameIdInput = $('#game-id-value');
    
    if (!gameSelect || !gameIdInput) return;
    
    const gameKey = gameSelect.value;
    const gameId = gameIdInput.value.trim();
    
    if (!gameKey || !gameId) {
      this.showToast('اختر اللعبة وأدخل المعرف', 'error');
      return;
    }
    
    State.saveGameId(gameKey, gameId);
    this.showToast('تم حفظ المعرف بنجاح', 'success');
    this.renderSavedGameIds();
    gameIdInput.value = '';
  },

  renderSavedGameIds() {
    const container = $('#saved-game-ids');
    if (!container) return;
    
    const savedIds = State.savedGameIds || {};
    const hasIds = Object.keys(savedIds).length > 0;
    
    if (!hasIds) {
      container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: var(--space-lg);">لا توجد معرفات محفوظة</p>';
      return;
    }
    
    container.innerHTML = Object.entries(savedIds).map(([gameKey, gameId]) => {
      const game = CONFIG.games[gameKey];
      return `
        <div class="game-id-item">
          <select class="form-select" disabled>
            <option value="${gameKey}" selected>${game?.icon} ${game?.name}</option>
          </select>
          <input type="text" class="form-input" value="${gameId}" readonly>
          <button type="button" class="btn btn-icon" onclick="State.removeGameId('${gameKey}'); UI.renderSavedGameIds();" aria-label="حذف">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
    }).join('');
  },

  updateAuthUI() {
    const isLoggedIn = State.isCustomerLoggedIn();
    const customer = State.customer;
    
    // Toggle auth buttons / user menu
    $('#auth-buttons')?.style.setProperty('display', isLoggedIn ? 'none' : 'flex');
    $('#user-menu')?.style.setProperty('display', isLoggedIn ? 'block' : 'none');
    
    if (isLoggedIn && customer) {
      const initial = customer.firstName?.charAt(0) || customer.email?.charAt(0) || 'م';
      $$('#user-avatar, #user-avatar-lg').forEach(el => el.textContent = initial.toUpperCase());
      $$('#user-name, #user-name-lg').forEach(el => el.textContent = `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || customer.email);
      $('#user-email-lg')?.textContent = customer.email;
    }
    
    // Show/hide admin link
    const isAdmin = State.isAdminLoggedIn();
    $('#admin-link')?.style.setProperty('display', isAdmin ? 'inline-flex' : 'none');
    
    // Update user sections visibility
    this.updateUserSectionsVisibility();
  },

  updateUserSectionsVisibility() {
    const isLoggedIn = State.isCustomerLoggedIn();
    const sections = ['orders', 'profile', 'settings'];
    
    sections.forEach(section => {
      const el = $(`#${section}`);
      if (el) {
        el.style.display = isLoggedIn ? 'block' : 'none';
      }
    });
    
    // Show login prompt if not logged in and trying to access user section
    if (!isLoggedIn) {
      const hash = window.location.hash.slice(1);
      if (sections.includes(hash)) {
        this.showToast('يرجى تسجيل الدخول للوصول لهذه الصفحة', 'info');
        this.openModal('login-modal');
        window.location.hash = '';
      }
    }
  },

  showUserSection(section) {
    if (!State.isCustomerLoggedIn()) {
      this.showToast('يرجى تسجيل الدخول أولاً', 'info');
      this.openModal('login-modal');
      return;
    }
    
    // Hide all user sections
    ['orders', 'profile', 'settings'].forEach(s => {
      const el = $(`#${s}`);
      if (el) el.style.display = 'none';
    });
    
    // Show selected section
    const targetEl = $(`#${section}`);
    if (targetEl) {
      targetEl.style.display = 'block';
      targetEl.scrollIntoView({ behavior: 'smooth' });
      
      // Load section data
      if (section === 'orders') this.loadUserOrders();
      if (section === 'profile') this.renderSavedGameIds();
      if (section === 'settings') this.loadSettings();
    }
  },

  loadUserOrders() {
    const tbody = $('#user-orders-body');
    const emptyEl = $('#empty-orders');
    if (!tbody) return;
    
    const orders = State.getUserOrders();
    
    if (!orders || orders.length === 0) {
      tbody.innerHTML = '';
      emptyEl?.classList.add('active');
      return;
    }
    
    emptyEl?.classList.remove('active');
    
    tbody.innerHTML = orders.map(order => {
      const status = CONFIG.orderStatuses[order.status] || { label: order.status, color: '#666', icon: '❓' };
      return `
        <tr>
          <td>${order.orderNumber || order.orderId}</td>
          <td>${order.items.map(i => `${CONFIG.games[i.game]?.icon} ${i.title} × ${i.quantity}`).join(', ')}</td>
          <td>${formatCurrency(order.total)}</td>
          <td><span class="status" style="background: ${status.color}20; color: ${status.color};">${status.icon} ${status.label}</span></td>
          <td>${this.getPaymentName(order.paymentMethod)}</td>
          <td>${this.formatDate(order.createdAt)}</td>
          <td>
            <button class="btn btn-ghost btn-sm" onclick="UI.viewOrderDetail('${order.orderId}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  },

  switchOrderTab(tab) {
    $$('.tab-btn[data-order-tab]').forEach(b => b.classList.remove('active'));
    $(`.tab-btn[data-order-tab="${tab}"]`)?.classList.add('active');
    
    // Filter orders by status
    this.loadUserOrders(); // In production, filter by tab
  },

  viewOrderDetail(orderId) {
    const order = State.getOrderById(orderId);
    if (!order) return;
    
    const content = $('#user-order-detail-content');
    if (!content) return;
    
    const status = CONFIG.orderStatuses[order.status] || { label: order.status, color: '#666', icon: '❓' };
    
    content.innerHTML = `
      <div class="order-detail">
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-label">رقم الطلب</span><span class="detail-value">${order.orderNumber || order.orderId}</span></div>
          <div class="detail-item"><span class="detail-label">الحالة</span><span class="detail-value"><span class="status" style="background: ${status.color}20; color: ${status.color};">${status.icon} ${status.label}</span></span></div>
          <div class="detail-item"><span class="detail-label">التاريخ</span><span class="detail-value">${this.formatDate(order.createdAt)}</span></div>
          <div class="detail-item"><span class="detail-label">المجموع</span><span class="detail-value">${formatCurrency(order.total)}</span></div>
          <div class="detail-item"><span class="detail-label">طريقة الدفع</span><span class="detail-value">${this.getPaymentName(order.paymentMethod)}</span></div>
        </div>
        <div style="margin-top: var(--space-lg);">
          <h4 style="margin-bottom: var(--space-md);">المنتجات</h4>
          ${order.items.map(item => `
            <div class="order-detail-item" style="display: flex; justify-content: space-between; padding: var(--space-sm); background: var(--bg-tertiary); border-radius: var(--radius-sm); margin-bottom: var(--space-xs);">
              <span>${CONFIG.games[item.game]?.icon} ${item.title} (${item.denom}) × ${item.quantity}</span>
              <span>${formatCurrency(item.price * item.quantity)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    
    UI.openModal('user-order-detail-modal');
  },

  loadSettings() {
    // Notification settings
    const notifContainer = $('#notification-settings');
    if (notifContainer) {
      const prefs = State.customer?.preferences || {};
      notifContainer.innerHTML = `
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">إشعارات الطلبات</span>
            <span class="setting-desc">تحديثات حالة طلباتك</span>
          </div>
          <div class="setting-toggle ${prefs.notifications ? 'active' : ''}" data-pref="notifications"></div>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">العروض والخصومات</span>
            <span class="setting-desc">أحدث العروض الترويجية</span>
          </div>
          <div class="setting-toggle ${prefs.promotions ? 'active' : ''}" data-pref="promotions"></div>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">النشرة البريدية</span>
            <span class="setting-desc">أخبار ونصائح الألعاب</span>
          </div>
          <div class="setting-toggle ${prefs.newsletter ? 'active' : ''}" data-pref="newsletter"></div>
        </div>
      `;
      
      $$('.setting-toggle', notifContainer).forEach(toggle => {
        toggle.addEventListener('click', () => {
          const pref = toggle.dataset.pref;
          toggle.classList.toggle('active');
          State.updateCustomerProfile({ preferences: { ...State.customer.preferences, [pref]: toggle.classList.contains('active') } });
        });
      });
    }
    
    // Privacy settings
    const privacyContainer = $('#privacy-settings');
    if (privacyContainer) {
      privacyContainer.innerHTML = `
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">إظهار ملفي الشخصي</span>
            <span class="setting-desc">السماح للآخرين برؤية ملفي</span>
          </div>
          <div class="setting-toggle active" data-pref="publicProfile"></div>
        </div>
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">مشاركة بيانات الاستخدام</span>
            <span class="setting-desc">مساعدتنا في تحسين الخدمة</span>
          </div>
          <div class="setting-toggle" data-pref="analytics"></div>
        </div>
      `;
    }
  },

  getPaymentName(payment) {
    const method = CONFIG.paymentMethods.find(m => m.id === payment);
    return method ? `${method.icon} ${method.name}` : payment;
  }
};

  async handleOrderSubmit(e) {
    e.preventDefault();
    // Legacy order form - redirect to checkout
    State.startCheckout();
    UI.closeModal('order-modal');
  },

  async handleContactSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    const formData = {
      name: form.querySelector('[name="name"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim(),
      subject: form.querySelector('[name="subject"]').value.trim(),
      message: form.querySelector('[name="message"]').value.trim()
    };
    
    let valid = true;
    $$('#contact-form .form-input[required], #contact-form .form-textarea[required]').forEach(input => {
      if (!this.validateField(input)) valid = false;
    });
    if (!valid) return;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الإرسال...';
    
    try {
      const res = await fetch(`${CONFIG.apiBase}/submit-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        this.showToast('تم إرسال رسالتك! سنرد عليك خلال 24 ساعة.', 'success');
        form.reset();
      } else {
        throw new Error(data.message || 'فشل في الإرسال');
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'إرسال الرسالة';
    }
  },

  async handleAdminLogin(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const email = form.querySelector('[name="email"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الدخول...';
    
    try {
      const success = await State.login(email, password);
      if (success) {
        this.showToast('مرحباً بك في لوحة التحكم', 'success');
        setTimeout(() => window.location.href = '/admin.html', 1000);
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'دخول';
    }
  },

  async handleAdminContentSave(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const type = form.dataset.contentType;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الحفظ...';
    
    try {
      const formData = new FormData(form);
      const data = { type, content: {} };
      for (const [key, value] of formData.entries()) {
        data.content[key] = value;
      }
      
      const res = await fetch(`${CONFIG.apiBase}/save-content`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${State.token}`
        },
        body: JSON.stringify(data)
      });
      const result = await res.json();
      if (result.success) {
        this.showToast('تم الحفظ بنجاح', 'success');
        await State.loadContent();
      } else {
        throw new Error(result.message || 'فشل في الحفظ');
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'حفظ التغييرات';
    }
  },

  setupScrollEffects() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    
    $$('.reveal').forEach(el => observer.observe(el));
    
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    
    $$('.stat-value[data-count]').forEach(el => counterObserver.observe(el));
  },

  animateCounter(element) {
    const target = parseFloat(element.dataset.count);
    const isDecimal = target % 1 !== 0;
    const duration = 2000;
    const start = performance.now();
    
    const animate = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;
      element.textContent = isDecimal ? current.toFixed(1) : formatNumber(Math.floor(current));
      if (progress < 1) requestAnimationFrame(animate);
      else element.textContent = isDecimal ? target.toFixed(1) : formatNumber(target);
    };
    requestAnimationFrame(animate);
  },

  // Toast Notifications
  showToast(message, type = 'info', duration = 5000) {
    const container = this.getOrCreateToastContainer();
    const icons = {
      success: '<path d="M20 6L9 17l-5-5"/>',
      error: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
      warning: '<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
    };
    
    const toast = createElement(`
      <div class="toast toast-${type}" role="alert">
        <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${icons[type] || icons.info}</svg>
        <span class="toast-message">${this.escapeHtml(message)}</span>
        <button class="toast-close" aria-label="إغلاق"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
    `);
    
    toast.querySelector('.toast-close').addEventListener('click', () => this.removeToast(toast));
    container.appendChild(toast);
    
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => this.removeToast(toast), duration);
  },

  getOrCreateToastContainer() {
    let container = $('#toast-container');
    if (!container) {
      container = createElement('<div id="toast-container" class="toast-container"></div>');
      document.body.appendChild(container);
    }
    return container;
  },

  removeToast(toast) {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  },

  // Loading Overlay
  createLoadingOverlay() {
    this.loadingOverlay = createElement(`
      <div class="loading-overlay" style="display: none;">
        <div class="loading-content">
          <div class="spinner spinner-lg"></div>
          <p class="loading-text">جاري التحميل...</p>
        </div>
      </div>
    `);
    document.body.appendChild(this.loadingOverlay);
  },

  showLoading(text = 'جاري التحميل...') {
    if (this.loadingOverlay) {
      this.loadingOverlay.querySelector('.loading-text').textContent = text;
      this.loadingOverlay.style.display = 'flex';
    }
  },

  hideLoading() {
    if (this.loadingOverlay) {
      this.loadingOverlay.style.display = 'none';
    }
  },

  // Restore checkout if user refreshed mid-process
  restoreCheckoutIfNeeded() {
    if (State.checkoutData.step > 1 && State.cart.length > 0) {
      // Checkout was in progress, user can continue
      console.log('Checkout in progress at step', State.checkoutData.step);
    }
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

// ========================================
// Admin Panel Module - Enhanced
// ========================================

const Admin = {
  currentSection: 'dashboard',
  editingId: null,
  editingType: null,

  init() {
    this.checkAuth();
    this.setupSidebar();
    this.setupSections();
    this.loadDashboardStats();
    this.setupModals();
  },

  checkAuth() {
    if (!State.token || !State.user) {
      window.location.href = '/admin.html?login=1';
      return;
    }
    $('#admin-user-name')?.textContent = State.user.name || State.user.email;
    $('#admin-user-role')?.textContent = State.user.role || 'مدير';
  },

  setupSidebar() {
    $$('.admin-nav-link[data-section]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchSection(link.dataset.section);
      });
    });
    
    const toggleBtn = $('#admin-sidebar-toggle');
    const sidebar = $('.admin-sidebar');
    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    }
    
    $$('.admin-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 1024) sidebar?.classList.remove('open');
      });
    });
    
    $('#admin-logout')?.addEventListener('click', () => State.logout());
  },

  setupSections() {
    $$('.admin-section').forEach(section => {
      section.style.display = section.id === 'admin-dashboard' ? 'block' : 'none';
    });
  },

  switchSection(sectionName) {
    this.currentSection = sectionName;
    $$('.admin-nav-link').forEach(l => l.classList.toggle('active', l.dataset.section === sectionName));
    $$('.admin-section').forEach(s => s.style.display = s.id === `admin-${sectionName}` ? 'block' : 'none');
    
    switch (sectionName) {
      case 'videos': this.loadVideosTable(); break;
      case 'products': this.loadProductsTable(); break;
      case 'orders': this.loadOrdersTable(); break;
      case 'donations': this.loadDonationsTable(); break;
      case 'settings': this.loadSettingsForm(); break;
    }
  },

  setupModals() {
    // Content modal
    const contentModal = $('#content-modal');
    if (contentModal) {
      contentModal.addEventListener('click', (e) => {
        if (e.target === contentModal) UI.closeModal('content-modal');
      });
    }
    
    // Order detail modal
    const orderModal = $('#order-detail-modal');
    if (orderModal) {
      orderModal.addEventListener('click', (e) => {
        if (e.target === orderModal) UI.closeModal('order-detail-modal');
      });
    }
  },

  async loadDashboardStats() {
    try {
      const res = await fetch(`${CONFIG.apiBase}/admin-stats`, {
        headers: { 'Authorization': `Bearer ${State.token}` }
      });
      const data = await res.json();
      if (data.success) {
        this.updateStatCards(data.stats);
      }
    } catch (e) {
      this.updateStatCards({
        totalVideos: State.content.videos.length,
        totalProducts: State.content.products.length,
        pendingOrders: State.content.products.length, // placeholder
        totalRevenue: 45230
      });
    }
  },

  updateStatCards(stats) {
    const cards = {
      'stat-videos': stats.totalVideos,
      'stat-products': stats.totalProducts,
      'stat-orders': stats.pendingOrders,
      'stat-revenue': formatCurrency(stats.totalRevenue)
    };
    Object.entries(cards).forEach(([id, value]) => {
      const el = $(`#${id}`);
      if (el) el.textContent = value;
    });
  },

  // Videos Table
  async loadVideosTable() {
    const tbody = $('#videos-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" class="text-center"><span class="spinner"></span> جاري التحميل...</td></tr>';
    
    try {
      const res = await fetch(`${CONFIG.apiBase}/get-content`);
      const data = await res.json();
      const videos = data.videos || State.content.videos;
      tbody.innerHTML = videos.map(v => this.createVideoRow(v)).join('');
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-error">فشل في التحميل</td></tr>';
    }
  },

  createVideoRow(v) {
    const game = CONFIG.games[v.game] || { name: v.game, color: '#666' };
    return `
      <tr>
        <td>${v.id}</td>
        <td>${this.escapeHtml(v.title)}</td>
        <td><span class="badge badge-primary">${v.platform}</span></td>
        <td><span class="badge" style="background:${game.color}20;color:${game.color}">${game.name}</span></td>
        <td>${this.formatDate(v.date)}</td>
        <td>
          <div class="table-actions">
            <button class="table-action-btn" onclick="Admin.editVideo(${v.id})" title="تعديل"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="table-action-btn delete" onclick="Admin.deleteVideo(${v.id})" title="حذف"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
          </div>
        </td>
      </tr>
    `;
  },

  editVideo(id) {
    const video = State.content.videos.find(v => v.id === id);
    if (!video) return;
    this.openContentModal('video', video);
  },

  deleteVideo(id) {
    if (confirm('هل أنت متأكد من حذف هذا الفيديو؟')) {
      State.content.videos = State.content.videos.filter(v => v.id !== id);
      this.saveContent('videos');
      this.loadVideosTable();
      UI.showToast('تم حذف الفيديو', 'success');
    }
  },

  // Products Table
  async loadProductsTable() {
    const tbody = $('#products-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" class="text-center"><span class="spinner"></span> جاري التحميل...</td></tr>';
    
    const products = State.content.products;
    tbody.innerHTML = products.map(p => {
      const game = CONFIG.games[p.game];
      const discount = p.original ? Math.round((1 - p.price / p.original) * 100) : 0;
      return `
        <tr>
          <td>${p.id}</td>
          <td>${game.icon} ${game.name}</td>
          <td>${this.escapeHtml(p.title)}</td>
          <td>${p.denom}</td>
          <td>${formatCurrency(p.price)} ${discount ? `<span class="badge badge-success">-${discount}%</span>` : ''}</td>
          <td>${p.badge ? `<span class="badge badge-${p.badge}">${this.getBadgeText(p.badge)}</span>` : '-'}</td>
          <td>
            <div class="table-actions">
              <button class="table-action-btn" onclick="Admin.editProduct('${p.id}')" title="تعديل"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
              <button class="table-action-btn delete" onclick="Admin.deleteProduct('${p.id}')" title="حذف"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  editProduct(id) {
    const product = State.content.products.find(p => p.id === id);
    if (!product) return;
    this.openContentModal('product', product);
  },

  deleteProduct(id) {
    if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
      State.content.products = State.content.products.filter(p => p.id !== id);
      this.saveContent('products');
      this.loadProductsTable();
      UI.showToast('تم حذف المنتج', 'success');
    }
  },

  // Orders Table - Enhanced
  async loadOrdersTable() {
    const tbody = $('#orders-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="9" class="text-center"><span class="spinner"></span> جاري التحميل...</td></tr>';
    
    try {
      const res = await fetch(`${CONFIG.apiBase}/admin-orders`, {
        headers: { 'Authorization': `Bearer ${State.token}` }
      });
      const data = await res.json();
      if (data.success) {
        this.renderOrdersTable(data.orders);
      } else {
        throw new Error('فشل التحميل');
      }
    } catch (e) {
      this.renderOrdersTable(this.getMockOrders());
    }
  },

  getMockOrders() {
    return [
      { id: 'ORD-001', orderNumber: 'WG-123456', customer: 'أحمد محمد', phone: '01055080486', product: 'PUBG 325 UC', amount: 165, status: 'pending', payment: 'vodafone_cash', date: '2024-01-15', gameId: '123456789', proof: null },
      { id: 'ORD-002', orderNumber: 'WG-123457', customer: 'سارة علي', phone: '01198765432', product: 'Free Fire 520 Diamonds', amount: 115, status: 'completed', payment: 'instapay', date: '2024-01-15', gameId: 'sara_gamer#1234', proof: 'proof_123.jpg' },
      { id: 'ORD-003', orderNumber: 'WG-123458', customer: 'محمد حسن', phone: '01255555555', product: 'Steam $20', amount: 650, status: 'processing', payment: 'paypal', date: '2024-01-14', gameId: 'mohamed_steam', proof: 'proof_124.jpg' },
      { id: 'ORD-004', orderNumber: 'WG-123459', customer: 'فاطمة أحمد', phone: '01099999999', product: 'Roblox 800 Robux', amount: 85, status: 'completed', payment: 'fawry', date: '2024-01-14', gameId: 'fatima_roblox', proof: 'proof_125.jpg' },
      { id: 'ORD-005', orderNumber: 'WG-123460', customer: 'عمر خالد', phone: '01144444444', product: 'PSN $50', amount: 1550, status: 'pending', payment: 'card', date: '2024-01-13', gameId: 'omar_psn', proof: 'proof_126.jpg' }
    ];
  },

  renderOrdersTable(orders) {
    const tbody = $('#orders-table-body');
    tbody.innerHTML = orders.map(o => `
      <tr>
        <td>${o.orderNumber || o.id}</td>
        <td>${this.escapeHtml(o.customer)}</td>
        <td>${this.escapeHtml(o.phone)}</td>
        <td>${this.escapeHtml(o.product)}</td>
        <td>${formatCurrency(o.amount)}</td>
        <td><span class="status status-${o.status}">${CONFIG.orderStatuses[o.status]?.label || o.status}</span></td>
        <td>${this.getPaymentName(o.payment)}</td>
        <td>${this.formatDate(o.date)}</td>
        <td>
          <div class="table-actions">
            <button class="table-action-btn" onclick="Admin.viewOrder('${o.id}')" title="عرض التفاصيل"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            <button class="table-action-btn" onclick="Admin.updateOrderStatusModal('${o.id}')" title="تغيير الحالة"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></button>
            ${o.proof ? `<button class="table-action-btn" onclick="Admin.viewProof('${o.proof}')" title="عرض الإثبات"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></button>` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  },

  getPaymentName(payment) {
    const method = CONFIG.paymentMethods.find(m => m.id === payment);
    return method ? `${method.icon} ${method.name}` : payment;
  },

  getStatusText(status) {
    return CONFIG.orderStatuses[status]?.label || status;
  },

  viewOrder(id) {
    const order = this.getMockOrders().find(o => o.id === id);
    if (!order) return;
    this.openOrderDetailModal(order);
  },

  openOrderDetailModal(order) {
    const modal = $('#order-detail-modal');
    if (!modal) return;
    
    modal.querySelector('.modal-title').textContent = `طلب #${order.orderNumber || order.id}`;
    modal.querySelector('.modal-body').innerHTML = `
      <div class="order-detail">
        <div class="detail-grid">
          <div class="detail-item"><span class="detail-label">رقم الطلب</span><span class="detail-value">${order.orderNumber || order.id}</span></div>
          <div class="detail-item"><span class="detail-label">الحالة</span><span class="detail-value"><span class="status status-${order.status}">${this.getStatusText(order.status)}</span></span></div>
          <div class="detail-item"><span class="detail-label">العميل</span><span class="detail-value">${this.escapeHtml(order.customer)}</span></div>
          <div class="detail-item"><span class="detail-label">الهاتف</span><span class="detail-value">${order.phone}</span></div>
          <div class="detail-item"><span class="detail-label">المنتج</span><span class="detail-value">${this.escapeHtml(order.product)}</span></div>
          <div class="detail-item"><span class="detail-label">معرف اللعبة</span><span class="detail-value">${order.gameId}</span></div>
          <div class="detail-item"><span class="detail-label">المبلغ</span><span class="detail-value">${formatCurrency(order.amount)}</span></div>
          <div class="detail-item"><span class="detail-label">طريقة الدفع</span><span class="detail-value">${this.getPaymentName(order.payment)}</span></div>
          <div class="detail-item"><span class="detail-label">التاريخ</span><span class="detail-value">${this.formatDate(order.date)}</span></div>
        </div>
        ${order.proof ? `
          <div class="proof-section">
            <h4>إثبات الدفع</h4>
            <img src="/uploads/${order.proof}" alt="إثبات الدفع" style="max-width: 100%; border-radius: var(--radius-md); cursor: pointer;" onclick="Admin.viewProof('${order.proof}')">
          </div>
        ` : ''}
      </div>
    `;
    
    UI.openModal('order-detail-modal');
  },

  updateOrderStatusModal(id) {
    const order = this.getMockOrders().find(o => o.id === id);
    if (!order) return;
    
    const modal = $('#status-update-modal');
    if (!modal) {
      this.createStatusModal();
      this.updateOrderStatusModal(id);
      return;
    }
    
    modal.dataset.orderId = id;
    modal.querySelector('.modal-title').textContent = `تحديث حالة الطلب #${order.orderNumber || order.id}`;
    modal.querySelector('.current-status').innerHTML = `الحالة الحالية: <span class="status status-${order.status}">${this.getStatusText(order.status)}</span>`;
    
    const select = modal.querySelector('[name="new_status"]');
    if (select) {
      select.innerHTML = Object.entries(CONFIG.orderStatuses).map(([key, val]) => `
        <option value="${key}" ${key === order.status ? 'selected' : ''}>${val.icon} ${val.label}</option>
      `).join('');
    }
    
    UI.openModal('status-update-modal');
  },

  createStatusModal() {
    const modalHtml = `
      <div class="modal-overlay" id="status-update-modal" role="dialog" aria-modal="true" aria-labelledby="status-modal-title">
        <div class="modal" style="max-width: 500px;">
          <header class="modal-header">
            <h3 class="modal-title" id="status-modal-title">تحديث حالة الطلب</h3>
            <button class="modal-close" aria-label="إغلاق"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </header>
          <div class="modal-body">
            <div class="current-status"></div>
            <form id="status-update-form" novalidate>
              <div class="form-group">
                <label class="form-label">الحالة الجديدة <span class="required">*</span></label>
                <select name="new_status" class="form-select" required></select>
              </div>
              <div class="form-group">
                <label class="form-label">ملاحظات (اختياري)</label>
                <textarea name="notes" class="form-textarea" rows="3" placeholder="ملاحظات للعميل..."></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="UI.closeModal('status-update-modal')">إلغاء</button>
            <button type="submit" form="status-update-form" class="btn btn-primary">تحديث الحالة</button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    const modal = $('#status-update-modal');
    modal.querySelector('.modal-close').addEventListener('click', () => UI.closeModal('status-update-modal'));
    modal.addEventListener('click', (e) => { if (e.target === modal) UI.closeModal('status-update-modal'); });
    
    modal.querySelector('#status-update-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitStatusUpdate();
    });
  },

  async submitStatusUpdate() {
    const modal = $('#status-update-modal');
    const orderId = modal.dataset.orderId;
    const form = $('#status-update-form');
    const submitBtn = form.querySelector('button[type="submit"]');
    const newStatus = form.querySelector('[name="new_status"]').value;
    const notes = form.querySelector('[name="notes"]').value;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري التحديث...';
    
    try {
      const res = await fetch(`${CONFIG.apiBase}/admin-orders`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${State.token}`
        },
        body: JSON.stringify({ orderId, status: newStatus, notes })
      });
      const data = await res.json();
      
      if (data.success) {
        UI.showToast('تم تحديث الحالة بنجاح', 'success');
        UI.closeModal('status-update-modal');
        this.loadOrdersTable();
      } else {
        throw new Error(data.message || 'فشل التحديث');
      }
    } catch (err) {
      UI.showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'تحديث الحالة';
    }
  },

  viewProof(filename) {
    // Open proof image in new tab or modal
    window.open(`/uploads/${filename}`, '_blank');
  },

  // Donations Table
  async loadDonationsTable() {
    const tbody = $('#donations-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" class="text-center"><span class="spinner"></span> جاري التحميل...</td></tr>';
    
    try {
      const res = await fetch(`${CONFIG.apiBase}/admin-donations`, {
        headers: { 'Authorization': `Bearer ${State.token}` }
      });
      const data = await res.json();
      if (data.success) {
        this.renderDonationsTable(data.donations);
      } else { throw new Error('فشل'); }
    } catch (e) {
      this.renderDonationsTable(this.getMockDonations());
    }
  },

  getMockDonations() {
    return [
      { id: 'DON-001', donor: 'أحمد محمد', email: 'ahmed@example.com', amount: 100, status: 'completed', payment: 'vodafone_cash', date: '2024-01-15', anonymous: false, message: 'استمروا في العطاء!' },
      { id: 'DON-002', donor: 'مجهول', email: '', amount: 50, status: 'completed', payment: 'paypal', date: '2024-01-15', anonymous: true, message: '' },
      { id: 'DON-003', donor: 'سارة علي', email: 'sara@example.com', amount: 25, status: 'pending', payment: 'instapay', date: '2024-01-14', anonymous: false, message: 'أحب محتواكم ❤️' },
      { id: 'DON-004', donor: 'محمد حسن', email: 'mohamed@example.com', amount: 200, status: 'completed', payment: 'card', date: '2024-01-14', anonymous: false, message: 'من أفضل المنصات في مصر' }
    ];
  },

  renderDonationsTable(donations) {
    const tbody = $('#donations-table-body');
    tbody.innerHTML = donations.map(d => `
      <tr>
        <td>${d.id}</td>
        <td>${this.escapeHtml(d.donor)} ${d.anonymous ? '<span class="badge badge-warning" style="font-size:0.6rem;margin-right:4px">مجهول</span>' : ''}</td>
        <td>${formatCurrency(d.amount)}</td>
        <td><span class="status status-${d.status}">${this.getStatusText(d.status)}</span></td>
        <td>${this.getPaymentName(d.payment)}</td>
        <td>${this.formatDate(d.date)}</td>
        <td>
          <div class="table-actions">
            <button class="table-action-btn" onclick="Admin.viewDonation('${d.id}')" title="عرض"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  // Settings
  async loadSettingsForm() {
    const form = $('#settings-form');
    if (!form) return;
    const s = State.content.settings;
    form.innerHTML = `
      <div class="form-section">
        <h4 class="form-section-title">معلومات الموقع</h4>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">اسم الموقع <span class="required">*</span></label>
            <input type="text" name="siteName" class="form-input" value="${this.escapeHtml(s.siteName)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">وصف الموقع</label>
            <input type="text" name="siteDesc" class="form-input" value="${this.escapeHtml(s.siteDesc)}">
          </div>
        </div>
      </div>
      <div class="form-section">
        <h4 class="form-section-title">روابط التواصل</h4>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">ديسكورد</label>
            <input type="url" name="discordUrl" class="form-input" value="${this.escapeHtml(s.discordUrl)}" placeholder="https://discord.gg/...">
          </div>
          <div class="form-group">
            <label class="form-label">تيك توك</label>
            <input type="url" name="tiktokUrl" class="form-input" value="${this.escapeHtml(s.tiktokUrl)}" placeholder="https://tiktok.com/@...">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">انستغرام</label>
            <input type="url" name="instagramUrl" class="form-input" value="${this.escapeHtml(s.instagramUrl)}" placeholder="https://instagram.com/...">
          </div>
          <div class="form-group">
            <label class="form-label">يوتيوب</label>
            <input type="url" name="youtubeUrl" class="form-input" value="${this.escapeHtml(s.youtubeUrl)}" placeholder="https://youtube.com/@...">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">كيك (Kick)</label>
            <input type="url" name="kickUrl" class="form-input" value="${this.escapeHtml(s.kickUrl)}" placeholder="https://kick.com/...">
          </div>
          <div class="form-group">
            <label class="form-label">قناة الواتساب</label>
            <input type="url" name="whatsappChannelUrl" class="form-input" value="${this.escapeHtml(s.whatsappChannelUrl)}" placeholder="https://whatsapp.com/channel/...">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">صفحة الدعم</label>
            <input type="url" name="donationUrl" class="form-input" value="${this.escapeHtml(s.donationUrl)}" placeholder="https://...">
          </div>
        </div>
      </div>
      <div class="form-section">
        <h4 class="form-section-title">معلومات التواصل</h4>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">الإيميل</label>
            <input type="email" name="contactEmail" class="form-input" value="${this.escapeHtml(s.contactEmail)}">
          </div>
          <div class="form-group">
            <label class="form-label">الهاتف</label>
            <input type="tel" name="phone" class="form-input" value="${this.escapeHtml(s.phone)}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">العنوان</label>
          <input type="text" name="address" class="form-input" value="${this.escapeHtml(s.address)}">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">رقم فودافون كاش</label>
            <input type="tel" name="vodafoneNumber" class="form-input" value="${this.escapeHtml(s.vodafoneNumber)}" placeholder="01055080486">
          </div>
          <div class="form-group">
            <label class="form-label">كود فوري</label>
            <input type="text" name="fawryCode" class="form-input" value="${this.escapeHtml(s.fawryCode)}" placeholder="12345">
          </div>
        </div>
      </div>
    `;
  },

  // Content Modal
  openContentModal(type, data = {}) {
    const modal = $('#content-modal');
    if (!modal) return;

    const title = data.id ? `تعديل ${type === 'video' ? 'فيديو' : 'منتج'}` : `إضافة ${type === 'video' ? 'فيديو' : 'منتج'}`;
    modal.querySelector('.modal-title').textContent = title;
    modal.dataset.contentType = type;
    modal.dataset.contentId = data.id || '';

    const form = $('#content-modal-form');
    if (type === 'video') {
      form.innerHTML = `
        <div class="form-group">
          <label class="form-label">العنوان <span class="required">*</span></label>
          <input type="text" name="title" class="form-input" value="${this.escapeHtml(data.title || '')}" required placeholder="عنوان الفيديو">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">المنصة <span class="required">*</span></label>
            <select name="platform" class="form-select" required>
              <option value="youtube" ${data.platform === 'youtube' ? 'selected' : ''}>يوتيوب</option>
              <option value="tiktok" ${data.platform === 'tiktok' ? 'selected' : ''}>تيك توك</option>
              <option value="instagram" ${data.platform === 'instagram' ? 'selected' : ''}>انستغرام</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">اللعبة <span class="required">*</span></label>
            <select name="game" class="form-select" required>
              ${Object.entries(CONFIG.games).map(([key, g]) => `<option value="${key}" ${data.game === key ? 'selected' : ''}>${g.icon} ${g.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">رابط الفيديو</label>
            <input type="url" name="url" class="form-input" value="${this.escapeHtml(data.url || '')}" placeholder="https://...">
          </div>
          <div class="form-group">
            <label class="form-label">المدة</label>
            <input type="text" name="duration" class="form-input" value="${this.escapeHtml(data.duration || '')}" placeholder="مثال: 12:34">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">عدد المشاهدات</label>
          <input type="text" name="views" class="form-input" value="${this.escapeHtml(data.views || '')}" placeholder="مثال: 45K">
        </div>
      `;
    } else {
      form.innerHTML = `
        <div class="form-group">
          <label class="form-label">اللعبة <span class="required">*</span></label>
          <select name="game" class="form-select" required>
            ${Object.entries(CONFIG.games).map(([key, g]) => `<option value="${key}" ${data.game === key ? 'selected' : ''}>${g.icon} ${g.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">العنوان <span class="required">*</span></label>
          <input type="text" name="title" class="form-input" value="${this.escapeHtml(data.title || '')}" required placeholder="مثال: 325 UC">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">السعر (ج.م) <span class="required">*</span></label>
            <input type="number" name="price" class="form-input" value="${data.price || ''}" required min="1" step="1">
          </div>
          <div class="form-group">
            <label class="form-label">السعر الأصلي (للخصم)</label>
            <input type="number" name="original" class="form-input" value="${data.original || ''}" min="1" step="1">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">الوصف (مثال: 325 UC) <span class="required">*</span></label>
          <input type="text" name="denom" class="form-input" value="${this.escapeHtml(data.denom || '')}" required placeholder="مثال: 325 UC">
        </div>
        <div class="form-group">
          <label class="form-label">الوصف التسويقي</label>
          <textarea name="description" class="form-textarea" rows="3" placeholder="وصف قصير للمنتج...">${this.escapeHtml(data.description || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">شارة</label>
          <select name="badge" class="form-select">
            <option value="">بدون</option>
            <option value="popular" ${data.badge === 'popular' ? 'selected' : ''}>الأكثر طلباً</option>
            <option value="best" ${data.badge === 'best' ? 'selected' : ''}>الأفضل قيمة</option>
            <option value="new" ${data.badge === 'new' ? 'selected' : ''}>جديد</option>
          </select>
        </div>
      `;
    }

    UI.openModal('content-modal');
  },

  async saveContentModal() {
    const modal = $('#content-modal');
    const form = $('#content-modal-form');
    const type = modal.dataset.contentType;
    const id = modal.dataset.contentId;
    const submitBtn = modal.querySelector('button[type="submit"]');

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> جاري الحفظ...';

    const formData = new FormData(form);
    const data = {};
    for (const [key, value] of formData.entries()) {
      if (key === 'price' || key === 'original') data[key] = parseInt(value) || 0;
      else data[key] = value;
    }

    try {
      if (id) {
        const index = State.content[type + 's'].findIndex(item => String(item.id) === String(id));
        if (index !== -1) {
          State.content[type + 's'][index] = { ...State.content[type + 's'][index], ...data };
        }
      } else {
        data.id = type === 'video' ? Date.now() : `${data.game}_${data.title.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}`;
        State.content[type + 's'].unshift(data);
      }

      await this.saveContent(type + 's');
      UI.showToast('تم الحفظ بنجاح', 'success');
      UI.closeModal('content-modal');
      this.loadDashboardStats();
      if (type === 'video') this.loadVideosTable();
      else this.loadProductsTable();
      State.renderContent();
    } catch (e) {
      UI.showToast('فشل في الحفظ', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'حفظ';
    }
  },

  async saveContent(type) {
    try {
      await fetch(`${CONFIG.apiBase}/save-content`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${State.token}`
        },
        body: JSON.stringify({ type: type.replace('s', ''), content: State.content[type] })
      });
    } catch (e) {
      console.warn('Failed to sync to server, saved locally only');
    }
  },

  getBadgeText(badge) {
    const texts = { popular: 'الأكثر طلباً', best: 'الأفضل قيمة', new: 'جديد' };
    return texts[badge] || badge;
  },

  formatDate(dateStr) {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

// ========================================
// Initialization
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  State.init();
  UI.init();

  // Check if admin page
  if (window.location.pathname.includes('admin.html')) {
    Admin.init();
  }

  // Add reveal class to sections
  $$('section').forEach((section, i) => {
    section.classList.add('reveal');
    section.style.transitionDelay = `${i * 100}ms`;
  });

  // Initialize cart dropdown
  const cartBtn = $('#cart-btn');
  if (cartBtn) {
    cartBtn.innerHTML = `
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>
      <span class="cart-count">0</span>
    `;
    cartBtn.setAttribute('aria-label', 'سلة المشتريات');
  }

  // Add cart dropdown to header if not exists
  if (!$('#cart-dropdown')) {
    const headerActions = $('.header-actions');
    if (headerActions && cartBtn) {
      const dropdown = createElement(`
        <div class="cart-dropdown" id="cart-dropdown" role="menu">
          <div class="cart-header">
            <h4>سلة المشتريات</h4>
            <span class="cart-count-badge">(<span class="cart-count">0</span>)</span>
          </div>
          <div class="cart-items"></div>
          <div class="cart-footer"></div>
        </div>
      `);
      headerActions.parentNode.insertBefore(dropdown, headerActions.nextSibling);
      UI.setupCartDropdown();
    }
  }

  console.log('🎮 Winter Gaming Platform loaded - Full Top-up System Ready');
});

// ========================================
// Global Exports
// ========================================

window.UI = UI;
window.Admin = Admin;
window.State = State;
window.CONFIG = CONFIG;
window.formatCurrency = formatCurrency;
window.formatNumber = formatNumber;