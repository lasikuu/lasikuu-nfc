export const FONT_FILES = [
  'fonts/geist-400.woff2',
  'fonts/geist-600.woff2',
  'fonts/geist-700.woff2',
  'fonts/geist-mono-500.woff2',
];

export const PUBLIC_FILES = [
  '404.html',
  '_headers',
  'favicon.svg',
  ...FONT_FILES,
  'index.html',
  'marko-leinikka.vcf',
];

export const LATIN_TEXT_FONT = 'fonts/geist-400.woff2';
export const FONT_DIRECTORY = 'fonts';
export const MAX_FONT_BYTES = 16000;
export const WOFF2_MAGIC = 'wOF2';
export const WOFF2_CONTENT_TYPE = 'font/woff2';
export const FONT_FAMILIES = ['Geist', 'Geist Mono'];
export const MONOSPACE_FALLBACK = 'ui-monospace, Menlo, monospace';
export const WORDMARK_LETTERS = /^[LASIKU]+$/;

export const REDIRECTS_FALLBACK =
  '/ https://lasikuu.jp/?utm_source=tap&utm_medium=nfc&utm_campaign=fallback 302';

export const CSP =
  "default-src 'none'; style-src 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export const HEADERS_FILE = [
  '/*',
  `  Content-Security-Policy: ${CSP}`,
  '  X-Robots-Tag: noindex',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '',
  '/marko-leinikka.vcf',
  '  Content-Type: text/vcard; charset=utf-8',
].join('\n');

export const GLOBAL_HEADERS = {
  'content-security-policy': CSP,
  'x-robots-tag': 'noindex',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

export const VCARD_CONTENT_TYPE = 'text/vcard; charset=utf-8';

export const VCARD_LINES = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:Leinikka;Marko;;;',
  'FN:Marko Leinikka',
  'X-PHONETIC-LAST-NAME:レイニッカ',
  'X-PHONETIC-FIRST-NAME:マルコ',
  'ORG:LASIKUU',
  'TITLE:Founder & Technical Consultant',
  'EMAIL;TYPE=INTERNET,WORK:contact@lasikuu.jp',
  'URL:https://lasikuu.jp',
  'ADR;TYPE=WORK:;;;Kyoto;;;Japan',
  'X-SOCIALPROFILE;TYPE=linkedin:https://www.linkedin.com/in/marko-leinikka/',
  'X-SOCIALPROFILE;TYPE=github:https://github.com/CrescentKohana',
  'END:VCARD',
];

export const MAX_GZIP_BYTES = 14000;
export const MAX_RAW_BYTES = 40000;

export const TITLES = {
  'index.html': 'Marko Leinikka · LASIKUU',
  '404.html': '404 · LASIKUU',
};

export const VIEWPORT_CONTENT = 'width=device-width, initial-scale=1';

export const PALETTE = {
  '--ink-950': 'oklch(0.13 0.03 262)',
  '--ink-900': 'oklch(0.16 0.035 260)',
  '--ink-800': 'oklch(0.21 0.035 258)',
  '--ink-700': 'oklch(0.31 0.035 258)',
  '--moon': 'oklch(0.86 0.06 245)',
  '--moon-bright': 'oklch(0.94 0.04 240)',
  '--moon-dim': 'oklch(0.55 0.1 255)',
  '--text': 'oklch(0.95 0.01 250)',
  '--text-muted': 'oklch(0.76 0.02 250)',
};

export const PAGE_LANGUAGE = 'en';
export const READING_LANGUAGE = 'ja';

export const CERTIFICATIONS = [
  'JLPT N1',
  'AWS Certified Security \u2013 Specialty',
  'AWS Certified Solutions Architect \u2013 Associate',
  'AWS Certified Developer \u2013 Associate',
  'AWS Certified AI Business Strategist',
];

export const CERTIFICATION_CODES = {
  'AWS Certified Security – Specialty': 'SCS-C03',
  'AWS Certified Solutions Architect – Associate': 'SAA-C03',
  'AWS Certified Developer – Associate': 'DVA-C02',
  'AWS Certified AI Business Strategist': 'AIB-C01',
};

export const INDEX_RENDERED_STRINGS = [
  'LASIKUU',
  'ラシクウ',
  'Software Solutions',
  'Marko',
  'マルコ',
  'Leinikka',
  'レイニッカ',
  'Founder, LASIKUU',
  'Kyoto',
  '京都',
  'Save contact',
  'Reach',
  'Email',
  'contact@lasikuu.jp',
  'LinkedIn',
  'marko-leinikka',
  'GitHub',
  'CrescentKohana',
  'Telegram',
  '@lasikuu',
  'Studio',
  'Independent software studio based in Kyoto, Japan.',
  'consult · design · develop · support',
  'Solving complex challenges with tailored software solutions.',
  'lasikuu.jp',
  'Record',
  'Kyoto University',
  '京都大学',
  'Special Auditor',
  'University of Helsinki',
  'ヘルシンキ大学',
  'Computer Science',
  "Let's connect.",
  '© LASIKUU',
  '35.0116°N 135.7681°E',
  'Helsinki',
  'Finland',
  'Languages',
  'English, Japanese, Finnish',
  'Certifications',
  ...CERTIFICATIONS,
];

export const INDEX_MARKERS_IN_ORDER = [
  'Software Solutions',
  'Leinikka',
  'Save contact',
  'Reach',
  'Studio',
  'Record',
  "Let's connect.",
  '35.0116°N',
];

export const INDEX_FORBIDDEN_STRINGS = ['Glass Moon', 'ガラスの月', 'LINE', 'chan struct', 'CEO, LASIKUU', 'Forward-deployed engineer'];

export const INDEX_CONTENT_ORDER = [
  'Leinikka',
  'Founder, LASIKUU',
  'Kyoto',
  'Helsinki',
  'Finland',
  'Save contact',
  'Reach',
  'Studio',
  'Languages',
  'English, Japanese, Finnish',
  'Record',
  'University of Helsinki',
  'Computer Science',
  'Certifications',
  ...CERTIFICATIONS,
  "Let's connect.",
];

export const LOCATION_READINGS = ['京都'];
export const LANGUAGES_STRINGS = { label: 'Languages', value: 'English, Japanese, Finnish' };
export const STUDIO_LINK_HREF = 'https://lasikuu.jp/?utm_source=tap&utm_medium=nfc';

export const VCARD_HREF = '/marko-leinikka.vcf';

export const INDEX_HREFS_IN_ORDER = [
  VCARD_HREF,
  'mailto:contact@lasikuu.jp',
  'https://www.linkedin.com/in/marko-leinikka/',
  'https://github.com/CrescentKohana',
  'https://t.me/lasikuu',
  'https://lasikuu.jp/?utm_source=tap&utm_medium=nfc',
];

export const REACH_HREFS = INDEX_HREFS_IN_ORDER.slice(1, 5);

export const FORBIDDEN_HREF_PATTERNS = [/lin\.ee/i, /^https:\/\/lasikuu\.jp\/privacy-policy/i];

export const INDEX_JAPANESE_STRINGS = ['ラシクウ', 'マルコ', 'レイニッカ', '京都', '京都大学', 'ヘルシンキ大学'];

export const NOT_FOUND_JAPANESE = 'ページが見つかりません';
export const NOT_FOUND_STRINGS = [NOT_FOUND_JAPANESE, 'Page not found'];

export const FORBIDDEN_COLOUR_VALUES = [
  '#000',
  '#000000',
  '#fff',
  '#ffffff',
  'black',
  'white',
];

export const MIN_TARGET_PX = 44;
export const MIN_CONTRAST = 4.5;
export const MIN_LARGE_TEXT_CONTRAST = 3;
export const LARGE_TEXT_PX = 24;
export const VIEWPORT_WIDTHS = [320, 390];
export const FIRST_SCREEN_WIDTH = 390;
export const FIRST_SCREEN_HEIGHT = 844;
