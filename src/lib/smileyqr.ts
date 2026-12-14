// QR code en forme de smiley Hapicy : le QR forme le visage, les yeux et le sourire sont posés dessus.
// Niveau de correction d'erreur "H" (30 %) pour que le QR reste lisible malgré le visage.
// Les trois carrés de repère restent carrés : c'est ce qui garantit la lecture par tous les téléphones.
import QRCode from "qrcode";

export function smileyQrSvg(url: string, size = 1000): string {
  // Version 5 minimum : en dessous, le visage cache trop de points et le QR devient illisible.
  let qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  if (qr.version < 5) qr = QRCode.create(url, { errorCorrectionLevel: "H", version: 5 });
  const n = qr.modules.size;
  const d = qr.modules.data;
  const S = size;
  const C = S / 2;
  const R = S * 0.47;
  const faceR = S * 0.42;
  const side = faceR * Math.SQRT2 * 0.86;
  const m = side / n;
  const x0 = C - side / 2;
  const y0 = C - side / 2;
  const f = (v: number) => v.toFixed(1);
  const isFinder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  let dots = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (d[r * n + c] && !isFinder(r, c)) dots += `<circle cx="${f(x0 + (c + 0.5) * m)}" cy="${f(y0 + (r + 0.5) * m)}" r="${f(m * 0.46)}"/>`;

  const finder = (r: number, c: number) => {
    const x = x0 + c * m;
    const y = y0 + r * m;
    return `<rect x="${f(x + m * 0.5)}" y="${f(y + m * 0.5)}" width="${f(m * 6)}" height="${f(m * 6)}" fill="none" stroke="#111" stroke-width="${f(m)}"/><rect x="${f(x + m * 2)}" y="${f(y + m * 2)}" width="${f(m * 3)}" height="${f(m * 3)}" fill="#111"/>`;
  };

  // Points décoratifs autour du QR (en gardant 2 modules de marge blanche).
  let decor = "";
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const span = Math.ceil(faceR / m);
  for (let gy = -span; gy <= span; gy++)
    for (let gx = -span; gx <= span; gx++) {
      const x = C + gx * m;
      const y = C + gy * m;
      const inSq = x > x0 - 2.5 * m && x < x0 + side + 2.5 * m && y > y0 - 2.5 * m && y < y0 + side + 2.5 * m;
      if (!inSq && Math.hypot(x - C, y - C) < faceR - m * 0.8 && rnd() < 0.45)
        decor += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(m * 0.42)}"/>`;
    }

  const eye = (cx: number) =>
    `<rect x="${f(cx - m * 1.6)}" y="${f(C - m * 7.5)}" width="${f(m * 3.2)}" height="${f(m * 6.5)}" rx="${f(m * 1.6)}" fill="#ffd23f" stroke="#111" stroke-width="${f(m * 0.9)}"/>`;
  const arc = `M${f(C - m * 8)} ${f(C + m * 3.2)} Q${f(C)} ${f(C + m * 12)} ${f(C + m * 8)} ${f(C + m * 3.2)}`;
  const smile = `<path d="${arc}" fill="none" stroke="#111" stroke-width="${f(m * 3.6)}" stroke-linecap="round"/><path d="${arc}" fill="none" stroke="#ffd23f" stroke-width="${f(m * 1.8)}" stroke-linecap="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
<circle cx="${C}" cy="${C}" r="${f(R)}" fill="#111"/><circle cx="${C}" cy="${C}" r="${f(R - S * 0.018)}" fill="#ffd23f"/><circle cx="${C}" cy="${C}" r="${f(faceR)}" fill="#fff"/>
<g fill="#111">${decor}${dots}</g>${finder(0, 0)}${finder(0, n - 7)}${finder(n - 7, 0)}${eye(C - m * 5)}${eye(C + m * 5)}${smile}</svg>`;
}
