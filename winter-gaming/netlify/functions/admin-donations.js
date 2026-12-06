/**
 * Admin Donations Netlify Function
 * Returns paginated donations list for admin panel
 */

import { verifyJWT } from './admin-auth.js';

// Mock donations data
const mockDonations = [
  { id: 'DON-001', donor: 'أحمد محمد', email: 'ahmed@example.com', amount: 100, status: 'completed', payment: 'vodafone_cash', date: '2024-01-15', anonymous: false, message: 'استمروا في العطاء!' },
  { id: 'DON-002', donor: 'مجهول', email: '', amount: 50, status: 'completed', payment: 'paypal', date: '2024-01-15', anonymous: true, message: '' },
  { id: 'DON-003', donor: 'سارة علي', email: 'sara@example.com', amount: 25, status: 'pending', payment: 'instapay', date: '2024-01-14', anonymous: false, message: 'أحب محتواكم ❤️' },
  { id: 'DON-004', donor: 'محمد حسن', email: 'mohamed@example.com', amount: 200, status: 'completed', payment: 'card', date: '2024-01-14', anonymous: false, message: 'من أفضل المنصات في مصر' },
  { id: 'DON-005', donor: 'فاطمة أحمد', email: 'fatima@example.com', amount: 75, status: 'completed', payment: 'fawry', date: '2024-01-13', anonymous: false, message: '' },
  { id: 'DON-006', donor: 'مجهول', email: '', amount: 500, status: 'completed', payment: 'paypal', date: '2024-01-13', anonymous: true, message: 'دعم بسيط من محب' },
  { id: 'DON-007', donor: 'كريم عادل', email: 'kareem@example.com', amount: 30, status: 'pending', payment: 'vodafone_cash', date: '2024-01-12', anonymous: false, message: 'في انتظار المزيد من الألعاب' },
  { id: 'DON-008', donor: 'نورهان سعيد', email: 'nourhan@example.com', amount: 150, status: 'completed', payment: 'instapay', date: '2024-01-12', anonymous: false, message: 'الفيديوهات بتاعتكم ممتازة' }
];

export async function handler(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // Verify admin token
  const authHeader = event.headers.authorization || event.headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { statusCode: 401, headers, body: JSON.stringify({ success: false, message: 'Unauthorized' }) };
  }

  const token = authHeader.substring(7);
  const payload = verifyJWT(token);
  if (!payload || payload.role !== 'admin') {
    return { statusCode: 401, headers, body: JSON.stringify({ success: false, message: 'Invalid token' }) };
  }

  try {
    if (event.httpMethod !== 'GET') {
      return { statusCode: 405, headers, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
    }

    const params = event.queryStringParameters || {};
    const page = parseInt(params.page) || 1;
    const limit = parseInt(params.limit) || 20;
    const status = params.status;
    const search = params.search?.toLowerCase();

    let filteredDonations = [...mockDonations].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (status) {
      filteredDonations = filteredDonations.filter(d => d.status === status);
    }

    if (search) {
      filteredDonations = filteredDonations.filter(d =>
        d.id.toLowerCase().includes(search) ||
        d.donor.toLowerCase().includes(search) ||
        d.email?.toLowerCase().includes(search)
      );
    }

    const total = filteredDonations.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const donations = filteredDonations.slice(start, start + limit);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        donations,
        pagination: { page, limit, total, totalPages }
      })
    };
  } catch (error) {
    console.error('Admin donations error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ success: false, message: 'Server error' }) };
  }
}