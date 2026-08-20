// Real format validation (regex/checksum), not a government database lookup —
// matches the "format-only, simulated" decision for KYC in this build.

export function isValidPAN(pan) {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.trim().toUpperCase());
}

// Verhoeff checksum algorithm — the real algorithm Aadhaar numbers use.
const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export function isValidAadhaar(aadhaar) {
  const clean = aadhaar.replace(/\s/g, '');
  if (!/^[0-9]{12}$/.test(clean)) return false;
  if (/^0/.test(clean)) return false; // Aadhaar never starts with 0 or 1
  if (/^1/.test(clean)) return false;

  let c = 0;
  const digits = clean.split('').reverse().map(Number);
  digits.forEach((digit, i) => {
    c = d[c][p[i % 8][digit]];
  });
  return c === 0;
}

export function normalizePhone(raw) {
  let phone = raw.trim().replace(/[\s-]/g, '');
  if (!phone.startsWith('+') && /^\d{10}$/.test(phone)) phone = `+91${phone}`;
  return phone;
}

export function isValidPhone(phone) {
  return /^\+[1-9]\d{7,14}$/.test(normalizePhone(phone));
}

export function isValidIFSC(ifsc) {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase());
}

export function maskAccountNumber(num) {
  const clean = String(num).replace(/\s/g, '');
  if (clean.length <= 4) return clean;
  return `•••• •••• ${clean.slice(-4)}`;
}

export function maskPAN(pan) {
  if (!pan || pan.length < 6) return pan;
  return `${pan.slice(0, 5)}****${pan.slice(-1)}`;
}
