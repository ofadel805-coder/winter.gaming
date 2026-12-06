# Winter Gaming Platform

منصة شحن ألعاب وبطاقات رقمية متكاملة - مبنية بـ HTML/CSS/JS + Netlify Functions

## ✨ المميزات

### 🎮 خدمات الشحن
- **PUBG Mobile UC** - 60 إلى 6000 UC
- **Free Fire Diamonds** - 100 إلى 5000 جوهرة
- **Call of Duty Mobile CP** - 80 إلى 2000 CP
- **Roblox Robux** - 400 إلى 4500 روبوكس
- **بطاقات هدايا** - Steam، PlayStation، Xbox، Google Play، Apple

### 💳 طرق الدفع
- **فودافون كاش** - تحويل فوري
- **فوري** - منافذ فوري وتطبيقات بنكية
- **إنستاباي** - تحويل بنكي فوري
- **PayPal** - دفع عالمي آمن
- **فيزا / ماستركارد** - عبر بوابة دفع آمنة

### 📱 المنصة
- **محتوى فيديو** من يوتيوب، تيك توك، انستغرام
- **مجتمع ديسكورد** نشط مع دعم 24/7
- **نظام تبرعات** لدعم المنصة
- **لوحة تحكم إدارية** كاملة

## 🚀 النشر على Netlify

### 1. ربط المستودع
```bash
# ادخل على Netlify
# New site from Git > اختر المستودع
```

### 2. إعدادات البناء
```
Build command: echo 'Static site'
Publish directory: .
Functions directory: netlify/functions
```

### 3. متغيرات البيئة (Environment Variables)
في إعدادات Netlify > Environment variables:

```env
# Admin Authentication
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD_HASH=$2a$10$...  # استخدم bcrypt لتوليد الهاش
JWT_SECRET=your_super_secret_jwt_key_min_32_chars

# Payment Gateways (اختياري - للتكامل المستقبلي)
VODAFONE_CASH_API_KEY=...
FAWRY_API_KEY=...
INSTAPAY_API_KEY=...
PAYPAL_CLIENT_ID=...
PAYPAL_SECRET=...
STRIPE_SECRET_KEY=...
PAYMOB_API_KEY=...

# Notifications
DISCORD_WEBHOOK_URL=...
ADMIN_EMAIL=admin@yourdomain.com
```

### 4. توليد باسورد الأدمن
```bash
# في Node.js console
const bcrypt = require('bcryptjs');
const hash = await bcrypt.hash('YourStrongPassword123!', 10);
console.log(hash); // ضع هذا في ADMIN_PASSWORD_HASH
```

## 🔧 التطوير المحلي

```bash
# تثبيت التبعيات
npm install

# تشغيل محلي مع Netlify CLI
npm run dev
# أو
npx netlify dev
```

سيكون الموقع متاحاً على `http://localhost:8888`
والدوال على `http://localhost:8888/.netlify/functions/`

## 📁 هيكل المشروع

```
winter-gaming/
├── index.html              # الصفحة الرئيسية
├── admin.html              # لوحة التحكم
├── netlify.toml            # إعدادات Netlify
├── package.json            # التبعيات
├── assets/
│   ├── css/style.css       # جميع الأنماط
│   └── js/main.js          # الجافاسكريبت الرئيسي
├── netlify/
│   └── functions/          # دوال الخادم
│       ├── admin-auth.js   # مصادقة الأدمن
│       ├── get-content.js  # جلب المحتوى
│       ├── save-content.js # حفظ المحتوى
│       ├── submit-order.js # طلبات الشحن
│       ├── submit-donation.js # التبرعات
│       ├── submit-contact.js # نموذج التواصل
│       ├── admin-stats.js  # إحصائيات الداشبورد
│       ├── admin-orders.js # إدارة الطلبات
│       └── admin-donations.js # إدارة التبرعات
└── README.md
```

## 🎨 التخصيص

### الألوان (في `assets/css/style.css`)
```css
:root {
  --accent-primary: #00d4ff;    /* السيان الرئيسي */
  --accent-secondary: #00ff88;  /* النعناعي */
  --accent-tertiary: #ff6b35;   /* البرتقالي */
  --accent-purple: #a855f7;     /* البنفسجي للمميز */
}
```

### الألعاب المدعومة (في `assets/js/main.js`)
```javascript
const CONFIG = {
  games: {
    pubg: { name: 'PUBG Mobile', currency: 'UC', color: '#f05a22', icon: '🎮' },
    freefire: { name: 'Free Fire', currency: 'Diamonds', color: '#ff6b35', icon: '💎' },
    // أضف ألعاباً جديدة هنا
  }
};
```

### المنتجات (في `netlify/functions/get-content.js` أو عبر لوحة التحكم)
```javascript
products: [
  { id: 'game_100', game: 'pubg', title: '100 UC', denom: '100 UC', price: 50, original: 60, badge: 'popular' },
  // ...
]
```

## 🔐 الأمان

- جميع دوال الأدمن محمية بـ JWT
- كلمات المرور مشفرة بـ bcrypt
- التحقق من صحة المدخلات في العميل والخادم
- رؤوس أمان HTTP مضبوطة في `netlify.toml`
- CORS مضبوط للسماح بالنطاق الخاص بك فقط

## 📱 الصفحات

| الصفحة | المسار | الوصف |
|----------|--------|--------|
| الرئيسية | `/` | هيدر، خدمات، محتوى، اجتماعي، تبرع |
| الشحن | `#topup` | جميع المنتجات مع فلترة |
| المحتوى | `#content` | فيديوهات مع تبويب المنصات |
| المجتمع | `#social` | روابط ديسكورد، تيك توك، انستا، يوتيوب |
| التبرع | `#donate` | نموذج تبرع مع طرق دفع |
| لوحة التحكم | `/admin.html` | إدارة المحتوى، الطلبات، التبرعات، الإعدادات |

## 🛠️ التقنيات

- **Frontend**: HTML5, CSS3 (Custom Properties), Vanilla JS (ES6+)
- **Styling**: CSS Grid, Flexbox, Custom Properties, Animations
- **Backend**: Netlify Functions (Node.js 18+)
- **Auth**: JWT with HS256
- **Deployment**: Netlify (Static + Functions)
- **Fonts**: Tajawal (Arabic), Orbitron (Display), JetBrains Mono

## 📞 الدعم

- **Email**: ofadel805@gmail.com
- **Discord**: https://discord.com/invite/3PD8UGx4Ak
- **Issues**: GitHub Issues

## 📄 الترخيص

MIT License - حر للاستخدام التجاري والشخصي

---

**صنع بـ ❤️ في مصر** | Winter Gaming 2024