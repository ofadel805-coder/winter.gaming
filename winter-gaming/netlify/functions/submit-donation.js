/**
 * Submit Donation Netlify Function
 * Handles donations with payment gateway integration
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
    const donationData = JSON.parse(event.body || '{}');

    // Validate required fields
    if (!donationData.amount || donationData.amount < 5) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'الحد الأدنى للتبرع 5 جنيه' }) };
    }

    if (!donationData.paymentMethod) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'اختر طريقة دفع' }) };
    }

    // Validate email if provided
    if (donationData.donorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donationData.donorEmail)) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'بريد إلكتروني غير صحيح' }) };
    }

    // Generate donation ID
    const donationId = `DON-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const donation = {
      id: donationId,
      ...donationData,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    console.log('New donation received:', donation);

    // TODO: Integrate with payment gateways
    // For now, return payment instructions based on method
    let redirectUrl = null;
    let instructions = '';

    switch (donationData.paymentMethod) {
      case 'vodafone_cash':
        instructions = `تحويل إلى رقم فودافون كاش: 01055080486\nالمبلغ: ${donationData.amount} ج.م\nالمرجع: ${donationId}\n\nأرسل لقطة شاشة للتحويل على واتساب: +201055080486`;
        break;
      case 'instapay':
        instructions = `تحويل عبر إنستاباي إلى:\nالبنك: البنك الأهلي المصري\nرقم الحساب: 1234567890\nالمبلغ: ${donationData.amount} ج.م\nالمرجع: ${donationId}`;
        break;
      case 'fawry':
        instructions = `ادفع عبر فوري:\nكود الخدمة: 12345\nالمبلغ: ${donationData.amount} ج.م\nالمرجع: ${donationId}`;
        break;
      case 'paypal':
        // In production: create PayPal payment and return redirect URL
        redirectUrl = `https://paypal.me/wintergaming/${donationData.amount}USD`;
        instructions = 'سيتم توجيهك لبوابة PayPal';
        break;
      case 'card':
        // In production: create Stripe/Paymob payment session
        redirectUrl = `https://checkout.stripe.com/pay/wintergaming/${donationId}`;
        instructions = 'سيتم توجيهك لصفحة دفع آمنة';
        break;
    }

    // Save donation to database
    // await saveDonation(donation);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'تم تسجيل تبرعك! شكراً لدعمك ❤️',
        donationId,
        redirectUrl,
        instructions
      })
    };
  } catch (error) {
    console.error('Submit donation error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'حدث خطأ، يرجى المحاولة لاحقاً' })
    };
  }
}