// utils/extractCity.js

/**
 * Extract city name from a full Google API address string
 * e.g. "Sector 10, Dwarka, Delhi, India" -> "Delhi"
 */
function extractCity(fullAddress) {
  if (!fullAddress) return '';

  const parts = fullAddress.split(',');
  // Usually city is 2nd or 3rd last element; try these heuristics:
  for (let i = parts.length - 2; i >= 0; i--) {
    const part = parts[i].trim();
    if (part && isCityName(part)) {
      return part;
    }
  }
  // fallback to last before country
  return parts.length > 1 ? parts[parts.length - 2].trim() : fullAddress;
}

// Simple city name validator — adjust or replace with your list or API if needed
function isCityName(str) {
  // You can improve this: e.g., check length, no digits, not a known state, etc.
  return /^[a-zA-Z\s]+$/.test(str) && str.length > 2;
}

module.exports = { extractCity };
