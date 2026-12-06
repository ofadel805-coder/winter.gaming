/**
 * Get Content Netlify Function
 * Returns all site content: videos, products, settings
 */

const DEFAULT_CONTENT = {
  videos: [
    { id: 1, title: 'أفضل إعدادات PUBG Mobile للموسم الجديد', platform: 'youtube', game: 'pubg', thumbnail: '', duration: '12:34', views: '45K', date: '2024-01-15', url: '#' },
    { id: 2, title: 'طريقة شحن UC مجاناً - حقيقة أم نصب؟', platform: 'tiktok', game: 'pubg', thumbnail: '', duration: '0:59', views: '120K', date: '2024-01-14', url: '#' },
    { id: 3, title: 'مراجعة تحديث Free Fire الجديد OB43', platform: 'instagram', game: 'freefire', thumbnail: '', duration: '3:21', views: '89K', date: '2024-01-13', url: '#' },
    { id: 4, title: 'أفضل 5 أسلحة في COD Mobile بعد التحديث', platform: 'youtube', game: 'cod', thumbnail: '', duration: '8:45', views: '67K', date: '2024-01-12', url: '#' },
    { id: 5, title: 'بناء لعبة في Roblox Studio - للمبتدئين', platform: 'tiktok', game: 'roblox', thumbnail: '', duration: '0:55', views: '230K', date: '2024-01-11', url: '#' },
    { id: 6, title: 'أكواد استرداد مجانية للعبة PUBG', platform: 'instagram', game: 'pubg', thumbnail: '', duration: '1:30', views: '156K', date: '2024-01-10', url: '#' }
  ],
  products: [
    { id: 'pubg_60', game: 'pubg', title: '60 UC', denom: '60 UC', price: 35, original: 45, badge: 'popular' },
    { id: 'pubg_325', game: 'pubg', title: '325 UC', denom: '325 UC', price: 165, original: 190, badge: 'best' },
    { id: 'pubg_660', game: 'pubg', title: '660 UC', denom: '660 UC', price: 320, original: 370, badge: '' },
    { id: 'pubg_1800', game: 'pubg', title: '1800 UC', denom: '1800 UC', price: 850, original: 980, badge: '' },
    { id: 'ff_100', game: 'freefire', title: '100 Diamonds', denom: '100 جواهر', price: 25, original: 30, badge: 'popular' },
    { id: 'ff_310', game: 'freefire', title: '310 Diamonds', denom: '310 جواهر', price: 70, original: 85, badge: 'best' },
    { id: 'ff_520', game: 'freefire', title: '520 Diamonds', denom: '520 جواهر', price: 115, original: 135, badge: '' },
    { id: 'ff_1060', game: 'freefire', title: '1060 Diamonds', denom: '1060 جواهر', price: 225, original: 260, badge: '' },
    { id: 'cod_80', game: 'cod', title: '80 CP', denom: '80 CP', price: 30, original: 38, badge: 'popular' },
    { id: 'cod_400', game: 'cod', title: '400 CP', denom: '400 CP', price: 140, original: 165, badge: 'best' },
    { id: 'cod_800', game: 'cod', title: '800 CP', denom: '800 CP', price: 270, original: 320, badge: '' },
    { id: 'roblox_400', game: 'roblox', title: '400 Robux', denom: '400 روبوكس', price: 45, original: 55, badge: 'popular' },
    { id: 'roblox_800', game: 'roblox', title: '800 Robux', denom: '800 روبوكس', price: 85, original: 100, badge: 'best' },
    { id: 'roblox_1700', game: 'roblox', title: '1700 Robux', denom: '1700 روبوكس', price: 170, original: 200, badge: '' },
    { id: 'steam_20', game: 'steam', title: '$20 Steam Wallet', denom: '$20', price: 650, original: 720, badge: 'popular' },
    { id: 'steam_50', game: 'steam', title: '$50 Steam Wallet', denom: '$50', price: 1600, original: 1800, badge: 'best' },
    { id: 'ps_25', game: 'playstation', title: '$25 PSN Card', denom: '$25', price: 800, original: 900, badge: 'popular' },
    { id: 'ps_50', game: 'playstation', title: '$50 PSN Card', denom: '$50', price: 1550, original: 1750, badge: 'best' },
    { id: 'xbox_25', game: 'xbox', title: '$25 Xbox Gift Card', denom: '$25', price: 800, original: 900, badge: 'popular' },
    { id: 'xbox_50', game: 'xbox', title: '$50 Xbox Gift Card', denom: '$50', price: 1550, original: 1750, badge: 'best' },
    { id: 'gp_10', game: 'googleplay', title: '10$ Google Play', denom: '$10', price: 320, original: 360, badge: 'popular' },
    { id: 'gp_25', game: 'googleplay', title: '25$ Google Play', denom: '$25', price: 800, original: 900, badge: 'best' },
    { id: 'apple_10', game: 'apple', title: '10$ Apple Gift Card', denom: '$10', price: 320, original: 360, badge: 'popular' },
    { id: 'apple_25', game: 'apple', title: '25$ Apple Gift Card', denom: '$25', price: 800, original: 900, badge: 'best' }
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
    address: 'القاهرة، مصر'
  }
};

// In-memory storage (in production, use Netlify Blobs, FaunaDB, or similar)
let contentStore = { ...DEFAULT_CONTENT };

export async function handler(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300' // 5 minutes cache
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
  }

  try {
    // In production, fetch from database/blob storage
    // For now, return default content
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(contentStore)
    };
  } catch (error) {
    console.error('Get content error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'Server error', content: DEFAULT_CONTENT })
    };
  }
}