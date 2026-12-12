// Charts, drawn as SVG at the element's real pixel size so text stays crisp.
// Each function reads the SVG element's current size; callers redraw on resize.

const LO = 55;
const HI = 145;

/**
 * Radar ("power stat") chart.
 * @param {SVGSVGElement} s
 * @param {string[]} axes axis names, drawn clockwise from the top
 * @param {Record<string, number|null>} A main values (filled shape)
 * @param {Record<string, number|null>|null} B comparison values (dashed outline)
 * @param {string} halo colour behind the value dots
 */
export function drawRadar(s, axes, A, B, halo) {
  const W = s.clientWidth;
  const H = s.clientHeight;
  if (!W || !H || !A) return;
  const n = axes.length;
  const mx = W < 420 ? 82 : 104;
  const my = 48;
  const r = Math.max(44, Math.min((W - 2 * mx) / 2, (H - 2 * my) / 2));
  const cx = W / 2;
  const cy = H / 2;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const P = (i, v) => {
    const d = ((Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO)) * r;
    return [cx + d * Math.cos(ang(i)), cy + d * Math.sin(ang(i))];
  };
  const pt = (p) => p.map((x) => x.toFixed(1)).join(',');
  const ring = (v) => axes.map((a, i) => pt(P(i, v))).join(' ');
  const shape = (vals) => axes.map((a, i) => pt(P(i, vals[a] == null ? LO : vals[a]))).join(' ');

  let o = [70, 85, 115, 130, 145].map((v) => `<polygon points="${ring(v)}" fill="none" stroke="var(--rule)" stroke-width="1"/>`).join('');
  o += axes
    .map((a, i) => {
      const [x, y] = P(i, HI);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--rule)" stroke-width="1"/>`;
    })
    .join('');
  o += `<polygon points="${ring(100)}" fill="none" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  if (B)
    o += `<polygon points="${shape(B)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4" stroke-linejoin="round"/>`;
  o += `<polygon points="${shape(A)}" fill="var(--accent)" fill-opacity=".24" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>`;
  o += axes
    .map((a, i) => {
      if (A[a] == null) return '';
      const [x, y] = P(i, A[a]);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="var(--accent)" stroke="${halo}" stroke-width="2"/>`;
    })
    .join('');
  o += axes
    .map((a, i) => {
      const t = ang(i);
      const c = Math.cos(t);
      const sn = Math.sin(t);
      const lx = cx + (r + 16) * c;
      const ly = cy + (r + 16) * sn;
      const anc = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
      const y0 = sn < -0.9 ? ly - 26 : sn > 0.9 ? ly + 6 : ly - 6;
      return (
        `<text x="${lx.toFixed(1)}" y="${(y0 + 8).toFixed(1)}" text-anchor="${anc}" font-size="14" font-weight="600" fill="var(--ink)">${a}</text>` +
        `<text x="${lx.toFixed(1)}" y="${(y0 + 27).toFixed(1)}" text-anchor="${anc}" font-size="18" font-weight="800" fill="var(--accent)">${A[a] == null ? '–' : A[a]}</text>`
      );
    })
    .join('');
  s.innerHTML = o;
}

/** Bell curve of the IQ scale (mean 100, SD 15) with the score marked. */
export function drawCurve(s, iq) {
  const W = s.clientWidth;
  const H = s.clientHeight;
  if (!W || !H || iq == null) return;
  const m = { l: 22, r: 22, t: 34, b: 30 };
  const X = (v) => m.l + ((v - LO) / (HI - LO)) * (W - m.l - m.r);
  const Y = (v) => H - m.b - Math.exp(-((v - 100) ** 2) / 450) * (H - m.t - m.b);
  const p = [];
  for (let v = LO; v <= HI; v += 1) p.push(`${X(v).toFixed(1)},${Y(v).toFixed(1)}`);
  const ar = [`${X(LO)},${H - m.b}`];
  for (let v = LO; v <= iq; v += 0.5) ar.push(`${X(v).toFixed(1)},${Y(v).toFixed(1)}`);
  ar.push(`${X(iq)},${H - m.b}`);
  const ticks = W < 420 ? [70, 100, 130] : [70, 85, 100, 115, 130, 145];
  const xi = X(iq);
  const anc = xi < 60 ? 'start' : xi > W - 60 ? 'end' : 'middle';
  s.innerHTML =
    `<polygon points="${ar.join(' ')}" fill="var(--rule)"/>` +
    `<polyline points="${p.join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="var(--ink)" stroke-width="1.5"/>` +
    ticks
      .map(
        (t) =>
          `<line x1="${X(t)}" x2="${X(t)}" y1="${H - m.b}" y2="${H - m.b + 5}" stroke="var(--ink)" stroke-width="1.5"/>` +
          `<text x="${X(t)}" y="${H - m.b + 20}" text-anchor="middle" font-size="13" fill="var(--soft)">${t}</text>`,
      )
      .join('') +
    `<line x1="${xi}" x2="${xi}" y1="${m.t - 8}" y2="${H - m.b}" stroke="var(--accent)" stroke-width="3"/>` +
    `<circle cx="${xi}" cy="${Y(iq)}" r="6" fill="var(--accent)" stroke="var(--tint)" stroke-width="3"/>` +
    `<text x="${xi}" y="${m.t - 14}" text-anchor="${anc}" font-size="15" font-weight="800" fill="var(--accent)">You: ${iq}</text>`;
}

/** Line chart of overall score for every saved test, oldest first. */
export function drawScore(s, tests, fmtDate) {
  const W = s.clientWidth;
  const H = s.clientHeight;
  if (!W || !H) return;
  if (!tests.length) {
    s.innerHTML = '';
    return;
  }
  const m = { l: 40, r: 28, t: 28, b: 36 };
  const n = tests.length;
  const X = (i) => (n === 1 ? (m.l + W - m.r) / 2 : m.l + (i * (W - m.l - m.r)) / (n - 1));
  const Y = (v) => m.t + ((HI - v) / (HI - LO)) * (H - m.t - m.b);
  const every = Math.ceil(n / (W < 520 ? 4 : 8));
  let o = `<rect x="${m.l}" y="${Y(115)}" width="${W - m.l - m.r}" height="${Y(85) - Y(115)}" fill="var(--tint)"/>`;
  o += [70, 85, 100, 115, 130, 145]
    .map(
      (v) =>
        `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)" stroke-width="1"/>` +
        `<text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="var(--soft)">${v}</text>`,
    )
    .join('');
  if (n > 1)
    o += `<polyline points="${tests.map((r, i) => `${X(i).toFixed(1)},${Y(r.iq).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`;
  o += tests
    .map((r, i) => {
      const x = X(i);
      const y = Y(r.iq);
      const lst = i === n - 1;
      const showDate = (i % every === 0 || lst) && (lst || n - 1 - i >= every / 2);
      const anchor = n === 1 ? 'middle' : i === 0 ? 'start' : lst ? 'end' : 'middle';
      return (
        `<circle cx="${x}" cy="${y}" r="${lst ? 7 : 5.5}" fill="${lst ? 'var(--accent)' : 'var(--ink)'}" stroke="var(--bg)" stroke-width="2.5"/>` +
        (showDate
          ? `<text x="${x}" y="${H - m.b + 22}" text-anchor="${anchor}" font-size="13" fill="var(--soft)">${fmtDate(r.at)}</text>`
          : '')
      );
    })
    .join('');
  const lt = tests[n - 1];
  o += `<text x="${X(n - 1)}" y="${Y(lt.iq) - 14}" text-anchor="${n === 1 ? 'middle' : 'end'}" font-size="15" font-weight="800" fill="var(--accent)">${lt.iq}</text>`;
  s.innerHTML = o;
}
