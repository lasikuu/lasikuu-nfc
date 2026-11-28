export const PUBLIC_FILES = [
  '404.html',
  '_headers',
  'favicon.svg',
  'index.html',
  'marko-leinikka.vcf',
];

export const REDIRECTS_FALLBACK =
  '/ https://lasikuu.jp/?utm_source=tap&utm_medium=nfc&utm_campaign=fallback 302';

export const CSP =
  "default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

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
  'TITLE:CEO',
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
  '--ink-900': 'oklch(0.17 0.018 255)',
  '--ink-800': 'oklch(0.21 0.02 255)',
  '--ink-700': 'oklch(0.30 0.02 255)',
  '--moon': 'oklch(0.86 0.06 245)',
  '--moon-bright': 'oklch(0.94 0.04 240)',
  '--text': 'oklch(0.95 0.01 250)',
  '--text-muted': 'oklch(0.72 0.015 250)',
};

export const INDEX_RENDERED_STRINGS = [
  'ラシクウ',
  'LASIKUU',
  'ITソリューション',
  'Software Solutions',
  '代表・CEO',
  'レイニッカ マルコ',
  'MARKO LEINIKKA',
  '京都・Kyoto',
  '連絡先を保存',
  'Save contact',
  '相談・設計・開発・支援',
  'consult · design · develop · support',
  '日本・京都を拠点とする独立系ソフトウェアスタジオ。',
  'Independent software studio based in Kyoto, Japan.',
  'ガラスの月 · ソフトウェアスタジオ',
  'Glass Moon · software studio',
  'Solving complex challenges with tailored software solutions.',
  "Let's connect.",
  'c := make(chan struct {product any; e error}, 1)',
  'go Connect(c)',
  'if res := <-c; res.e == nil {',
  'log.Println("delivering", res.product)',
  '学歴・Academics',
  '京都大学 特別聴講学生',
  'Kyoto University Special Auditor',
  'ヘルシンキ大学 コンピュータサイエンス',
  'University of Helsinki CS',
  '© LASIKUU（ラシクウ）',
  '35.0116°N 135.7681°E',
];

export const INDEX_HREFS_IN_ORDER = [
  '/marko-leinikka.vcf',
  'mailto:contact@lasikuu.jp',
  'https://www.linkedin.com/in/marko-leinikka/',
  'https://github.com/CrescentKohana',
  'https://lin.ee/qXW81U0',
  'https://t.me/lasikuu',
  'https://lasikuu.jp/?utm_source=tap&utm_medium=nfc',
];

export const PRIVACY_POLICY_URL = 'https://lasikuu.jp/privacy-policy';

export const ENGLISH_STRINGS = {
  'index.html': [
    'MARKO LEINIKKA',
    'Software Solutions',
    'Save contact',
    'consult · design · develop · support',
    'Independent software studio based in Kyoto, Japan.',
    'Glass Moon · software studio',
    'Solving complex challenges with tailored software solutions.',
    "Let's connect.",
    'Kyoto University Special Auditor',
    'University of Helsinki CS',
  ],
  '404.html': ['Page not found'],
};

export const NOT_FOUND_STRINGS = ['ページが見つかりません', 'Page not found'];

export const FORBIDDEN_COLOUR_VALUES = [
  '#000',
  '#000000',
  '#fff',
  '#ffffff',
  'black',
  'white',
];

export const MIN_TARGET_PX = 44;
export const MIN_CODE_FONT_PX = 13;
export const MIN_CONTRAST = 4.5;
export const MIN_LARGE_TEXT_CONTRAST = 3;
export const LARGE_TEXT_PX = 24;
export const VIEWPORT_WIDTHS = [320, 390];
