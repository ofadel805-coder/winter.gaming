/**
 * Admin Stats Netlify Function
 * Returns dashboard statistics for admin panel
 */

import { verifyJWT } from './admin-auth.js';

// Mock data (in production, query from database)
const mockStats = {
  totalVideos: 24,
  totalProducts: 22,
  pendingOrders: 12,
  completedOrders: 156,
  totalRevenue: 45230,
  monthlyRevenue: 12450,
  totalDonations: 89,
  totalDonationAmount: 12450,
  activeUsers: 1240,
  conversionRate: 3.2
};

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

  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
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
    // In production: query actual database
    // const stats = await getDashboardStats();

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, stats: mockStats })
    };
  } catch (error) {
    console.error('Admin stats error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'Server error' })
    };
  }
}