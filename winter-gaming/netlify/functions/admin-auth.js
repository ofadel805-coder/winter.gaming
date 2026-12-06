/**
 * Admin Authentication Netlify Function
 * Handles login, token verification, and password hashing
 */

import { createHash } from 'crypto';

// In production, use environment variables
const ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_EMAIL || 'ofadel805@gmail.com',
  // Default password: WinterGaming2024! (should be changed on first login)
  passwordHash: process.env.ADMIN_PASSWORD_HASH || '$2a$10$X7UrH5YxX5YxX5YxX5YxXeX5YxX5YxX5YxX5YxX5YxX5YxX5YxX5YxX',
  salt: 'winter_gaming_salt_2024'
};

const JWT_SECRET = process.env.JWT_SECRET || 'winter_gaming_jwt_secret_2024_change_in_production';
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

// Simple JWT implementation (for edge compatibility)
function base64urlEncode(str) {
  return Buffer.from(str).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function base64urlDecode(str) {
  str += '='.repeat((4 - str.length % 4) % 4);
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString();
}

function signJWT(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = base64urlEncode(JSON.stringify(header));
  const encodedPayload = base64urlEncode(JSON.stringify(payload));
  const signature = createHash('sha256')
    .update(`${encodedHeader}.${encodedPayload}.${JWT_SECRET}`)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function verifyJWT(token) {
  try {
    const [encodedHeader, encodedPayload, signature] = token.split('.');
    const expectedSignature = createHash('sha256')
      .update(`${encodedHeader}.${encodedPayload}.${JWT_SECRET}`)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    if (signature !== expectedSignature) return null;

    const payload = JSON.parse(base64urlDecode(encodedPayload));
    if (payload.exp && Date.now() > payload.exp) return null;

    return payload;
  } catch {
    return null;
  }
}

// Simple password hashing using crypto (in production use bcrypt)
async function hashPassword(password) {
  const hash = createHash('sha256');
  hash.update(password + ADMIN_CREDENTIALS.salt);
  return '$2a$10$' + hash.digest('hex').substring(0, 53);
}

async function verifyPassword(password, hash) {
  const computedHash = await hashPassword(password);
  return computedHash === hash;
}

export async function handler(event) {
  // CORS headers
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

  try {
    const { action, email, password, token } = JSON.parse(event.body || '{}');

    // Verify token
    if (action === 'verify') {
      if (!token) {
        return { statusCode: 401, headers, body: JSON.stringify({ success: false, message: 'Token required' }) };
      }
      const payload = verifyJWT(token);
      if (!payload) {
        return { statusCode: 401, headers, body: JSON.stringify({ success: false, message: 'Invalid token' }) };
      }
      return { statusCode: 200, headers, body: JSON.stringify({ success: true, user: payload }) };
    }

    // Login
    if (action === 'login') {
      if (!email || !password) {
        return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Email and password required' }) };
      }

      if (email !== ADMIN_CREDENTIALS.email) {
        return { statusCode: 401, headers, body: JSON.stringify({ success: false, message: 'Invalid credentials' }) };
      }

      const valid = await verifyPassword(password, ADMIN_CREDENTIALS.passwordHash);
      if (!valid) {
        return { statusCode: 401, headers, body: JSON.stringify({ success: false, message: 'Invalid credentials' }) };
      }

      const tokenPayload = {
        email,
        role: 'admin',
        iat: Date.now(),
        exp: Date.now() + TOKEN_EXPIRY
      };

      const jwt = signJWT(tokenPayload);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          token: jwt,
          user: { email, role: 'admin', name: 'مدير Winter Gaming' }
        })
      };
    }

    return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Invalid action' }) };

  } catch (error) {
    console.error('Auth error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ success: false, message: 'Server error' }) };
  }
}