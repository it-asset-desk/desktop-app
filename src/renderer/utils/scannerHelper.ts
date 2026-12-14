/**
 * Map Arabic keyboard layout characters to English (US QWERTY).
 * Barcode scanners send standard ScanCodes. If Windows keyboard is currently set to Arabic,
 * the letters get typed as Arabic characters (e.g. 'j' becomes 'ـ' tatweel, 'a' becomes 'ش', etc.)
 */
const AR_TO_EN_MAP: Record<string, string> = {
  // Letters (Lower row)
  'ض': 'q', 'ص': 'w', 'ث': 'e', 'ق': 'r', 'ف': 't', 'غ': 'y', 'ع': 'u', 'ه': 'i', 'خ': 'o', 'ح': 'p', 'ج': '[', 'د': ']',
  'ش': 'a', 'س': 's', 'ي': 'd', 'ب': 'f', 'ل': 'g', 'ا': 'h', 'ت': 'j', 'ن': 'k', 'م': 'l', 'ك': ';', 'ط': '\'',
  'ئ': 'z', 'ء': 'x', 'ؤ': 'c', 'ر': 'v', 'لا': 'b', 'ى': 'n', 'ة': 'm', 'و': ',', 'ز': '.', 'ظ': '/',

  // Shifted keys & Arabic Diacritics (Harakat)
  'َ': 'Q', 'ً': 'W', 'ُ': 'E', 'ٌ': 'R', 'لإ': 'T', 'إ': 'Y', '‘': 'U', '÷': 'I', '×': 'O', '؛': 'P',
  'ِ': 'A', 'ٍ': 'S', 'أ': 'H', 'ـ': '-', '،': 'K', '/': 'L', ':': ':', '"': '"',
  '~': '~', 'ْ': 'X', 'ْ ': 'X', 'آ': 'N', 'لآ': 'B', '’': '\'', ',': ',', '.': '.',

  // Ligatures & variants
  'لأ': 'G',
  'ذ': '`',
  '؟': '?',
  '“': '"',
  '”': '"',
  '{': '{',
  '}': '}',
  '[': '[',
  ']': ']',
  '|': '|',
};

export function normalizeScannerInput(raw: string): string {
  let result = '';
  // Check two-char ligatures first (like لإ, لأ, لآ)
  for (let i = 0; i < raw.length; i++) {
    const two = raw.slice(i, i + 2);
    if (AR_TO_EN_MAP[two]) {
      result += AR_TO_EN_MAP[two];
      i++;
      continue;
    }
    const ch = raw[i];
    if (AR_TO_EN_MAP[ch]) {
      result += AR_TO_EN_MAP[ch];
    } else {
      result += ch;
    }
  }
  return result;
}

/**
 * Clean scanner input by converting Arabic keyboard layout to English
 * and stripping any leading/trailing scanner artifact prefixes like ';' or '؛'
 */
export function cleanScannedBarcode(raw: string): string {
  if (!raw) return '';
  let normalized = normalizeScannerInput(raw.trim());
  // Replace any Tatweel / Kashida with '-' (dash) in case it slipped through
  normalized = normalized.replace(/[\u0640ـ]/g, '-');
  // Many scanners send a ';' or '~' or control prefix, or Arabic layout typed '؛'
  const cleaned = normalized.replace(/^[;؛~`'\s]+/, '').replace(/[;؛~`'\s]+$/, '');
  return cleaned;
}

export function getEnglishCharFromCode(code: string, key: string, shiftKey: boolean): string {
  if (code.startsWith('Key')) {
    const letter = code.replace('Key', '');
    return shiftKey ? letter.toUpperCase() : letter.toLowerCase();
  }
  if (code.startsWith('Digit')) {
    return code.replace('Digit', '');
  }
  if (code === 'Minus') return shiftKey ? '_' : '-';
  if (code === 'Equal') return shiftKey ? '+' : '=';
  if (code === 'Slash') return shiftKey ? '?' : '/';
  if (code === 'Backslash') return shiftKey ? '|' : '\\';
  if (code === 'Period') return shiftKey ? '>' : '.';
  if (code === 'Comma') return shiftKey ? '<' : ',';
  if (code === 'Semicolon') return shiftKey ? ':' : ';';
  if (code === 'Quote') return shiftKey ? '"' : '\'';
  if (code === 'BracketLeft') return shiftKey ? '{' : '[';
  if (code === 'BracketRight') return shiftKey ? '}' : ']';
  if (code === 'Space') return ' ';

  return AR_TO_EN_MAP[key] || key;
}
