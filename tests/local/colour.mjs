const clamp01 = (value) => Math.min(1, Math.max(0, value));

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function oklabToSrgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return linear.map((c) => linearToSrgb(clamp01(c)));
}

export function oklchToSrgb(L, C, hueDegrees) {
  const hue = (hueDegrees * Math.PI) / 180;
  return oklabToSrgb(L, C * Math.cos(hue), C * Math.sin(hue));
}

function splitArguments(fn, body) {
  const [colourPart, alphaPart] = body.split('/').map((part) => part.trim());
  const channels = colourPart.split(/[\s,]+/).filter(Boolean);
  const legacyAlpha = (fn === 'rgb' || fn === 'rgba') && channels.length === 4;
  return { channels, alphaSource: alphaPart ?? (legacyAlpha ? channels.pop() : undefined) };
}

function numberOrPercent(token, percentScale) {
  if (token === 'none') return 0;
  if (token.endsWith('%')) return (parseFloat(token) / 100) * percentScale;
  return parseFloat(token);
}

function parseAlpha(source) {
  if (source === undefined) return 1;
  return clamp01(numberOrPercent(source, 1));
}

/** Returns gamma-encoded, gamut-clipped sRGB channels in 0..1 plus alpha. */
export function parseCssColour(input) {
  const text = input.trim().toLowerCase();
  if (text === 'transparent') return { rgb: [0, 0, 0], alpha: 0 };
  const match = /^([a-z-]+)\((.*)\)$/.exec(text);
  if (!match) throw new Error(`Unsupported CSS colour: ${input}`);
  const [, fn, body] = match;
  const { channels, alphaSource } = splitArguments(fn, body);
  const alpha = parseAlpha(alphaSource);

  if (fn === 'rgb' || fn === 'rgba') {
    const rgb = channels.slice(0, 3).map((token) => clamp01(numberOrPercent(token, 255) / 255));
    return { rgb, alpha };
  }
  if (fn === 'oklch') {
    const [L, C, H] = channels;
    return {
      rgb: oklchToSrgb(numberOrPercent(L, 1), numberOrPercent(C, 0.4), parseFloat(H) || 0),
      alpha,
    };
  }
  if (fn === 'oklab') {
    const [L, A, B] = channels;
    return {
      rgb: oklabToSrgb(numberOrPercent(L, 1), numberOrPercent(A, 0.4), numberOrPercent(B, 0.4)),
      alpha,
    };
  }
  if (fn === 'color' && channels[0] === 'srgb') {
    return { rgb: channels.slice(1, 4).map((token) => clamp01(numberOrPercent(token, 1))), alpha };
  }
  throw new Error(`Unsupported CSS colour function: ${input}`);
}

export function compositeOver(foreground, background) {
  const alpha = foreground.alpha + background.alpha * (1 - foreground.alpha);
  if (alpha === 0) return { rgb: [0, 0, 0], alpha: 0 };
  const rgb = foreground.rgb.map(
    (channel, i) =>
      (channel * foreground.alpha + background.rgb[i] * background.alpha * (1 - foreground.alpha)) / alpha,
  );
  return { rgb, alpha };
}

export function relativeLuminance([r, g, b]) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(luminanceA, luminanceB) {
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Resolves a background chain (nearest first) to the opaque colour it paints, or null when nothing opaque is found. */
export function effectiveBackground(chain) {
  let result = null;
  for (const css of chain) {
    const layer = parseCssColour(css);
    if (layer.alpha === 0) continue;
    result = result ? compositeOver(result, layer) : layer;
    if (result.alpha >= 1) return result;
  }
  return null;
}
