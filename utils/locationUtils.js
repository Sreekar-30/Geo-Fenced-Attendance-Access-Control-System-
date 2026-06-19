// get IP
const extractClientIP = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0];
  }
  return req.socket.remoteAddress;
};

// normalize IP
const normalizeIP = (ip) => {
  if (!ip) return '';
  return ip.replace('::ffff:', '').trim();
};

// distance check
const isWithinRadius = (lat1, lon1, lat2, lon2, radius) => {
  const toRad = (v) => (v * Math.PI) / 180;

  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return {
    within: distance <= radius,
    distance
  };
};

module.exports = {
  extractClientIP,
  normalizeIP,
  isWithinRadius
};