// Adaptive IQ Trainer: user interface.
//
// Screens: intro (start a test), test (timed run, also used for the daily challenge),
// done (results), practice (daily challenge, mistake deck, drills) and progress (history).
// Everything is rendered from `state` plus the records in the store. Values shown from
// saved records go through records.js validation first.

import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/800.css';
import './styles.css';

import { AREAS, genQ } from './generators/index.js';
import { hsh, shuf, withSeed } from './lib/random.js';
import { sv, svw, one } from './lib/svg.js';
import { TIPS } from './content/tips.js';
import { ptsOf, expT, speedOf, scoreRun, bandOf } from './scoring.js';
import { okMeta, okRec } from './records.js';
import { createStore } from './storage.js';
import { drawRadar, drawCurve, drawScore } from './charts.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const LIMIT = 1500; // seconds for a full test
const DLIM = 300; // seconds for the daily challenge
const L6 = 'ABCDEF';
const PER = 4; // questions per area in a full test
const GV = 4; // generator version: saved tests with another version can't be re-created for review
const SESSION_KEY = 'iq-session-v1';
const THEME_KEY = 'iq-theme';
const AX = AREAS.concat('Speed');
const LV = ['', 'Easy', 'Medium', 'Hard'];

const ENV = import.meta.env || {};
const store = createStore({
  prefer: ENV.VITE_STORAGE || 'auto',
  apiBase: ENV.VITE_API_BASE || '',
  onChange: () => refresh(),
  onStatus: (t) => {
    $('store').textContent = t;
  },
});

/* ---------- formatting ---------- */
const figHTML = (q) =>
  q.g
    ? `<div class="mx">${q.g.map((c) => `<div>${sv(c)}</div>`).join('')}<div class="q">?</div></div>`
    : q.ref
      ? `<div class="ref${q.vb ? ' wide' : ''}"${q.vb ? ` style="--rw:${Math.round(q.vb * 1.7)}px"` : ''}>${q.vb ? svw(q.ref, q.vb) : sv(q.ref)}</div>`
      : q.seq
        ? `<p class="seq">${q.seq}</p>`
        : '';
const optCls = (q) => 'opts ' + (q.v ? 'vis' : 'txt') + (q.v && q.o.length === 4 ? ' four' : '');
const optsHTML = (q, pick, rev) =>
  q.o
    .map((o, j) => {
      let cl = 'opt';
      if (pick === j) cl += ' on';
      if (rev) {
        if (j === q.a) cl += ' right';
        else if (pick === j) cl += ' wrong';
      }
      return `<button class="${cl}" data-j="${j}" aria-pressed="${pick === j}"${rev ? ' disabled' : ''} aria-label="Option ${L6[j]}"><span class="bl">${L6[j]}</span>${q.v ? sv(o) : `<span>${o}</span>`}</button>`;
    })
    .join('');
const memHTML = (q, end, id) => {
  const left = Math.max(0, end - Date.now());
  return `<div class="memo"><p>Memorize this. It disappears in ${Math.ceil(left / 1000)} seconds.</p><div class="memc">${q.mem}</div><div class="mbar"><i style="animation-duration:${left}ms"></i></div><button class="btn" id="${id}">I’m ready</button></div>`;
};
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fs_ = (t) => (t < 60 ? `${Math.round(t)}s` : fmt(Math.round(t)));
const dshort = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const dlong = (t) => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const pct = (x) => (x && x.t ? Math.round((x.k / x.t) * 100) : 0);
const pts = (d) => `${Math.abs(d)} point${Math.abs(d) === 1 ? '' : 's'}`;
const sgn = (d) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0');
const profile = (r) => {
  const o = {};
  AREAS.forEach((a) => (o[a] = ptsOf(r.cats[a])));
  o.Speed = Number.isFinite(r.speed) ? r.speed : null;
  return o;
};
const full = (r) => AREAS.every((a) => r.cats[a].t > 0);
const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dnum = (k) => {
  const [y, m, d] = (k || dkey()).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};
const reviewable = (r) => Array.isArray(r.metas) && r.metas.length === r.ans.length && r.gv === GV;

function revItem(q, i, y, t, m) {
  const cls = y < 0 ? 'sk' : y === q.a ? 'ok' : 'no';
  const tag = y < 0 ? 'Skipped' : y === q.a ? 'Correct' : 'Missed';
  const show = (j) => (q.v ? `${L6[j]}<span class="mini">${sv(q.o[j])}</span>` : `${L6[j]}. ${q.o[j]}`);
  return (
    `<li class="rv ${cls}"><div class="rvh"><span class="n">${i + 1}</span><span>${q.c}</span><small>${m ? LV[m.l] : ''}${t > 0 ? ` · ${fs_(t)}` : ''}</small><span class="tag">${tag}</span></div>` +
    `<p class="rvp">${q.p}${q.seq ? ` ${q.seq}` : ''}</p>` +
    (q.ref ? `<div class="reff">${q.vb ? svw(q.ref, q.vb) : sv(q.ref)}</div>` : '') +
    (q.mem ? `<div class="memrev">You saw: ${q.mem}</div>` : '') +
    `<div class="rva">${y >= 0 && y !== q.a ? `<span>You: ${show(y)}</span>` : ''}<span>Answer: ${show(q.a)}</span></div><p class="why">${q.w}</p></li>`
  );
}

/* ---------- records ---------- */
const recs = () => store.all();
const byKind = (k) => () => recs().filter((r) => r.kind === k);
const tests = byKind('test');
const drills = byKind('drill');
const dailies = byKind('daily');
const cards = byKind('card');
const stats = () => recs().find((r) => r.kind === 'stats') || { id: 'stats', kind: 'stats', mastered: 0 };
const dueCards = () =>
  cards()
    .filter((c) => c.due <= dnum())
    .sort((a, b) => a.due - b.due || a.at - b.at);
const saveMany = (list) => store.saveMany(list);
const save = (r) => saveMany([r]);

const sel = new Set();
let undoBuf = [];
let toastT = null;
function delMany(ids) {
  const gone = recs().filter((r) => ids.includes(r.id));
  if (!gone.length) return;
  gone.forEach((r) => sel.delete(r.id));
  undoBuf = gone.map((r) => ({ ...r }));
  const t = gone.filter((r) => r.kind === 'test').length;
  const dd = gone.length - t;
  $('tmsg').textContent =
    `Deleted ${[t ? `${t} test${t > 1 ? 's' : ''}` : '', dd ? `${dd} practice session${dd > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ')}.`;
  $('toast').hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    $('toast').hidden = true;
    undoBuf = [];
  }, 8000);
  store.remove(ids);
}
function undoDel() {
  const b = undoBuf;
  undoBuf = [];
  clearTimeout(toastT);
  $('toast').hidden = true;
  saveMany(b);
}
function addCards(metas, ans, qs) {
  const have = new Set(cards().map((c) => c.id));
  const due = dnum() + 1;
  const list = [];
  metas.forEach((m, i) => {
    if (ans[i] === qs[i].a) return;
    const id = 'c' + m.s;
    if (have.has(id)) return;
    have.add(id);
    list.push({ id, kind: 'card', meta: m, box: 1, due, at: Date.now() + i });
  });
  if (list.length) saveMany(list);
  return list.length;
}

/* ---------- state ---------- */
const fresh = () => ({
  scr: 'intro',
  mode: 'test',
  seed: 0,
  order: [],
  metas: [],
  ans: [],
  times: [],
  mseen: [],
  memEnd: 0,
  qAt: -1,
  qStart: 0,
  idx: 0,
  left: LIMIT,
  limit: LIMIT,
  lvl: {},
  res: null,
  resAdded: null,
  ses: null,
  pcat: 'Pattern',
});
let state = fresh();
let tick = null;
let endAt = 0;
let memT = null;
let booted = false;
const HASH = { intro: 'tests', practice: 'practice', progress: 'progress' };
$('exm').innerHTML = [
  ['c', 12],
  ['c', 20],
  ['c', 28],
  ['s', 12],
  ['s', 20],
  ['s', 28],
  ['d', 12],
  ['d', 20],
  ['d', 28],
]
  .map(([t, r], i) => `<div${i === 8 ? ' class="ans"' : ''}>${sv(one(t, 'w', r))}</div>`)
  .join('');

/** Keep the current screen across a page reload (replaces the Artifact live-reload snapshot). */
function persistState() {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

function render() {
  ['intro', 'test', 'done', 'practice', 'progress'].forEach((k) => {
    $(k).hidden = state.scr !== k;
  });
  document.body.dataset.scr = state.scr;
  document
    .querySelectorAll('.tab')
    .forEach((b) => b.classList.toggle('on', b.dataset.go === state.scr || (b.dataset.go === 'intro' && state.scr === 'done')));
  refresh();
}
function refresh() {
  if (!booted) return;
  $('hc').textContent = tests().length || '';
  $('pc').textContent = dueCards().length || '';
  if (state.scr === 'intro') renderIntro();
  if (state.scr === 'test') renderQ();
  if (state.scr === 'done') renderDone();
  if (state.scr === 'practice') renderPractice();
  if (state.scr === 'progress') renderProgress();
  updSel();
  persistState();
}
function nav(s) {
  if (state.scr === 'test') return;
  if (s !== 'progress') sel.clear();
  clearTimeout(memT);
  state.scr = s;
  if (HASH[s] && location.hash !== '#' + HASH[s]) location.hash = HASH[s];
  render();
  window.scrollTo(0, 0);
}

/* ---------- theme ---------- */
const THEMES = ['auto', 'light', 'dark'];
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  $('theme').textContent = `Theme: ${t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'Auto'}`;
}
function cycleTheme() {
  let cur = 'auto';
  try {
    cur = localStorage.getItem(THEME_KEY) || 'auto';
  } catch {
    /* ignore */
  }
  const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore */
  }
  applyTheme(next);
  refresh();
}

/* ---------- intro ---------- */
function renderIntro() {
  const T = tests();
  const l = T[T.length - 1];
  $('ilast').textContent = l ? `Last test: ${l.iq} on ${dshort(l.at)}. Best so far: ${Math.max(...T.map((r) => r.iq))}.` : '';
}

/* ---------- test and daily runs ---------- */
function tq(i) {
  if (!state.metas[i]) {
    const a = state.order[i];
    const l = state.mode === 'daily' ? 2 : state.lvl[a] || 2;
    state.metas[i] = { a, l, s: hsh(state.seed, i, a) };
  }
  return genQ(state.metas[i]);
}
function begin(md) {
  const daily = md === 'daily';
  const seed = daily ? hsh('daily', dkey()) : (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
  const order = withSeed(seed, () => (daily ? shuf(AREAS) : [...Array(PER)].flatMap(() => shuf(AREAS))));
  const lim = daily ? DLIM : LIMIT;
  Object.assign(state, {
    scr: 'test',
    mode: daily ? 'daily' : 'test',
    seed,
    order,
    metas: [],
    ans: Array(order.length).fill(null),
    times: Array(order.length).fill(0),
    mseen: [],
    memEnd: 0,
    qAt: -1,
    qStart: 0,
    idx: 0,
    left: lim,
    limit: lim,
    lvl: {},
    date: daily ? dkey() : null,
  });
  $('cf').hidden = true;
  render();
  startClock();
  window.scrollTo(0, 0);
}
function renderQ() {
  clearTimeout(memT);
  const i = state.idx;
  const n = state.order.length;
  const q = tq(i);
  const m = state.metas[i];
  $('qmode').textContent = state.mode === 'daily' ? 'Daily challenge · ' : '';
  $('qn').textContent = i + 1;
  $('qof').textContent = n;
  $('qc').textContent = `${q.c} · ${LV[m.l]}`;
  $('bub').innerHTML = state.order
    .map(
      (_, j) =>
        `<span class="bb${j < i ? (state.ans[j] != null ? ' f' : ' x') : ''}${j === i ? ' cur' : ''}${j === i && state.ans[j] != null ? ' f' : ''}" aria-hidden="true">${j + 1}</span>`,
    )
    .join('');
  $('secs').innerHTML = AREAS.map((a) => {
    const ix = state.order.map((x, j) => (x === a ? j : -1)).filter((j) => j >= 0);
    return `<li>${a}: <b>${ix.filter((j) => state.ans[j] != null).length}/${ix.length}</b></li>`;
  }).join('');
  $('shint').textContent =
    state.mode === 'daily'
      ? 'Seven questions, one from each area, in five minutes. Each answer is final once you press Next. On a keyboard, 1–6 or A–F picks an answer and Enter moves on.'
      : 'Each answer is final once you press Next, because the next question adapts to how you’re doing. Skipping counts as a miss. On a keyboard, 1–6 or A–F picks an answer and Enter moves on.';
  if (q.mem && state.mseen[i] !== 'done') {
    if (state.mseen[i] !== 'shown') {
      state.mseen[i] = 'shown';
      state.memEnd = Date.now() + q.ms;
    }
    if (Date.now() < state.memEnd) {
      $('qp').textContent = 'Memory question';
      $('qf').innerHTML = memHTML(q, state.memEnd, 'mready');
      $('qo').innerHTML = '';
      $('qnav').hidden = true;
      memT = setTimeout(() => {
        state.mseen[i] = 'done';
        renderQ();
      }, state.memEnd - Date.now());
      return;
    }
    state.mseen[i] = 'done';
  }
  $('qnav').hidden = false;
  if (state.qAt !== i) {
    state.qAt = i;
    state.qStart = Date.now();
  }
  $('qp').textContent = q.p;
  $('qf').innerHTML = figHTML(q);
  $('qo').className = optCls(q);
  $('qo').innerHTML = optsHTML(q, state.ans[i], false);
  $('next').textContent = i === n - 1 ? 'Finish' : state.ans[i] == null ? 'Skip' : 'Next';
  persistState();
}
function pick(j) {
  const q = tq(state.idx);
  if (j >= q.o.length || state.mseen[state.idx] === 'shown') return;
  state.ans[state.idx] = j;
  $('cf').hidden = true;
  renderQ();
}
function stamp() {
  const i = state.idx;
  if (state.qAt === i && state.qStart) state.times[i] = Math.round((Date.now() - state.qStart) / 100) / 10;
}
function nextQ() {
  const i = state.idx;
  const q = tq(i);
  if (q.mem && state.mseen[i] !== 'done') return;
  stamp();
  if (state.mode !== 'daily') {
    const ok = state.ans[i] === q.a;
    const l = state.metas[i].l;
    state.lvl[q.c] = Math.max(1, Math.min(3, l + (ok ? 1 : -1)));
  }
  if (i === state.order.length - 1) return finish(false);
  state.idx++;
  state.qAt = -1;
  $('cf').hidden = true;
  renderQ();
  window.scrollTo(0, 0);
}
function upd() {
  state.left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  $('tm').textContent = fmt(state.left);
  $('tl').style.width = (state.left / state.limit) * 100 + '%';
  $('clk').classList.toggle('low', state.left <= Math.min(120, state.limit / 5));
  if (state.left <= 0) finish(true);
}
function startClock() {
  clearInterval(tick);
  endAt = Date.now() + state.left * 1000;
  tick = setInterval(upd, 250);
  upd();
}
function handIn() {
  const u = state.ans.filter((a) => a == null).length;
  if (!u) return finish(false);
  $('cft').textContent = `${u} question${u > 1 ? 's are' : ' is'} still unanswered and will count as missed.`;
  $('cf').hidden = false;
}
function finish(out) {
  clearInterval(tick);
  clearTimeout(memT);
  stamp();
  if (!out) state.left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  const n = state.order.length;
  for (let i = 0; i < n; i++) tq(i);
  const ans = state.ans.map((a) => (a == null ? -1 : a));
  const sc = scoreRun(state.metas, ans);
  const used = state.limit - state.left;
  const metas = state.metas.slice();
  const times = state.times.slice();
  if (state.mode === 'daily') {
    const r = {
      id: 'y' + Date.now(),
      kind: 'daily',
      gv: GV,
      date: state.date || dkey(),
      at: Date.now(),
      metas,
      ans,
      times,
      used,
      n: sc.n,
      of: n,
      cats: sc.cats,
    };
    const added = addCards(metas, ans, sc.qs);
    save(r);
    Object.assign(state, { scr: 'practice', ses: { kind: 'dsum', id: r.id, added } });
    render();
    window.scrollTo(0, 0);
    return;
  }
  const r = {
    id: 't' + Date.now(),
    kind: 'test',
    gv: GV,
    at: Date.now(),
    metas,
    ans,
    times,
    used,
    out: !!out,
    n: sc.n,
    of: n,
    iq: sc.iq,
    speed: speedOf(metas, ans, sc.qs, times),
    cats: sc.cats,
  };
  const added = addCards(metas, ans, sc.qs);
  save(r);
  state.res = r;
  state.resAdded = added;
  state.scr = 'done';
  render();
  window.scrollTo(0, 0);
}

/* ---------- results ---------- */
function renderDone() {
  const r = state.res;
  if (!r) return;
  const blank = r.ans.filter((a) => a < 0).length;
  const P = profile(r);
  const prev = tests()
    .filter((x) => x.at < r.at)
    .at(-1);
  $('rwhen').textContent = `· ${dlong(r.at)}`;
  $('riq').textContent = r.iq;
  $('rband').textContent = `${bandOf(r.iq)} · likely ${Math.max(55, r.iq - 8)} to ${Math.min(145, r.iq + 8)}`;
  $('rsum').textContent =
    `${r.n} of ${r.of} correct${blank ? `, ${blank} skipped` : ''}, in ${fmt(r.used)}.${r.out ? ' Time ran out.' : ''}`;
  $('rdl').innerHTML =
    `<span><i class="lgA"></i>This test</span>${prev ? '<span><i class="lgB"></i>Previous test</span>' : ''}<span><i class="lgC"></i>Average, 100</span>`;
  const have = AREAS.filter((a) => P[a] != null);
  const weak = have.slice().sort((a, b) => P[a] - P[b])[0];
  if (!weak || have.every((a) => r.cats[a].k === r.cats[a].t)) {
    $('imph').textContent = 'Every area perfect';
    $('impm').textContent = 'Nothing to fix on this test. Try a practice drill to stay sharp, or take a new test.';
    $('impt').innerHTML = '';
    $('impgo').textContent = 'Go to practice';
    $('impgo').dataset.prac = have[0] || 'Pattern';
  } else {
    const wx = r.cats[weak];
    $('imph').textContent = `Work on next: ${weak.toLowerCase()}`;
    $('impm').textContent = `${TIPS[weak].m} You scored ${P[weak]} here (${wx.k} of ${wx.t} right), your lowest area on this test.`;
    $('impt').innerHTML = TIPS[weak].t
      .slice(0, 3)
      .map((t) => `<li>${t}</li>`)
      .join('');
    $('impgo').textContent = `Practise ${weak.toLowerCase()} (6 questions)`;
    $('impgo').dataset.prac = weak;
  }
  $('rdel').hidden = !recs().some((x) => x.id === r.id);
  $('rsave').textContent =
    store.mode === 'api'
      ? store.isSaved(r.id)
        ? 'This result is saved on the server.'
        : 'Saving this result…'
      : store.mode === 'local'
        ? 'This result is saved in this browser.'
        : 'This result will save as soon as storage connects.';
  if (prev) {
    const pp = profile(prev);
    const ds = AX.filter((a) => P[a] != null && pp[a] != null)
      .map((a) => [a, P[a] - pp[a]])
      .sort((x, y) => y[1] - x[1]);
    const up = ds[0];
    const dn = ds[ds.length - 1];
    $('rcmp').textContent =
      `${r.iq === prev.iq ? 'Same overall score as' : r.iq > prev.iq ? `Up ${pts(r.iq - prev.iq)} from` : `Down ${pts(r.iq - prev.iq)} from`} your previous test on ${dshort(prev.at)}.` +
      (up && up[1] > 0 ? ` Biggest gain: ${up[0].toLowerCase()} (${sgn(up[1])}).` : '') +
      (dn && dn[1] < 0 ? ` Biggest drop: ${dn[0].toLowerCase()} (${sgn(dn[1])}).` : '');
  } else $('rcmp').textContent = 'This is your first saved test. Take a few more to see a trend.';
  const miss = reviewable(r) ? r.ans.filter((a, i) => a !== genQ(r.metas[i]).a).length : 0;
  $('rdeck').textContent =
    reviewable(r) && state.resAdded != null
      ? state.resAdded
        ? `${state.resAdded} missed question${state.resAdded > 1 ? 's' : ''} went into your mistake deck for a retry tomorrow.`
        : 'No new questions for your mistake deck.'
      : miss
        ? `You missed ${miss} question${miss > 1 ? 's' : ''} on this test.`
        : '';
  renderPace(r);
  if (!reviewable(r))
    $('rev').innerHTML =
      '<li class="rv"><p class="why">The questions from this older test can’t be shown, but its scores are kept in your progress.</p></li>';
  else $('rev').innerHTML = r.metas.map((m, i) => revItem(genQ(m), i, r.ans[i], r.times ? r.times[i] : 0, m)).join('');
  requestAnimationFrame(() => {
    drawCurve($('cs'), r.iq);
    drawRes();
  });
}
function renderPace(r) {
  if (!reviewable(r) || !r.times) {
    $('paceb').hidden = true;
    return;
  }
  $('paceb').hidden = false;
  const qs = r.metas.map(genQ);
  const ix = qs.map((q, i) => i);
  const ans = ix.filter((i) => r.ans[i] >= 0 && r.times[i] > 0);
  const ok = (i) => r.ans[i] === qs[i].a;
  const avg = ans.length ? ans.reduce((s, i) => s + r.times[i], 0) / ans.length : 0;
  $('pcm').textContent = ans.length
    ? `You spent an average of ${fs_(avg)} on each question you answered.` +
      (r.speed != null
        ? ` Your speed score is ${r.speed}: ${r.speed >= 110 ? 'quicker than usual on the questions you got right' : r.speed <= 90 ? 'slower than usual on the questions you got right' : 'about the usual pace on the questions you got right'}.`
        : ' You need at least three correct answers for a speed score.')
    : 'No answers to time on this test.';
  const quick = ans.filter((i) => r.times[i] < 0.5 * expT(r.metas[i]));
  const rest = ans.filter((i) => !quick.includes(i));
  const qa = quick.filter(ok).length;
  const ra = rest.filter(ok).length;
  const qp = quick.length ? Math.round((qa / quick.length) * 100) : 0;
  const rp = rest.length ? Math.round((ra / rest.length) * 100) : 0;
  $('pcr').textContent =
    quick.length >= 3
      ? `Quick answers, under half the usual time: ${qa} of ${quick.length} right (${qp}%). Your other answers: ${ra} of ${rest.length} (${rp}%). ` +
        (qp < rp - 15
          ? 'Rushing seems to cost you. Slow down on questions that look easy.'
          : 'Your quick answers are about as accurate as the rest, so speed isn’t costing you.')
      : 'You rarely rushed: almost every answer took at least half the usual time.';
  const rows = AREAS.map((a) => {
    const xs = ans.filter((i) => qs[i].c === a);
    if (!xs.length) return null;
    const t = xs.reduce((s, i) => s + r.times[i], 0) / xs.length;
    const u = xs.reduce((s, i) => s + expT(r.metas[i]), 0) / xs.length;
    return [a, t, u];
  }).filter(Boolean);
  const mx = Math.max(1, ...rows.map((x) => Math.max(x[1], x[2])));
  $('pcat').innerHTML = rows
    .map(
      ([a, t, u]) =>
        `<div class="cat"><span>${a}</span><div class="tr"><i style="width:${(t / mx) * 100}%"></i><u style="left:${(u / mx) * 100}%"></u></div><b>${fs_(t)} · usual ${fs_(u)}</b></div>`,
    )
    .join('');
  const slow = ix
    .filter((i) => r.times[i] > 0)
    .sort((a, b) => r.times[b] - r.times[a])
    .slice(0, 3);
  $('slow').innerHTML =
    slow
      .map(
        (i) =>
          `<li><span class="n">${i + 1}</span><span><b>${qs[i].c}</b> · ${fs_(r.times[i])} · ${r.ans[i] < 0 ? 'skipped' : ok(i) ? 'right' : 'missed'}</span><small>${qs[i].seq ? `${qs[i].p} ${qs[i].seq}` : qs[i].p}</small></li>`,
      )
      .join('') || '<li><small>No timed answers.</small></li>';
}
function drawRes() {
  if (state.scr !== 'done' || !state.res) return;
  const r = state.res;
  const prev = tests()
    .filter((x) => x.at < r.at)
    .at(-1);
  drawRadar($('rd'), AX, profile(r), prev ? profile(prev) : null, 'var(--tint)');
}

/* ---------- practice ---------- */
function catAcc() {
  const o = {};
  AREAS.forEach((c) => (o[c] = { k: 0, t: 0 }));
  recs().forEach((r) => {
    if (r.kind === 'test' || r.kind === 'daily')
      AREAS.forEach((c) => {
        o[c].k += r.cats[c].k;
        o[c].t += r.cats[c].t;
      });
    else if (r.kind === 'drill') {
      o[r.cat].k += r.n;
      o[r.cat].t += r.of;
    }
  });
  return o;
}
function streak() {
  const days = new Set(dailies().map((r) => dnum(r.date)));
  const t = dnum();
  let cur = 0;
  let d = days.has(t) ? t : t - 1;
  while (days.has(d)) {
    cur++;
    d--;
  }
  let best = 0;
  let run = 0;
  [...days]
    .sort((a, b) => a - b)
    .forEach((x, i, a) => {
      run = i && x === a[i - 1] + 1 ? run + 1 : 1;
      best = Math.max(best, run);
    });
  return { cur, best, today: days.has(t), days };
}
const newSes = (kind, extra) =>
  Object.assign(
    { kind, metas: [], picks: [], hints: [], times: [], mseen: [], outs: [], memEnd: 0, qAt: -1, qStart: 0, i: 0, fin: false },
    extra,
  );
function startDrill(c) {
  state.pcat = c;
  state.ses = newSes('drill', { cat: c, n: 6, lvl: 2, seed: (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0 });
}
function startReview() {
  const due = dueCards().slice(0, 10);
  if (!due.length) return;
  state.ses = newSes('review', { cards: due.map((c) => c.id), metas: due.map((c) => c.meta), n: due.length });
}
function sesQ() {
  const s = state.ses;
  if (s.kind === 'drill' && !s.metas[s.i]) s.metas[s.i] = { a: s.cat, l: s.lvl, s: hsh(s.seed, s.i) };
  return genQ(s.metas[s.i]);
}
function tips(a) {
  $('tiph').textContent = `How to get better at ${a.toLowerCase()}`;
  $('tipm').textContent = TIPS[a].m;
  $('tipl').innerHTML = TIPS[a].t.map((t) => `<li>${t}</li>`).join('');
}
function renderPractice() {
  renderPracticeView();
  persistState();
}
function renderPracticeView() {
  clearTimeout(memT);
  const s = state.ses;
  $('hub').hidden = !!s;
  $('dsel').hidden = !!s;
  $('pbox').hidden = !s;
  if (!s) {
    tips(state.pcat);
    renderHub();
    renderDsel();
    return;
  }
  if (s.kind === 'dsum') return renderDsum();
  renderPlayer();
}
function renderHub() {
  const st = streak();
  const done = dailies().find((r) => r.date === dkey());
  const t = dnum();
  $('dyn').innerHTML = `${st.cur}<small>day streak</small>`;
  $('week').innerHTML = [6, 5, 4, 3, 2, 1, 0]
    .map((k) => {
      const d = t - k;
      const wd = 'SMTWTFS'[new Date(d * 864e5).getUTCDay()];
      return `<span><i class="${st.days.has(d) ? 'on' : ''}${k === 0 ? ' td' : ''}"></i>${wd}</span>`;
    })
    .join('');
  $('dyst').textContent = done
    ? `Done today: ${done.n} of ${done.of} right in ${fmt(done.used)}. Come back tomorrow to keep the streak going${st.best > 1 ? `; your best is ${st.best} days` : ''}.`
    : `Seven questions, one from each area, in five minutes. Everyone using this app gets the same set today. ${st.cur ? 'Finish it to keep your streak going.' : 'Finish it to start a streak.'}`;
  $('dygo').textContent = done ? 'See today’s answers' : 'Start today’s challenge';
  const due = dueCards().length;
  const all = cards().length;
  const m = stats().mastered;
  $('dkn').innerHTML = `${due}<small>due now</small>`;
  $('dkst').textContent =
    all || m
      ? `${all} question${all === 1 ? '' : 's'} in your deck, ${m} mastered so far. Get a question right without a hint and it comes back in three days; get it right again and it’s mastered.`
      : 'Every question you miss in a test, drill or daily challenge lands here for a retry the next day. Get it right twice, a few days apart, and it’s mastered.';
  $('dkgo').disabled = !due;
  $('dkgo').textContent = due ? `Review ${Math.min(due, 10)} now` : 'Nothing due today';
}
function renderDsel() {
  const c = state.pcat;
  const acc = catAcc();
  $('ctabs').innerHTML = AREAS.map(
    (x) =>
      `<button class="ct${x === c ? ' on' : ''}" data-cat="${x}" aria-pressed="${x === c}">${x}<small>${acc[x].t ? pct(acc[x]) + '%' : 'no data'}</small></button>`,
  ).join('');
  $('dstart').innerHTML =
    `<div class="dstart"><h2>${c} drill</h2><p>Six ${c.toLowerCase()} questions, generated fresh each time. They start at medium and get harder or easier as you go. Your accuracy so far: ${acc[c].t ? `${pct(acc[c])}% across ${acc[c].t} questions` : 'nothing yet'}.</p><div class="nav"><button class="btn pri" data-drill="1">Start the drill</button></div></div>`;
}
const OUTW = {
  mastered: 'Mastered: it’s out of your deck.',
  up: 'Nice. It comes back once more in three days.',
  hint: 'Right, but with a hint, so it comes back tomorrow.',
  back: 'It comes back tomorrow for another try.',
  gone: '',
};
function renderPlayer() {
  const s = state.ses;
  const box = $('pbox');
  const n = s.n;
  const title = s.kind === 'drill' ? `${s.cat} drill` : 'Mistake deck';
  if (s.fin) {
    const k = s.picks.filter((p, i) => s.metas[i] && p === genQ(s.metas[i]).a).length;
    tips(s.kind === 'drill' ? s.cat : state.pcat);
    const body =
      s.kind === 'review'
        ? `${s.outs.filter((x) => x === 'mastered').length} mastered, ${s.outs.filter((x) => x === 'up').length} moved to a three-day retry, ${s.outs.filter((x) => x === 'back' || x === 'hint').length} back for tomorrow.`
        : `${k === n ? 'A clean sweep.' : k >= 4 ? 'Solid. Another round will lock it in.' : 'Read the tips beside this, then try another round.'} ${s.added ? `${s.added} missed question${s.added > 1 ? 's' : ''} went into your mistake deck.` : ''}`;
    box.innerHTML = `<div class="dstart"><h2>${k} of ${n} correct</h2><p>${body}</p><div class="nav">${s.kind === 'drill' ? '<button class="btn pri" data-drill="1">Another drill</button>' : dueCards().length ? '<button class="btn pri" id="dkmore">Review more</button>' : ''}<button class="btn" data-leave="1">Back to practice</button></div></div>`;
    return;
  }
  const i = s.i;
  const q = sesQ();
  const m = s.metas[i];
  const p = s.picks[i];
  const rev = p != null;
  tips(q.c);
  const pips = [...Array(n)]
    .map(
      (_, j) =>
        `<i class="${s.picks[j] != null && s.metas[j] ? (s.picks[j] === genQ(s.metas[j]).a ? 'y' : 'x') : j === i ? 'c' : ''}"></i>`,
    )
    .join('');
  const head = `<div class="dh"><span>${title} · ${i + 1} of ${n} · ${q.c}, ${LV[m.l].toLowerCase()}</span><span class="pips" aria-hidden="true">${pips}</span><button class="lnk" data-leave="1">Leave</button></div>`;
  const hb = !rev && !s.hints[i] ? '<button class="btn" id="phint">Show a hint</button>' : '';
  const hx = s.hints[i] ? `<div class="hintbox"><b>Hint.</b> ${q.h}</div>` : '';
  if (q.mem && s.mseen[i] !== 'done') {
    if (s.mseen[i] !== 'shown') {
      s.mseen[i] = 'shown';
      s.memEnd = Date.now() + q.ms;
    }
    if (Date.now() < s.memEnd) {
      box.innerHTML = head + memHTML(q, s.memEnd, 'pready') + (hb ? `<div class="nav" style="margin-top:0">${hb}</div>` : '') + hx;
      memT = setTimeout(() => {
        s.mseen[i] = 'done';
        renderPractice();
      }, s.memEnd - Date.now());
      return;
    }
    s.mseen[i] = 'done';
  }
  if (s.qAt !== i) {
    s.qAt = i;
    s.qStart = Date.now();
  }
  const ok = p === q.a;
  box.innerHTML =
    head +
    `<p class="qp">${q.p}</p>${figHTML(q)}<div class="${optCls(q)}" id="popts">${optsHTML(q, p, rev)}</div>` +
    (rev
      ? `<div class="fb ${ok ? 'y' : 'x'}" role="status"><b>${ok ? 'Correct.' : `Not quite. The answer is ${L6[q.a]}.`}</b> ${q.w}${q.mem ? `<div class="memrev">You saw: ${q.mem}</div>` : ''}${s.kind === 'review' && OUTW[s.outs[i]] ? `<p>${OUTW[s.outs[i]]}</p>` : ''}</div>${hx}<div class="nav"><button class="btn pri" id="pnext">${i === n - 1 ? 'See your score' : 'Next question'}</button></div>`
      : `${hx}${hb ? `<div class="nav">${hb}</div>` : ''}`);
  if (rev)
    requestAnimationFrame(() => {
      const b = $('pnext');
      if (b) b.focus({ preventScroll: true });
    });
}
/** Leitner-style review: box 1 -> box 2 (back in 3 days) -> mastered (removed). */
function reviewCard(id, ok, hinted) {
  const c = cards().find((x) => x.id === id);
  if (!c) return 'gone';
  if (ok && !hinted) {
    if (c.box >= 2) {
      store.remove([id]);
      save({ ...stats(), mastered: stats().mastered + 1 });
      return 'mastered';
    }
    save({ ...c, box: 2, due: dnum() + 3 });
    return 'up';
  }
  save({ ...c, box: 1, due: dnum() + 1 });
  return ok ? 'hint' : 'back';
}
function pPick(j) {
  const s = state.ses;
  if (!s || s.fin || s.kind === 'dsum' || s.picks[s.i] != null) return;
  const q = sesQ();
  if (j >= q.o.length || s.mseen[s.i] === 'shown') return;
  s.picks[s.i] = j;
  s.times[s.i] = Math.round((Date.now() - s.qStart) / 100) / 10;
  if (s.kind === 'review') s.outs[s.i] = reviewCard(s.cards[s.i], j === q.a, !!s.hints[s.i]);
  renderPractice();
}
function pNext() {
  const s = state.ses;
  if (!s || s.picks[s.i] == null) return;
  const q = sesQ();
  const ok = s.picks[s.i] === q.a;
  if (s.kind === 'drill') s.lvl = Math.max(1, Math.min(3, s.lvl + (ok && !s.hints[s.i] ? 1 : ok ? 0 : -1)));
  if (s.i < s.n - 1) {
    s.i++;
    s.qAt = -1;
    renderPractice();
    return;
  }
  s.fin = true;
  if (s.kind === 'drill') {
    const qs = s.metas.map(genQ);
    const ans = s.picks.map((x) => (x == null ? -1 : x));
    const k = qs.filter((x, i) => ans[i] === x.a).length;
    s.added = addCards(s.metas, ans, qs);
    save({ id: 'd' + Date.now(), kind: 'drill', cat: s.cat, n: k, of: s.n, at: Date.now() });
  } else renderPractice();
}
function renderDsum() {
  const s = state.ses;
  const r = dailies().find((x) => x.id === s.id);
  tips(state.pcat);
  if (!r) {
    state.ses = null;
    return renderPractice();
  }
  const st = streak();
  const day = new Date(dnum(r.date) * 864e5).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  $('pbox').innerHTML =
    `<div class="dh"><span>Daily challenge · ${day}</span><button class="lnk" data-leave="1">Back to practice</button></div>` +
    `<div class="dstart"><h2>${r.n} of ${r.of} right in ${fmt(r.used)}</h2><p>${st.today && r.date === dkey() ? `Your streak is ${st.cur} day${st.cur > 1 ? 's' : ''}.` : ''} ${s.added ? `${s.added} missed question${s.added > 1 ? 's' : ''} went into your mistake deck for tomorrow.` : ''}</p></div>` +
    (r.metas ? `<ol class="rev">${r.metas.map((m, i) => revItem(genQ(m), i, r.ans[i], r.times ? r.times[i] : 0, m)).join('')}</ol>` : '');
}

/* ---------- progress ---------- */
function renderProgress() {
  const T = tests();
  const D = drills();
  const Y = dailies();
  const any = T.length + D.length + Y.length > 0;
  const st = streak();
  const due = dueCards().length;
  const inDeck = cards().length;
  $('pgsub').textContent =
    store.mode === 'wait' && !any
      ? 'Connecting to your saved history…'
      : `${T.length} test${T.length === 1 ? '' : 's'}, ${D.length} drill${D.length === 1 ? '' : 's'} and ${Y.length} daily challenge${Y.length === 1 ? '' : 's'} saved.`;
  $('pgempty').hidden = any;
  $('pgbody').hidden = !any;
  if (!any) return;
  const k = [];
  if (T.length) {
    const last = T[T.length - 1];
    const prev = T[T.length - 2];
    const first = T[0];
    const best = T.reduce((b, r) => (r.iq > b.iq ? r : b), T[0]);
    k.push(
      [
        'Latest score',
        last.iq,
        prev
          ? last.iq === prev.iq
            ? 'Same as the test before'
            : `${last.iq > prev.iq ? 'Up' : 'Down'} ${pts(last.iq - prev.iq)} on the test before`
          : dshort(last.at),
      ],
      ['Best score', best.iq, dshort(best.at)],
      [
        'Since your first test',
        T.length > 1 ? sgn(last.iq - first.iq) : '–',
        T.length > 1 ? `From ${first.iq} on ${dshort(first.at)}` : 'Take another test to compare',
      ],
    );
  } else k.push(['Tests taken', 0, 'Take a test to chart a score']);
  k.push(
    [
      'Daily streak',
      `${st.cur} day${st.cur === 1 ? '' : 's'}`,
      st.best ? `Best: ${st.best} day${st.best === 1 ? '' : 's'}` : 'Do today’s challenge to start',
    ],
    ['Mistake deck', `${due} due`, `${inDeck} in deck · ${stats().mastered} mastered`],
  );
  $('kpis').innerHTML = k.map(([l, v, s]) => `<div class="kpi"><span>${l}</span><b>${v}</b><small>${s}</small></div>`).join('');
  const F = T.filter(full);
  $('prh').textContent = F.length > 1 ? 'Your ability profile: first test to latest' : 'Your ability profile';
  $('prl').innerHTML = F.length
    ? `<span><i class="lgA"></i>Latest test</span>${F.length > 1 ? '<span><i class="lgB"></i>First test</span>' : ''}<span><i class="lgC"></i>Average, 100</span>`
    : 'Take a test with all seven areas to see your profile.';
  $('trend').innerHTML = AX.map((a) => {
    const v = T.map((r) => profile(r)[a]).filter((x) => x != null);
    if (!v.length) return `<div class="sp"><span>${a}</span><b>–</b><small>No tests with ${a.toLowerCase()} yet</small></div>`;
    const l = v[v.length - 1];
    const y = (x) => (32 - ((x - 55) / 90) * 28).toFixed(1);
    const xs = v.length === 1 ? `0,${y(l)} 100,${y(l)}` : v.map((x, i) => `${((i / (v.length - 1)) * 100).toFixed(1)},${y(x)}`).join(' ');
    return `<div class="sp"><span>${a}</span><b>${l}</b><small>${v.length > 1 ? `${sgn(l - v[0])} since your first · best ${Math.max(...v)}` : 'One test so far'}</small><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="${y(100)}" y2="${y(100)}" stroke="var(--rule)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><polyline points="${xs}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div>`;
  }).join('');
  const acc = catAcc();
  const have = AREAS.filter((c) => acc[c].t);
  const weak = have.sort((x, y) => acc[x].k / acc[x].t - acc[y].k / acc[y].t)[0];
  $('rec').hidden = !weak;
  if (weak)
    $('rec').innerHTML =
      `<p>Weakest area overall: <b>${weak.toLowerCase()}</b>, at ${pct(acc[weak])}% correct across your tests, drills and daily challenges. The dashed line in each chart is the average, 100.</p><button class="btn pri" data-prac="${weak}">Practise ${weak.toLowerCase()}</button>`;
  const TT = T.filter((r) => reviewable(r) && r.times);
  const pace = AREAS.map((a) => {
    let s = 0;
    let u = 0;
    let c = 0;
    TT.forEach((r) =>
      r.metas.forEach((m, i) => {
        if (m.a === a && r.ans[i] >= 0 && r.times[i] > 0) {
          s += r.times[i];
          u += expT(m);
          c++;
        }
      }),
    );
    return c ? [a, s / c, u / c] : null;
  }).filter(Boolean);
  const pmx = Math.max(1, ...pace.map((x) => Math.max(x[1], x[2])));
  let qk = 0;
  let qn = 0;
  let ok2 = 0;
  let on = 0;
  TT.forEach((r) =>
    r.metas.forEach((m, i) => {
      if (r.ans[i] < 0 || !(r.times[i] > 0)) return;
      const good = r.ans[i] === genQ(m).a;
      if (r.times[i] < 0.5 * expT(m)) {
        qn++;
        if (good) qk++;
      } else {
        on++;
        if (good) ok2++;
      }
    }),
  );
  $('pgpace').textContent = TT.length
    ? qn >= 3
      ? `Across your tests, quick answers (under half the usual time) were right ${Math.round((qk / qn) * 100)}% of the time, against ${on ? Math.round((ok2 / on) * 100) : 0}% for the rest. The black tick on each bar is the usual time.`
      : 'The black tick on each bar is the usual time for questions at your level.'
    : 'Take a test to see how long you spend on each area.';
  $('pgpc').innerHTML = pace
    .map(
      ([a, t, u]) =>
        `<div class="cat"><span>${a}</span><div class="tr"><i style="width:${(t / pmx) * 100}%"></i><u style="left:${(u / pmx) * 100}%"></u></div><b>${fs_(t)} · usual ${fs_(u)}</b></div>`,
    )
    .join('');
  $('drs').innerHTML = AREAS.map((c) => {
    const ds = D.filter((r) => r.cat === c);
    const kk = ds.reduce((s, r) => s + r.n, 0);
    const t = ds.reduce((s, r) => s + r.of, 0);
    return `<div class="cat"><span>${c}</span><div class="tr"><i style="width:${t ? (kk / t) * 100 : 0}%"></i></div><b>${ds.length ? `${ds.length} drill${ds.length > 1 ? 's' : ''} · ${Math.round((kk / t) * 100)}%` : 'no drills yet'}</b></div>`;
  }).join('');
  const PS = D.concat(Y).sort((a, b) => b.at - a.at);
  $('dhist').hidden = !PS.length;
  $('dsum').textContent = `Practice history (${PS.length})`;
  $('dtb').innerHTML = PS.map(
    (r) =>
      `<tr><td class="ckc" data-l="Select"><label><input type="checkbox" class="ck" data-sel="${esc(r.id)}"${sel.has(r.id) ? ' checked' : ''} aria-label="Select the ${r.kind === 'daily' ? 'daily challenge' : r.cat.toLowerCase() + ' drill'} from ${dlong(r.at)}"></label></td><td data-l="Date">${dlong(r.at)}</td><td data-l="Type">${r.kind === 'daily' ? 'Daily challenge' : `Drill · ${r.cat}`}</td><td data-l="Score" class="num">${r.n} / ${r.of}</td><td class="act" data-l="">${r.kind === 'daily' && r.metas ? `<button class="lnk" data-dview="${esc(r.id)}">Review</button>` : ''}<button class="lnk" data-del="${esc(r.id)}">Delete</button></td></tr>`,
  ).join('');
  const L = ['Date', 'Score', 'Correct', ...AX, 'Time'];
  $('htb').innerHTML =
    T.slice()
      .reverse()
      .map((r) => {
        const p = profile(r);
        const v = [dlong(r.at), `<b>${r.iq}</b>`, `${r.n} / ${r.of}`, ...AX.map((a) => (p[a] == null ? '–' : p[a])), fmt(r.used)];
        return `<tr><td class="ckc" data-l="Select"><label><input type="checkbox" class="ck" data-sel="${esc(r.id)}"${sel.has(r.id) ? ' checked' : ''} aria-label="Select the test from ${dlong(r.at)}"></label></td>${v.map((x, i) => `<td data-l="${L[i]}"${i ? ' class="num"' : ''}>${x}</td>`).join('')}<td class="act" data-l=""><button class="lnk" data-view="${esc(r.id)}">Review</button><button class="lnk" data-del="${esc(r.id)}">Delete</button></td></tr>`;
      })
      .join('') || '<tr><td colspan="14">No tests yet.</td></tr>';
  requestAnimationFrame(() => {
    if (state.scr !== 'progress') return;
    drawScore($('ss'), tests(), dshort);
    const F2 = tests().filter(full);
    if (F2.length) drawRadar($('pr'), AX, profile(F2[F2.length - 1]), F2.length > 1 ? profile(F2[0]) : null, 'var(--bg)');
    else $('pr').innerHTML = '';
  });
}
function updSel() {
  const ids = new Set(recs().map((r) => r.id));
  [...sel].forEach((i) => {
    if (!ids.has(i)) sel.delete(i);
  });
  const on = state.scr === 'progress' && sel.size > 0;
  $('selbar').hidden = !on;
  document.body.classList.toggle('hasbar', on);
  $('selc').textContent = `${sel.size} selected`;
  [
    ['ckall', tests()],
    ['ckalld', drills().concat(dailies())],
  ].forEach(([id, list]) => {
    const b = $(id);
    const k = list.filter((r) => sel.has(r.id)).length;
    b.checked = list.length > 0 && k === list.length;
    b.indeterminate = k > 0 && k < list.length;
    b.disabled = !list.length;
  });
}
function redrawCharts() {
  if (state.scr === 'done' && state.res) {
    drawCurve($('cs'), state.res.iq);
    drawRes();
  }
  if (state.scr === 'progress') {
    drawScore($('ss'), tests(), dshort);
    const F = tests().filter(full);
    if (F.length) drawRadar($('pr'), AX, profile(F[F.length - 1]), F.length > 1 ? profile(F[0]) : null, 'var(--bg)');
  }
}
if (typeof ResizeObserver === 'function') {
  const obs = new ResizeObserver(redrawCharts);
  ['cs', 'rd', 'ss', 'pr'].forEach((id) => obs.observe($(id)));
}

/* ---------- events ---------- */
$('go').addEventListener('click', () => begin('test'));
$('theme').addEventListener('click', cycleTheme);
$('torev').addEventListener('click', () => $('revh').scrollIntoView({ behavior: 'smooth' }));
$('qo').addEventListener('click', (e) => {
  const b = e.target.closest('.opt');
  if (b) pick(+b.dataset.j);
});
$('next').addEventListener('click', nextQ);
$('handin').addEventListener('click', handIn);
$('cfy').addEventListener('click', () => finish(false));
$('cfn').addEventListener('click', () => {
  $('cf').hidden = true;
});
$('qf').addEventListener('click', (e) => {
  if (e.target.id === 'mready') {
    state.mseen[state.idx] = 'done';
    renderQ();
  }
});
$('dygo').addEventListener('click', () => {
  const done = dailies().find((r) => r.date === dkey());
  if (done) {
    state.ses = { kind: 'dsum', id: done.id };
    renderPractice();
    window.scrollTo(0, 0);
  } else begin('daily');
});
$('dkgo').addEventListener('click', () => {
  startReview();
  renderPractice();
  window.scrollTo(0, 0);
});
$('pbox').addEventListener('click', (e) => {
  const t = e.target;
  const s = state.ses;
  if (!s) return;
  const o = t.closest('.opt');
  if (o) {
    pPick(+o.dataset.j);
    return;
  }
  if (t.closest('#pnext')) return pNext();
  if (t.closest('#phint')) {
    s.hints[s.i] = true;
    return renderPractice();
  }
  if (t.closest('#pready')) {
    s.mseen[s.i] = 'done';
    return renderPractice();
  }
  if (t.closest('#dkmore')) {
    startReview();
    return renderPractice();
  }
});
$('rdel').addEventListener('click', () => {
  if (!state.res) return;
  const id = state.res.id;
  state.res = null;
  state.scr = 'intro';
  nav('progress');
  delMany([id]);
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.sel) {
    if (t.checked) sel.add(t.dataset.sel);
    else sel.delete(t.dataset.sel);
    updSel();
    return;
  }
  if (t.id === 'ckall' || t.id === 'ckalld') {
    (t.id === 'ckall' ? tests() : drills().concat(dailies())).forEach((r) => (t.checked ? sel.add(r.id) : sel.delete(r.id)));
    renderProgress();
    updSel();
  }
});
$('seldel').addEventListener('click', () => delMany([...sel]));
$('selclr').addEventListener('click', () => {
  sel.clear();
  renderProgress();
  updSel();
});
$('undo').addEventListener('click', undoDel);
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go],[data-prac],[data-cat],[data-drill],[data-view],[data-dview],[data-del],[data-leave]');
  if (!t) return;
  if (t.dataset.go) return nav(t.dataset.go);
  if (t.dataset.prac) {
    startDrill(t.dataset.prac);
    return nav('practice');
  }
  if (t.dataset.cat) {
    state.pcat = t.dataset.cat;
    return renderPractice();
  }
  if (t.dataset.drill) {
    startDrill((state.ses && state.ses.cat) || state.pcat);
    renderPractice();
    return window.scrollTo(0, 0);
  }
  if (t.dataset.leave) {
    state.ses = null;
    renderPractice();
    return window.scrollTo(0, 0);
  }
  if (t.dataset.view) {
    const r = tests().find((x) => x.id === t.dataset.view);
    if (r) {
      state.res = r;
      state.resAdded = null;
      state.scr = 'done';
      render();
      window.scrollTo(0, 0);
    }
    return;
  }
  if (t.dataset.dview) {
    state.ses = { kind: 'dsum', id: t.dataset.dview };
    return nav('practice');
  }
  if (t.dataset.del) delMany([t.dataset.del]);
});
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  const n = Math.max('123456'.indexOf(k), 'abcdef'.indexOf(k));
  if (state.scr === 'test') {
    if (n >= 0) pick(n);
    else if (e.key === 'Enter' && !e.target.closest('button')) {
      e.preventDefault();
      nextQ();
    }
  } else if (state.scr === 'practice' && state.ses && !state.ses.fin && state.ses.kind !== 'dsum') {
    if (n >= 0) pPick(n);
    else if (e.key === 'ArrowRight') pNext();
  }
});
addEventListener('hashchange', () => {
  if (state.scr === 'test') return;
  const h = location.hash.slice(1);
  const s = Object.keys(HASH).find((x) => HASH[x] === h);
  if (s && s !== state.scr) {
    state.scr = s;
    render();
  }
});
addEventListener('beforeunload', (e) => {
  if (state.scr === 'test') {
    e.preventDefault();
    e.returnValue = '';
  }
});

/* ---------- start-up ---------- */
function restore(d) {
  d = d && typeof d === 'object' ? d : {};
  state = Object.assign(fresh(), d);
  if (
    state.scr === 'test' &&
    !(Array.isArray(d.order) && d.order.length && d.order.every((a) => AREAS.includes(a)) && Array.isArray(d.metas))
  )
    state.scr = 'intro';
  if (state.scr === 'test') {
    const n = state.order.length;
    if (!Array.isArray(state.ans) || state.ans.length !== n) state.ans = Array(n).fill(null);
    if (!Array.isArray(state.times) || state.times.length !== n) state.times = Array(n).fill(0);
    state.metas = state.metas.filter(okMeta);
    if (state.metas.length < state.idx) state.scr = 'intro';
    if (!Array.isArray(state.mseen)) state.mseen = [];
    if (!state.lvl || typeof state.lvl !== 'object') state.lvl = {};
    state.left = Math.max(1, Math.min(+state.left || 1, +state.limit || LIMIT));
    state.qAt = -1;
  }
  state.res = state.res ? okRec(state.res) : null;
  if (state.scr === 'done' && !state.res) state.scr = 'intro';
  if (!AREAS.includes(state.pcat)) state.pcat = 'Pattern';
  const s = state.ses;
  const okSes =
    s &&
    (s.kind === 'dsum' ||
      (((s.kind === 'drill' && AREAS.includes(s.cat)) || s.kind === 'review') &&
        Array.isArray(s.metas) &&
        s.metas.every(okMeta) &&
        Array.isArray(s.picks)));
  if (!okSes) state.ses = null;
  if (state.ses && state.ses.kind !== 'dsum') {
    state.ses.qAt = -1;
    ['hints', 'times', 'mseen', 'outs'].forEach((k) => {
      if (!Array.isArray(state.ses[k])) state.ses[k] = [];
    });
  }
  if (state.scr !== 'test' && state.scr !== 'done') {
    const h = location.hash.slice(1);
    const x = Object.keys(HASH).find((y) => HASH[y] === h);
    if (x) state.scr = x;
  }
}

let saved = {};
try {
  saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}');
} catch {
  saved = {};
}
let theme = 'auto';
try {
  theme = localStorage.getItem(THEME_KEY) || 'auto';
} catch {
  /* ignore */
}
applyTheme(theme);
restore(saved);
booted = true;
render();
if (state.scr === 'test') startClock();
store.init();
