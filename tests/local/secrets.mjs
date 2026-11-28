const KEYWORD = String.raw`(?<![A-Za-z])(?:password|passwd|pwd|passcode)(?![A-Za-z])`;
const ASSIGN = String.raw`\s*(?:is\s*)?[:=]\s*`;

const PATTERNS = [
  // password = "quoted value" of 4+ characters
  new RegExp(`${KEYWORD}${ASSIGN}["'\`][^"'\`\\s]{4,}["'\`]`, 'i'),
  // password: 8 hex digits, the NTAG215 4-byte PWD written as one word
  new RegExp(`${KEYWORD}${ASSIGN}(?:0x)?[0-9a-f]{8}(?![0-9a-z])`, 'i'),
  // password: four hex bytes separated by space, colon or hyphen
  new RegExp(`${KEYWORD}${ASSIGN}(?:[0-9a-f]{2}[\\s:-]){3}[0-9a-f]{2}(?![0-9a-z])`, 'i'),
  // password: unquoted token of 6+ characters mixing letters and digits
  new RegExp(`${KEYWORD}${ASSIGN}(?=[^\\s"'\`<>]*\\d)(?=[^\\s"'\`<>]*[A-Za-z])[^\\s"'\`<>()\\[\\]]{6,}`, 'i'),
];

export function looksLikePasswordAssignment(line) {
  return PATTERNS.some((pattern) => pattern.test(line));
}

export function isTextBuffer(buffer) {
  return !buffer.subarray(0, 8000).includes(0);
}
