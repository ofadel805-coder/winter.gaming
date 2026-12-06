/**
 * Admin Orders Netlify Function
 * Returns paginated orders list for admin panel
 */

import { verifyJWT } from './admin-auth.js';

// Mock orders data
const mockOrders = [
  { id: 'ORD-001', customer: 'أحمد محمد', phone: '01055080486', product: 'PUBG 325 UC', amount: 165, status: 'pending', payment: 'vodafone_cash', date: '2024-01-15', gameId: '123456789' },
  { id: 'ORD-002', customer: 'سارة علي', phone: '01198765432', product: 'Free Fire 520 Diamonds', amount: 115, status: 'completed', payment: 'instapay', date: '2024-01-15', gameId: 'sara_gamer#1234' },
  { id: 'ORD-003', customer: 'محمد حسن', phone: '01255555555', product: 'Steam $20', amount: 650, status: 'processing', payment: 'paypal', date: '2024-01-14', gameId: 'mohamed_steam' },
  { id: 'ORD-004', customer: 'فاطمة أحمد', phone: '01099999999', product: 'Roblox 800 Robux', amount: 85, status: 'completed', payment: 'fawry', date: '2024-01-14', gameId: 'fatima_roblox' },
  { id: 'ORD-005', customer: 'عمر خالد', phone: '01144444444', product: 'PSN $50', amount: 1550, status: 'pending', payment: 'card', date: '2024-01-13', gameId: 'omar_psn' },
  { id: 'ORD-006', customer: 'ياسمين محمد', phone: '01233333333', product: 'COD 400 CP', amount: 140, status: 'completed', payment: 'vodafone_cash', date: '2024-01-13', gameId: 'yasmin_cod' },
  { id: 'ORD-007', customer: 'كريم عادل', phone: '01077777777', product: 'Google Play $25', amount: 800, status: 'processing', payment: 'instapay', date: '2024-01-12', gameId: 'kareem_gplay' },
  { id: 'ORD-008', customer: 'نورهان سعيد', phone: '01166666666', product: 'Free Fire 1060 Diamonds', amount: 225, status: 'cancelled', payment: 'fawry', date: '2024-01-12', gameId: 'nourhan_ff' }
];

export async function handler(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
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
    if (event.httpMethod === 'GET') {
      // Parse query params
      const params = event.queryStringParameters || {};
      const page = parseInt(params.page) || 1;
      const limit = parseInt(params.limit) || 20;
      const status = params.status;
      const search = params.search?.toLowerCase();

      let filteredOrders = [...mockOrders].sort((a, b) => new Date(b.date) - new Date(a.date));

      if (status) {
        filteredOrders = filteredOrders.filter(o => o.status === status);
      }

      if (search) {
        filteredOrders = filteredOrders.filter(o =>
          o.id.toLowerCase().includes(search) ||
          o.customer.toLowerCase().includes(search) ||
          o.product.toLowerCase().includes(search) ||
          o.gameId.toLowerCase().includes(search)
        );
      }

      const total = filteredOrders.length;
      const totalPages = Math.ceil(total / limit);
      const start = (page - 1) * limit;
      const orders = filteredOrders.slice(start, start + limit);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          orders,
          pagination: { page, limit, total, totalPages }
        })
      };
    }

    if (event.httpMethod === 'PUT') {
      // Update order status
      const { orderId, status } = JSON.parse(event.body || '{}');
      const order = mockOrders.find(o => o.id === orderId);
      if (!order) {
        return { statusCode: 404, headers, body: JSON.stringify({ success: false, message: 'Order not found' }) };
      }
      const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Invalid status' }) };
      }
      order.status = status;
      order.updatedAt = new Date().toISOString();
      return { statusCode: 200, headers, body: JSON.stringify({ success: true, order }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
  } catch (error) {
    console.error('Admin orders error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ success: false, message: 'Server error' }) };
  }
}