/**
 * Submit Contact Form Netlify Function
 * Handles contact form submissions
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
    const contactData = JSON.parse(event.body || '{}');

    // Validate required fields
    const requiredFields = ['name', 'email', 'subject', 'message'];
    for (const field of requiredFields) {
      if (!contactData[field] || !contactData[field].trim()) {
        return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: `حقل ${field} مطلوب` }) };
      }
    }

    // Validate email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactData.email)) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'بريد إلكتروني غير صحيح' }) };
    }

    // Create contact entry
    const contact = {
      id: `CNT-${Date.now().toString(36).toUpperCase()}`,
      ...contactData,
      status: 'new',
      createdAt: new Date().toISOString()
    };

    console.log('New contact form submission:', contact);

    // TODO: Send email notification to admin
    // await sendEmail({
    //   to: 'ofadel805@gmail.com',
    //   subject: `رسالة جديدة: ${contactData.subject}`,
    //   text: `من: ${contactData.name} (${contactData.email})\n\n${contactData.message}`
    // });

    // TODO: Send auto-reply to user
    // await sendEmail({
    //   to: contactData.email,
    //   subject: 'تم استلام رسالتك - Winter Gaming',
    //   text: `مرحباً ${contactData.name},\n\nشكراً لتواصلك معنا. سنرد عليك خلال 24 ساعة.\n\nفريق Winter Gaming`
    // });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'تم إرسال رسالتك بنجاح! سنرد عليك خلال 24 ساعة.'
      })
    };
  } catch (error) {
    console.error('Submit contact error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'حدث خطأ في الإرسال' })
    };
  }
}