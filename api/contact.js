// In-memory messages store for serverless environment
const messages = [];

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // GET: Read messages (protected by CONTACT_ADMIN_TOKEN)
  if (req.method === 'GET') {
    const adminToken = process.env.CONTACT_ADMIN_TOKEN;
    const provided = req.headers && req.headers['x-admin-token'];
    if (!adminToken || provided !== adminToken) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    return res.status(200).json({
      totalMessages: messages.length,
      messages: messages.slice(-10)
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { name, email, subject, message } = body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({ error: 'Please provide a valid name (2–100 characters).' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || typeof email !== 'string' || email.length > 200 || !emailRegex.test(email.trim())) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    if (subject !== undefined && typeof subject !== 'string') {
      return res.status(400).json({ error: 'Subject must be a string.' });
    }

    if (!message || typeof message !== 'string' || message.trim().length < 5 || message.trim().length > 4000) {
      return res.status(400).json({ error: 'Message must be between 5 and 4000 characters.' });
    }

    const newEntry = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: (subject ? subject.trim() : 'General Inquiry').slice(0, 150),
      message: message.trim(),
      receivedAt: new Date().toISOString()
    };

    if (messages.length >= 100) {
      messages.shift();
    }
    messages.push(newEntry);

    return res.status(201).json({
      success: true,
      message: `Thank you, ${newEntry.name}! Your message has been received.`,
      referenceId: newEntry.id
    });
  } catch (err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
};
