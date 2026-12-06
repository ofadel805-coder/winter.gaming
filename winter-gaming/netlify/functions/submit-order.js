/**
 * Submit Order Netlify Function
 * Handles top-up service orders
 */

export async function handler(event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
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
    const orderData = JSON.parse(event.body || '{}');

    // Validate required fields
    const requiredFields = ['productId', 'productName', 'amount', 'paymentMethod', 'customerName', 'customerPhone', 'gameId'];
    for (const field of requiredFields) {
      if (!orderData[field]) {
        return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: `Missing required field: ${field}` }) };
      }
    }

    // Validate phone number (Egyptian format)
    const phoneRegex = /^(\+20|0)?1[0-25]\d{8}$/;
    if (!phoneRegex.test(orderData.customerPhone.replace(/\s/g, ''))) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Invalid Egyptian phone number' }) };
    }

    // Validate email if provided
    if (orderData.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(orderData.customerEmail)) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Invalid email format' }) };
    }

    // Generate order ID
    const orderId = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Create order object
    const order = {
      id: orderId,
      ...orderData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // In production: save to database, send notifications, integrate with payment gateways
    console.log('New order received:', order);

    // TODO: Integrate with payment providers
    // - Vodafone Cash API
    // - Fawry API
    // - Instapay API
    // - PayPal API
    // - Stripe/Paymob for cards

    // Send notification to admin (email, Discord webhook, etc.)
    // await notifyAdmin(order);

    // Send confirmation to customer (SMS, WhatsApp, email)
    // await notifyCustomer(order);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'تم استلام طلبك بنجاح! سنتواصل معك خلال دقائق لإتمام العملية.',
        orderId,
        estimatedTime: '5-15 دقيقة'
      })
    };
  } catch (error) {
    console.error('Submit order error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'حدث خطأ في الخادم، يرجى المحاولة لاحقاً' })
    };
  }
}