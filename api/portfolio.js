module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  return res.status(200).json({
    profile: {
      brandWordmark: 'Omkar',
      brandFull: 'Omkar Mede',
      fullName: 'Omkar Mede',
      availability: 'Available for freelance & full-time roles',
      email: 'omkarmedhe50@gmail.com',
      phone: '+91 9168505043',
      location: 'Pune, Maharashtra, India',
    },
    projects: [],
  });
};
