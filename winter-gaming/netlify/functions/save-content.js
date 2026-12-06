/**
 * Save Content Netlify Function
 * Admin-only endpoint to save videos, products, settings
 */

import { verifyJWT } from './admin-auth.js';

// In-memory storage (in production, use Netlify Blobs, database, etc.)
let contentStore = {
  videos: [],
  products: [],
  settings: {}
};

export async function handler(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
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
    const { type, content } = JSON.parse(event.body || '{}');

    if (!type || !content) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Type and content required' }) };
    }

    // Validate content based on type
    switch (type) {
      case 'video':
        if (!content.title || !content.platform || !content.game) {
          return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Video requires title, platform, and game' }) };
        }
        // Ensure ID
        if (!content.id) {
          content.id = Date.now();
        }
        content.date = content.date || new Date().toISOString().split('T')[0];
        contentStore.videos = contentStore.videos.filter(v => v.id !== content.id);
        contentStore.videos.unshift(content);
        break;

      case 'product':
        if (!content.title || !content.game || !content.price) {
          return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Product requires title, game, and price' }) };
        }
        if (!content.id) {
          content.id = `${content.game}_${content.title.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}`;
        }
        contentStore.products = contentStore.products.filter(p => p.id !== content.id);
        contentStore.products.unshift(content);
        break;

      case 'settings':
        contentStore.settings = { ...contentStore.settings, ...content };
        break;

      default:
        return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Invalid type' }) };
    }

    // In production: save to database/blob storage
    // await saveToDatabase(contentStore);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, message: 'Content saved successfully' })
    };
  } catch (error) {
    console.error('Save content error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'Server error' })
    };
  }
}