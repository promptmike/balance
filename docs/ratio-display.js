// A seven-segment readout of the exact left:right ratio, including fractional weights.
const RatioDisplay = (() => {
  const digits = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg',
    'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  const segments = {
    a: 'M4 1 H20 L23 4 L20 7 H4 L1 4 Z',
    b: 'M21 8 L24 5 V21 L21 24 L18 21 V11 Z',
    c: 'M21 26 L24 29 V45 L21 48 L18 45 V29 Z',
    d: 'M4 47 H20 L23 50 L20 53 H4 L1 50 Z',
    e: 'M3 26 L6 29 V45 L3 48 L0 45 V29 Z',
    f: 'M3 6 L6 9 V21 L3 24 L0 21 V9 Z',
    g: 'M4 24 H20 L23 27 L20 30 H4 L1 27 Z',
  };

  function svgElement(name, attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  function render(element, leftTop, leftDenominator, rightTop, rightDenominator) {
    // Cross multiplication avoids rounding either fractional side before comparison.
    let left = BigInt(leftTop) * BigInt(rightDenominator);
    let right = BigInt(rightTop) * BigInt(leftDenominator);
    let a = left;
    let b = right;
    while (b !== 0n) [a, b] = [b, a % b];
    if (a !== 0n) {
      left /= a;
      right /= a;
    }
    const ratio = `${left}:${right}`;
    const width = (ratio.length - 1) * 32 + 16;
    const svg = svgElement('svg', {
      class: 'ratio-segments', viewBox: `0 0 ${width} 58`,
      width: '100%', height: '100%', preserveAspectRatio: 'xMidYMid meet',
      fill: 'currentColor', 'aria-hidden': 'true', focusable: 'false',
    });
    let x = 4;
    for (const character of ratio) {
      const glyph = svgElement('g', { transform: `translate(${x} 2)`, 'data-digit': character });
      if (character === ':') {
        for (const cy of [18, 36]) glyph.append(svgElement('circle', { cx: 4, cy, r: 3 }));
        x += 16;
      } else {
        for (const [segment, d] of Object.entries(segments)) {
          const lit = digits[Number(character)].includes(segment);
          glyph.append(svgElement('path', { d, 'data-segment': segment,
            'data-lit': String(lit), opacity: lit ? 1 : 0.12 }));
        }
        x += 32;
      }
      svg.append(glyph);
    }
    element.dataset.ratio = ratio;
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', `Left to right weight ratio: ${left} to ${right}.` +
      (left === 0n && right === 0n ? ' Both sides have zero weight.' : ''));
    element.replaceChildren(svg);
  }

  return { render };
})();
