import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '/Users/jiangzongkang/orca/workspaces/mk-sci-figure/skate/node_modules/@playwright/test/index.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const suitesPath = join(repoRoot, 'data', 'suites.json');
const outPdfPath = join(
  __dirname,
  'OpenSciFig-Benchmark-v1.0-Technical-Report.pdf'
);

const data = JSON.parse(readFileSync(suitesPath, 'utf8'));

function imgDataUri(relPath) {
  const full = join(repoRoot, relPath);
  if (!existsSync(full)) {
    throw new Error(`Missing benchmark image: ${full}`);
  }
  const b64 = readFileSync(full).toString('base64');
  return `data:image/webp;base64,${b64}`;
}

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function verdictPill(v) {
  const map = {
    pass: ['PASS', 'v-pass'],
    partial: ['PARTIAL', 'v-partial'],
    fail: ['FAIL', 'v-fail'],
    na: ['N/A', 'v-na'],
  };
  const [label, cls] = map[v] ?? [String(v).toUpperCase(), 'v-na'];
  return `<span class="vpill ${cls}">${label}</span>`;
}

const byId = Object.fromEntries(data.suites.map((s) => [s.id, s]));
const acc = byId['figure-accuracy'];
const ed = byId['figure-editing'];
const fc = byId['methods-to-flowchart'];
const ex = byId['export-quality'];

const totals = data.suites.reduce(
  (accTot, s) => ({
    cases: accTot.cases + s.caseCount,
    images:
      accTot.images +
      s.cases.reduce((n, c) => n + (c.imagePaths?.length ?? 0), 0),
    pass: accTot.pass + s.verdictCounts.pass,
    partial: accTot.partial + s.verdictCounts.partial,
    fail: accTot.fail + s.verdictCounts.fail,
    na: accTot.na + s.verdictCounts.na,
  }),
  { cases: 0, images: 0, pass: 0, partial: 0, fail: 0, na: 0 }
);

const totalChecks = totals.pass + totals.partial + totals.fail + totals.na;

const suiteOverviewRows = data.suites
  .map((s) => {
    const imgs = s.cases.reduce((n, c) => n + (c.imagePaths?.length ?? 0), 0);
    return `<tr>
      <td><strong>${esc(s.name)}</strong><br/><span class="mono muted">${esc(s.id)}</span></td>
      <td class="num">${s.caseCount}</td>
      <td class="num">${imgs}</td>
      <td class="num">${s.verdictCounts.pass}</td>
      <td class="num">${s.verdictCounts.partial}</td>
      <td class="num">${s.verdictCounts.fail}</td>
      <td class="num">${s.verdictCounts.na}</td>
    </tr>`;
  })
  .join('\n');

const refAlignRows = data.references
  .map(
    (r) => `<tr>
      <td><strong>${esc(r.name)}</strong><br/><span class="mono muted">${esc(r.url.replace('https://arxiv.org/abs/', 'arXiv:'))}</span></td>
      <td>${esc(r.note)}</td>
    </tr>`
  )
  .join('\n');

function caseFact(c, label) {
  const f = (c.facts ?? []).find((x) =>
    x.label.toLowerCase().includes(label.toLowerCase())
  );
  return f ? f.value : '—';
}

const accRows = acc.cases
  .map((c) => {
    const checksHtml = c.checks
      .map(
        (ch) =>
          `<div class="check-line">${verdictPill(ch.verdict)} <strong>${esc(ch.dimension)}:</strong> ${esc(ch.note)}</div>`
      )
      .join('');
    const noteHtml = (c.notes ?? [])
      .map((n) => `<div class="subnote">${esc(n)}</div>`)
      .join('');
    return `<tr>
      <td class="nowrap"><strong>${esc(c.id)}</strong><br/><span class="muted">${esc(caseFact(c, 'median time'))}</span></td>
      <td><strong>${esc(c.name)}</strong>${noteHtml}</td>
      <td>${checksHtml}</td>
    </tr>`;
  })
  .join('\n');

const edRows = ed.results.rows
  .map((r) => {
    const c = ed.cases.find((x) => x.id === r.measure);
    const checks = (c?.checks ?? [])
      .map((ch) => `${ch.dimension}: ${verdictPill(ch.verdict)}`)
      .join(' ');
    const note = (c?.checks ?? [])
      .filter((ch) => ch.verdict !== 'pass')
      .map((ch) => `<div class="subnote">${esc(ch.note)}</div>`)
      .join('');
    return `<tr>
      <td class="nowrap"><strong>${esc(r.measure)}</strong></td>
      <td>${esc(r.values[0])}${note}</td>
      <td class="nowrap">${esc(r.values[1])}</td>
      <td>${esc(r.values[2])}</td>
      <td class="nowrap">${esc(r.values[3])}</td>
      <td class="checks-compact">${checks}</td>
    </tr>`;
  })
  .join('\n');

const fcDimRows = fc.results.rows
  .map(
    (r) => `<tr>
      <td><strong>${esc(r.measure)}</strong></td>
      <td class="num">${esc(r.values[0])}</td>
      <td class="num">${esc(r.values[1])}</td>
      <td class="num">${esc(r.values[2])}</td>
    </tr>`
  )
  .join('\n');

const fcCaseRows = fc.cases
  .map((c) => {
    const map = Object.fromEntries(c.checks.map((ch) => [ch.dimension, ch]));
    const issueNotes = c.checks
      .filter((ch) => ch.verdict !== 'pass')
      .map((ch) => `<div><strong>${esc(ch.dimension)}:</strong> ${esc(ch.note)}</div>`)
      .join('');
    return `<tr>
      <td class="nowrap"><strong>${esc(c.id)}</strong><br/><span class="muted">${esc(caseFact(c, 'time'))}</span></td>
      <td><strong>${esc(c.name)}</strong>${issueNotes ? `<div class="subnote">${issueNotes}</div>` : '<div class="subnote">All 5 dimensions passed.</div>'}</td>
      <td class="center">${verdictPill(map.coverage.verdict)}</td>
      <td class="center">${verdictPill(map.structure.verdict)}</td>
      <td class="center">${verdictPill(map.numbers.verdict)}</td>
      <td class="center">${verdictPill(map.invention.verdict)}</td>
      <td class="center">${verdictPill(map.language.verdict)}</td>
    </tr>`;
  })
  .join('\n');

const exRows = ex.results.rows
  .map(
    (r) => `<tr>
      <td><strong>${esc(r.measure)}</strong></td>
      <td class="nowrap">${esc(r.values[0])}</td>
      <td>${esc(r.values[1])}</td>
    </tr>`
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>OpenSciFig Benchmark v1.0 Technical Report</title>
<style>
  @page {
    size: A4 portrait;
    margin: 16mm 15mm 16mm 15mm;
  }

  * {
    box-sizing: border-box;
  }

  html, body {
    margin: 0;
    padding: 0;
    color: #1e293b;
    background: #ffffff;
    font-family: Georgia, "Times New Roman", Times, serif;
    font-size: 9.2pt;
    line-height: 1.42;
  }

  .table-block {
    break-inside: avoid;
    page-break-inside: avoid;
    margin: 7px 0 9px 0;
  }

  .header-band {
    border-top: 3px solid #0f172a;
    padding-top: 14px;
    margin-bottom: 14px;
  }

  .doc-type {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #0f766e;
    margin-bottom: 6px;
  }

  h1.paper-title {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 16.5pt;
    line-height: 1.24;
    font-weight: 700;
    color: #0f172a;
    margin: 0 0 10px 0;
  }

  .authors {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 9.5pt;
    font-weight: 600;
    color: #1e293b;
    margin: 0 0 3px 0;
  }

  .affil {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 8.3pt;
    color: #475569;
    margin: 0 0 8px 0;
  }

  .meta-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 7.4pt;
    color: #334155;
    border-top: 1px solid #cbd5e1;
    border-bottom: 1px solid #cbd5e1;
    padding: 6px 0;
    margin-top: 8px;
  }

  .abstract-box {
    background: #f8fafc;
    border-left: 3px solid #0f766e;
    padding: 10px 13px;
    margin: 12px 0 14px 0;
    break-inside: avoid;
  }

  .abstract-title {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 8.2pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #0f172a;
    margin-bottom: 4px;
  }

  .abstract-box p {
    margin: 0;
    font-size: 9.2pt;
    line-height: 1.44;
  }

  .disclosure {
    border: 1px solid #d97706;
    background: #fffbeb;
    border-radius: 3px;
    padding: 8px 11px;
    margin: 10px 0 12px 0;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 8.2pt;
    line-height: 1.4;
    color: #78350f;
    break-inside: avoid;
  }

  .disclosure strong {
    color: #92400e;
  }

  h2 {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 11.2pt;
    font-weight: 700;
    color: #0f172a;
    margin: 13px 0 5px 0;
    padding-bottom: 3px;
    border-bottom: 1px solid #cbd5e1;
    break-after: avoid;
    page-break-after: avoid;
  }

  h3 {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 9.6pt;
    font-weight: 700;
    color: #334155;
    margin: 11px 0 4px 0;
    break-after: avoid;
    page-break-after: avoid;
  }

  p {
    margin: 0 0 7px 0;
    text-align: justify;
    hyphens: auto;
  }

  ul, ol {
    margin: 4px 0 8px 0;
    padding-left: 18px;
  }

  li {
    margin-bottom: 3px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 4px 0;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 7.7pt;
    line-height: 1.32;
    break-inside: avoid;
  }

  thead {
    display: table-header-group;
  }

  tr {
    break-inside: avoid;
  }

  th {
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
    text-align: left;
    padding: 4px 5.5px;
    border-top: 1.5px solid #0f172a;
    border-bottom: 1px solid #64748b;
  }

  td {
    padding: 3.8px 5.5px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
  }

  tr.total-row td {
    border-top: 1px solid #0f172a;
    border-bottom: 1.5px solid #0f172a;
    background: #f8fafc;
    font-weight: 700;
  }

  td.num, th.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  td.center, th.center {
    text-align: center;
  }

  .nowrap {
    white-space: nowrap;
  }

  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 7.4pt;
  }

  .muted {
    color: #64748b;
  }

  .subnote {
    font-size: 7.4pt;
    color: #475569;
    margin-top: 2px;
    line-height: 1.3;
  }

  .check-line {
    margin-bottom: 2px;
  }

  .checks-compact {
    font-size: 7.3pt;
    line-height: 1.5;
  }

  .vpill {
    display: inline-block;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 6.5pt;
    font-weight: 700;
    padding: 1px 4px;
    border-radius: 2px;
    letter-spacing: 0.03em;
    vertical-align: baseline;
  }

  .v-pass {
    background: #dcfce7;
    color: #166534;
    border: 0.5px solid #86efac;
  }

  .v-partial {
    background: #fef3c7;
    color: #92400e;
    border: 0.5px solid #fcd34d;
  }

  .v-fail {
    background: #fee2e2;
    color: #991b1b;
    border: 0.5px solid #fca5a5;
  }

  .v-na {
    background: #f1f5f9;
    color: #475569;
    border: 0.5px solid #cbd5e1;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin: 9px 0 11px 0;
    break-inside: avoid;
  }

  .kpi {
    border: 1px solid #cbd5e1;
    border-radius: 3px;
    padding: 7px 9px;
    background: #f8fafc;
  }

  .kpi-val {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 11pt;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.15;
    white-space: nowrap;
  }

  .kpi-lbl {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 7.2pt;
    color: #475569;
    margin-top: 2px;
  }

  figure {
    margin: 10px 0 12px 0;
    padding: 8px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    border-radius: 3px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .fig-row-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    align-items: start;
  }

  .fig-row-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 0.92fr;
    gap: 7px;
    align-items: start;
  }

  .fig-row-fc {
    display: grid;
    grid-template-columns: 0.85fr 1.15fr;
    gap: 10px;
    align-items: start;
  }

  .fig-panel {
    text-align: center;
  }

  .fig-panel img {
    display: block;
    width: 100%;
    height: auto;
    border: 0.75px solid #e2e8f0;
    background: #ffffff;
  }

  .fig-panel-fc img {
    max-height: 108mm;
    width: auto;
    max-width: 100%;
    margin: 0 auto;
    display: block;
    border: 0.75px solid #e2e8f0;
  }

  .panel-cap {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 7.1pt;
    color: #475569;
    margin-top: 4px;
    text-align: left;
    line-height: 1.3;
  }

  figcaption {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 7.7pt;
    line-height: 1.38;
    color: #334155;
    margin-top: 7px;
    padding-top: 6px;
    border-top: 0.75px solid #e2e8f0;
    text-align: left;
  }

  a {
    color: #0f766e;
    text-decoration: none;
  }

  .refs {
    font-size: 8.2pt;
    line-height: 1.4;
    padding-left: 18px;
  }

  .refs li {
    margin-bottom: 4px;
  }

  .table-note {
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    font-size: 7.2pt;
    color: #475569;
    margin-top: 2px;
    margin-bottom: 0;
  }

  .page-break {
    page-break-before: always;
    break-before: page;
  }

  .artifact-table td:first-child {
    width: 28%;
    font-weight: 600;
  }
</style>
</head>
<body>

<div class="header-band">
  <div class="doc-type">OpenSciFig Technical Report &middot; Preprint v1.0</div>
  <h1 class="paper-title">OpenSciFig Benchmark v1.0: Evaluating Scientific Illustration Accuracy, Iterative Editing, Methods-to-Flowchart Conversion, and Vector Export Quality</h1>
  <div class="authors">OpenSciFig</div>
  <div class="affil">Open Scientific Figure Evaluation Initiative &middot; Backed by SciDraw AI (<a href="https://scidrawai.com">https://scidrawai.com</a>) &middot; Contact: <span class="mono">hello@scidrawai.com</span></div>
  <div class="meta-row">
    <span><strong>Report Date:</strong> December 19, 2026</span>
    <span><strong>Data Snapshot:</strong> 2026-12-17</span>
    <span><strong>Dataset DOI:</strong> 10.5281/zenodo.25404782</span>
    <span><strong>License:</strong> CC-BY-4.0</span>
    <span><strong>Schema:</strong> v1.0.0</span>
  </div>
</div>

<div class="abstract-box">
  <div class="abstract-title">Abstract</div>
  <p>We publish <strong>OpenSciFig Benchmark v1.0</strong>, an open, reproducible evaluation suite documenting the behavior of SciDraw AI (<span class="mono">scidrawai.com</span>) across four core scientific-figure workflows: (1) scientific illustration accuracy, (2) iterative figure editing with pixel-difference auditing, (3) methods-paragraph-to-flowchart conversion into native canvas objects, and (4) file-level vector and raster export verification. The release comprises <strong>${totals.cases} stable-ID test cases</strong>, <strong>${totals.images} unedited output image references</strong>, and <strong>${totalChecks} dimension checks</strong> aligned with five published benchmarks (SciFlow-Bench, FEPBench, ScImage, SridBench, and GenFig1). Across all suites, <strong>${totals.pass} checks pass</strong>, <strong>${totals.partial} receive partial verdicts</strong>, and <strong>${totals.fail} fails</strong>. In illustration accuracy (18 images, 6 prompts &times; 3 runs), all 27 of 27 inhibitions were rendered as T-bars, 44 of 45 coronary heart labels targeted the correct anatomical structure (one misdirected leader line in run 3), and a deliberately false lithium-ion charging premise was corrected in 3 of 3 runs. In five chained pathway edits, chat edits altered 0.015%&ndash;1.11% of pixels (40/255 channel threshold) while box-scoped Region Redraw changed 0 pixels outside the box at &ge;12/255 on the lossless PNG replacement case. In methods-to-flowchart conversion (8 cases), numeric fidelity, non-invention, and language preservation each passed 8/8, whereas branch/loop structure passed 3/8 with one critical failure (an animal study control group shown receiving LPS). Export inspection of the CONSORT flowchart confirmed 600 DPI RGB TIFF output and 100% live, editable text with zero embedded raster images in both SVG and PPTX. All raw inputs, unedited outputs, error annotations, and downloadable SVG/PPTX artifacts are archived publicly under CC-BY-4.0.</p>
</div>

<div class="disclosure">
  <strong>Vendor Disclosure &amp; Disambiguation:</strong> We evaluate our own product, SciDraw AI (<span class="mono">scidrawai.com</span>). Treat these results as a <em>vendor&rsquo;s published evaluation with full raw artifacts</em>, not an independent third-party audit. Scoring was conducted by our team with assistance from Claude against source text or established scientific consensus; it is neither blind nor yet reviewed by an external domain expert. SciDraw AI (<span class="mono">scidrawai.com</span>) is <strong>not affiliated</strong> with <span class="mono">sci-draw.com</span>, <span class="mono">scidraw.io</span>, or <span class="mono">scidraw.org</span>.
</div>

<div class="kpi-grid">
  <div class="kpi"><div class="kpi-val">${data.suites.length} Suites / ${totals.cases} Cases</div><div class="kpi-lbl">Stable IDs (ACC, ED, FC, EX)</div></div>
  <div class="kpi"><div class="kpi-val">${totals.images} Images</div><div class="kpi-lbl">Unedited WebP outputs, no retries</div></div>
  <div class="kpi"><div class="kpi-val">${totals.pass} / ${totals.partial} / ${totals.fail}</div><div class="kpi-lbl">Pass / Partial / Fail (${totalChecks} checks)</div></div>
  <div class="kpi"><div class="kpi-val">CC-BY-4.0</div><div class="kpi-lbl">Archived with DOI &amp; raw SVG/PPTX</div></div>
</div>

<h2>1. Introduction and Evaluation Principles</h2>
<p>Generative AI systems for scientific figures are frequently promoted using cherry-picked showcase illustrations, making it difficult for researchers, editors, and tool builders to assess real-world failure modes such as inverted signaling arrows, misplaced leader lines, unintended background drift during edits, dropped numeric parameters in flowcharts, or rasterized text disguised as SVG/PPTX exports. OpenSciFig Benchmark v1.0 releases raw, unedited inputs and outputs from SciDraw AI (<span class="mono">scidrawai.com</span>) so readers can inspect every verdict directly. Five operational principles govern the release (verbatim in <span class="mono">data/suites.json</span>):</p>
<ol>
  <li><strong>Self-test transparency:</strong> We test our own product, SciDraw AI (<span class="mono">scidrawai.com</span>), and label results explicitly as a vendor&rsquo;s published evaluation rather than an independent review.</li>
  <li><strong>No cherry-picking:</strong> Every case records the exact input and unedited output, including partial results and failures; runs are never dropped or retried until they succeed.</li>
  <li><strong>Stable identifiers:</strong> Each case carries a permanent ID (e.g., <span class="mono">FC-03</span>) and permalink. IDs are never reused, and corrections are logged in the changelog rather than overwritten.</li>
  <li><strong>Literature alignment:</strong> Evaluation dimensions mirror what published scientific-figure benchmarks measure so findings remain conceptually comparable.</li>
  <li><strong>Scoring disclosure:</strong> Scoring is performed by our team with Claude&rsquo;s help against the source text or established science; it is not blind and has not yet been externally peer-reviewed.</li>
</ol>
<p>Beyond static benchmark artifacts, OpenSciFig publishes companion open-source tooling: <strong>figlint</strong> (a zero-dependency graphical-abstract specification checker on PyPI and as a zero-upload Hugging Face Static Space) and a free, unauthenticated Streamable HTTP Model Context Protocol (MCP) server at <span class="mono">https://scidrawai.com/api/mcp</span> exposing deterministic PRISMA 2020, CONSORT 2025, graphical-abstract spec lookup, microplate map, and poster-dimension calculators.</p>

<h2>2. Benchmark Overview and Alignment with Prior Work</h2>
<p>Table 1 summarizes case counts, unedited image references, and verdict totals across all four suites. Every figure asset and JSON/JSONL record was exported directly from <span class="mono">https://scidrawai.com/benchmark</span> on <span class="mono">${esc(data.updated)}</span>. Table 2 maps our evaluation dimensions to five published benchmarks covering scientific flowcharts, visual faithfulness, spatial/numeric instruction following, and research illustration generation.</p>

<div class="table-block">
<table>
  <thead>
    <tr>
      <th>Suite (ID)</th>
      <th class="num">Cases</th>
      <th class="num">Image Refs</th>
      <th class="num">Pass</th>
      <th class="num">Partial</th>
      <th class="num">Fail</th>
      <th class="num">N/A</th>
    </tr>
  </thead>
  <tbody>
    ${suiteOverviewRows}
    <tr class="total-row">
      <td>Total (4 suites)</td>
      <td class="num">${totals.cases}</td>
      <td class="num">${totals.images}</td>
      <td class="num">${totals.pass}</td>
      <td class="num">${totals.partial}</td>
      <td class="num">${totals.fail}</td>
      <td class="num">${totals.na}</td>
    </tr>
  </tbody>
</table>
<div class="table-note">Table 1: Overall suite and check-verdict counts across OpenSciFig Benchmark v1.0 (dataset snapshot <span class="mono">${esc(data.updated)}</span>). Two cases (<span class="mono">ACC-03</span> and <span class="mono">FC-07</span>) record inputs originally typed in Chinese with English translations shown in the dataset; output images retain Chinese labels.</div>
</div>

<div class="table-block">
<table>
  <thead>
    <tr>
      <th style="width: 28%;">Published Benchmark</th>
      <th>Evaluated Capability &amp; Alignment</th>
    </tr>
  </thead>
  <tbody>
    ${refAlignRows}
  </tbody>
</table>
<div class="table-note">Table 2: Alignment of OpenSciFig evaluation dimensions with five published scientific-figure benchmarks.</div>
</div>

<h2>3. Suite 1: Scientific Illustration Accuracy (<span class="mono">ACC-01</span>&ndash;<span class="mono">ACC-06</span>)</h2>
<p><strong>Protocol.</strong> On <span class="mono">2026-12-16</span>, six prompts (three signaling pathways including one in Chinese, a two-word prompt, a battery prompt containing a deliberately wrong scientific premise, and a 15-label human heart anatomy prompt) were executed three times each (18 images total) using the product&rsquo;s default scientific style and generation code: the user&rsquo;s prompt plus fixed drawing rules (e.g., inhibition drawn as a flat T-bar and leader lines terminating on their named structure) are sent directly to the image model without retries or cherry-picking.</p>
<p><strong>Summary Metrics.</strong> All <strong>18/18</strong> runs produced a figure (median time <strong>72 s</strong>; per-prompt medians <strong>57&ndash;155 s</strong>). Across <span class="mono">ACC-01</span> to <span class="mono">ACC-03</span>, <strong>27/27</strong> inhibitions were drawn as T-bars. In <span class="mono">ACC-06</span>, <strong>44/45</strong> coronary heart labels pointed to the right structure (one misdirected leader line in run 3). In <span class="mono">ACC-05</span>, the deliberately wrong charging direction was corrected in <strong>3/3</strong> runs, though one run labeled the electrodes ambiguously. Suite verdict totals: <strong>9 pass, 2 partial, 0 fail</strong>.</p>

<div class="table-block">
<table>
  <thead>
    <tr>
      <th style="width: 14%;">Case &amp; Time</th>
      <th style="width: 34%;">Prompt Summary &amp; Notes</th>
      <th style="width: 52%;">Checks &amp; Verdicts</th>
    </tr>
  </thead>
  <tbody>
    ${accRows}
  </tbody>
</table>
<div class="table-note">Table 3: Case-by-case results for Suite 1 (<span class="mono">figure-accuracy</span>, 2026-12-16). <span class="mono">ACC-02</span> run 1 serves as the starting image for Suite 2.</div>
</div>

<figure>
  <div class="fig-row-2">
    <div class="fig-panel">
      <img src="${imgDataUri('images/accuracy/jak-0-direct.webp')}" alt="ACC-01 Run 1 IL-6/JAK/STAT3 pathway" />
      <div class="panel-cap"><strong>(a) <span class="mono">ACC-01</span> Run 1 (Pass):</strong> IL-6/JAK/STAT3 pathway with SOCS3 &dashv; JAK drawn as a flat T-bar.</div>
    </div>
    <div class="fig-panel">
      <img src="${imgDataUri('images/accuracy/heart-2-direct.webp')}" alt="ACC-06 Run 3 Heart in coronal section" />
      <div class="panel-cap"><strong>(b) <span class="mono">ACC-06</span> Run 3 (Partial):</strong> 15-label heart; documents the 1/45 label error (&ldquo;Ascending aorta&rdquo; points to pulmonary trunk).</div>
    </div>
  </div>
  <figcaption><strong>Figure 1:</strong> Representative unedited outputs from Suite 1 (illustration accuracy). Panel (a) illustrates compliant T-bar inhibition notation (<span class="mono">ACC-01</span>); panel (b) illustrates our failure-retention policy, preserving the single misdirected leader line and bilateral label placement observed in <span class="mono">ACC-06</span> run 3 despite the prompt requesting right-side labels only.</figcaption>
</figure>

<h2>4. Suite 2: Iterative Figure Editing (<span class="mono">ED-01</span>&ndash;<span class="mono">ED-05</span>)</h2>
<p><strong>Protocol.</strong> On <span class="mono">2026-12-17</span>, the unedited PI3K/AKT/mTOR pathway illustration from <span class="mono">ACC-02</span> run 1 (2336 &times; 1752 px JPEG) was uploaded into <em>Edit Figure</em> in the live product and subjected to five chained edits, each starting from the previous edit&rsquo;s output (10 credits per edit). <span class="mono">ED-01</span>&ndash;<span class="mono">ED-03</span> used whole-image chat edits; <span class="mono">ED-04</span> and <span class="mono">ED-05</span> used box-scoped <em>Region Redraw</em>. Changed pixels were counted relative to the prior version using a channel difference threshold of <strong>40/255</strong> to suppress JPEG re-compression noise; lower thresholds (12/255 and 2/255) are reported where sensitivity matters.</p>
<p><strong>Summary Metrics.</strong> All <strong>5/5</strong> edit requests were carried out. Chat edits localized changes to <strong>0.015%&ndash;1.11%</strong> of image pixels, with one minor unrequested label shift in <span class="mono">ED-03</span>. Region Redraw removed all four free insulin molecules in <span class="mono">ED-04</span> (132 px changed outside the box at 40/255, all within 8 px of the box edge; minor residual ring/smudge) and replaced &ldquo;Rapamycin&rdquo; with &ldquo;Everolimus&rdquo; in <span class="mono">ED-05</span> with <strong>0 px changed outside the box at &ge;12/255</strong> (175 px at 2/255 across lossless PNGs). Suite verdict totals: <strong>13 pass, 2 partial, 0 fail</strong>.</p>

<div class="table-block">
<table>
  <thead>
    <tr>
      <th style="width: 9%;">Case</th>
      <th style="width: 29%;">Edit Operation &amp; Issues</th>
      <th style="width: 7%;">Done</th>
      <th style="width: 20%;">Pixels Changed (40/255)</th>
      <th style="width: 9%;">Time</th>
      <th style="width: 26%;">Dimension Verdicts</th>
    </tr>
  </thead>
  <tbody>
    ${edRows}
  </tbody>
</table>
<div class="table-note">Table 4: Chained pathway editing results (<span class="mono">figure-editing</span>, 2026-12-17; 10 credits each). Full sensitivity notes: <span class="mono">ED-02</span> changed 0.99% at 12/255 (~0.25% invisible drift elsewhere); <span class="mono">ED-04</span> changed 0.075% at 12/255 on saturated red edges (consistent with dual JPEG decoder variance); <span class="mono">ED-05</span> PNG-to-PNG diff showed 0 px at &ge;12/255 (175 px at 2/255).</div>
</div>

<figure>
  <div class="fig-row-3">
    <div class="fig-panel">
      <img src="${imgDataUri('images/editing/e3-add-mtorc2.webp')}" alt="After ED-03 adding mTORC2 complex" />
      <div class="panel-cap"><strong>(a) <span class="mono">ED-03</span> Output:</strong> Added mTORC2 and S473 arrow in matching style.</div>
    </div>
    <div class="fig-panel">
      <img src="${imgDataUri('images/editing/e3-diff.webp')}" alt="ED-03 pixel difference map" />
      <div class="panel-cap"><strong>(b) <span class="mono">ED-03</span> Diff Map:</strong> 45,575 px (1.11%) changed in one 736&times;544 px region.</div>
    </div>
    <div class="fig-panel">
      <img src="${imgDataUri('images/editing/e5-crop.webp')}" alt="ED-05 before and after word replacement crop" />
      <div class="panel-cap"><strong>(c) <span class="mono">ED-05</span> Crop:</strong> &ldquo;Rapamycin&rdquo; &rarr; &ldquo;Everolimus&rdquo; (0 px outside box &ge;12/255).</div>
    </div>
  </div>
  <figcaption><strong>Figure 2:</strong> Localization evidence for Suite 2 (figure editing). Whole-image chat editing (<span class="mono">ED-03</span>, panels a&ndash;b) confined edits to 1.11% of pixels but shifted one unrequested &ldquo;Inhibition&rdquo; label from the right to the left of its connector (partial scope verdict). Box-scoped Region Redraw (<span class="mono">ED-05</span>, panel c) preserved pixels outside the mask on lossless PNG comparison.</figcaption>
</figure>

<h2>5. Suite 3: Methods-to-Flowchart Conversion (<span class="mono">FC-01</span>&ndash;<span class="mono">FC-08</span>)</h2>
<p><strong>Protocol.</strong> On <span class="mono">2026-12-17</span>, eight representative methods paragraphs (CONSORT, PRISMA, Western blot, retrospective cohort selection, single-cell RNA-seq, machine-learning pipeline, a Chinese-language animal study, and an RNA-QC decision loop) were pasted verbatim into Flowchart mode of the live product (default settings, single run per case, 10 credits each). Unlike raster illustration generation, Flowchart mode parses the text with a language model and emits native canvas shapes, text objects, and endpoint-bound connectors.</p>
<p><strong>Summary Metrics.</strong> Median time to canvas output was <strong>15.8 s</strong> (range <strong>13.0&ndash;27.8 s</strong>). Table 5 aggregates dimension verdicts across all eight cases: <strong>number fidelity (8/8)</strong>, <strong>no invented content (8/8)</strong>, and <strong>language preservation (8/8)</strong> all passed without error. Missing values in source text (e.g., antibody dilutions in <span class="mono">FC-03</span>) were flagged as &ldquo;Not specified&rdquo; rather than hallucinated. However, <strong>branches and loops</strong> remain the primary weakness (<strong>3 pass, 4 partial, 1 fail</strong>), with <span class="mono">FC-07</span> representing the sole <span class="mono">fail</span> verdict in the entire v1.0 benchmark.</p>

<div class="table-block">
<table style="width: 68%;">
  <thead>
    <tr>
      <th>Evaluation Dimension</th>
      <th class="num">Pass</th>
      <th class="num">Partial</th>
      <th class="num">Fail</th>
    </tr>
  </thead>
  <tbody>
    ${fcDimRows}
  </tbody>
</table>
<div class="table-note">Table 5: Aggregate dimension verdicts across the 8 methods-to-flowchart cases (<span class="mono">methods-to-flowchart</span>, 2026-12-17).</div>
</div>

<div class="table-block">
<table>
  <thead>
    <tr>
      <th style="width: 11%;">Case</th>
      <th style="width: 47%;">Workflow &amp; Noted Issues</th>
      <th class="center" style="width: 8%;">Cov.</th>
      <th class="center" style="width: 9%;">Struct.</th>
      <th class="center" style="width: 8%;">Num.</th>
      <th class="center" style="width: 8%;">No Inv.</th>
      <th class="center" style="width: 9%;">Lang.</th>
    </tr>
  </thead>
  <tbody>
    ${fcCaseRows}
  </tbody>
</table>
<div class="table-note">Table 6: Per-case verdict matrix for Suite 3. <span class="mono">FC-07</span> (Chinese input) is the single case in OpenSciFig Benchmark v1.0 that requires manual redrawing before publication use.</div>
</div>

<figure>
  <div class="fig-row-fc">
    <div class="fig-panel-fc">
      <img src="${imgDataUri('images/flowchart/fc-01.webp')}" alt="FC-01 CONSORT flowchart" />
      <div class="panel-cap"><strong>(a) <span class="mono">FC-01</span> CONSORT (5/5 Pass):</strong> Native shapes, 14 counts preserved, 13/13 connectors right. Used as source for Suite 4 (<span class="mono">EX-01</span>).</div>
    </div>
    <div class="fig-panel-fc">
      <img src="${imgDataUri('images/flowchart/fc-07.webp')}" alt="FC-07 Chinese animal study flowchart" />
      <div class="panel-cap"><strong>(b) <span class="mono">FC-07</span> Animal Study (Structure Fail):</strong> Chinese labels and all doses retained, but the 4 groups were not split into parallel arms&mdash;visually implying the control group also received LPS&mdash;and assays (ELISA/HE/WB) were stacked sequentially.</div>
    </div>
  </div>
  <figcaption><strong>Figure 3:</strong> Contrast between the strongest native-object conversion (<span class="mono">FC-01</span>, left) and the single <span class="mono">fail</span> verdict in v1.0 (<span class="mono">FC-07</span>, right). Because Flowchart outputs are native scene-graph objects, researchers can adjust branching directly without re-running image generation.</figcaption>
</figure>

<h2>6. Suite 4: Export Quality (<span class="mono">EX-01</span>)</h2>
<p><strong>Protocol.</strong> On <span class="mono">2026-12-17</span>, the native-object CONSORT flowchart from <span class="mono">FC-01</span> (18 text objects, 18 shapes, 13 connectors on canvas) was exported from the live product in four formats using default export options. Output files were inspected programmatically via an image library (PNG/TIFF metadata and pixel dimensions) and raw XML parsing (SVG markup and zipped PPTX slide/media XML).</p>

<div class="table-block">
<table>
  <thead>
    <tr>
      <th style="width: 18%;">Format</th>
      <th style="width: 12%;">Credits</th>
      <th>Verified File-Level Findings (<span class="mono">EX-01</span>)</th>
    </tr>
  </thead>
  <tbody>
    ${exRows}
  </tbody>
</table>
<div class="table-note">Table 7: File-by-file verification of <span class="mono">FC-01</span> exported on 2026-12-17. Suite verdict totals: <strong>4 pass, 0 partial, 0 fail</strong>. Downloadable originals: <span class="mono">fc-01-consort.svg</span> (14 KB) and <span class="mono">fc-01-consort.pptx</span> (15 KB).</div>
</div>

<p>Crucially, both vector/office exports preserve live editable typography (40 text runs in PPTX, e.g., &ldquo;Assess patients for eligibility&rdquo;, &ldquo;(n = 412 patients)&rdquo;; 40 <span class="mono">&lt;text&gt;</span> and 45 <span class="mono">&lt;tspan&gt;</span> elements in SVG with all 13 numeric counts intact) with <strong>zero embedded raster images</strong> and no PPTX <span class="mono">media/</span> folder. TIFF exports met high-resolution journal print standards at 600 DPI (3945 &times; 8303 px, RGB, no alpha channel, LZW compression).</p>

<h2>7. Limitations, Threats to Validity, and Roadmap</h2>
<p>Readers interpreting OpenSciFig Benchmark v1.0 should account for the following limitations recorded verbatim across our suite metadata:</p>
<ul>
  <li><strong>Vendor self-evaluation &amp; non-blind scoring:</strong> All outputs were generated and evaluated by the SciDraw AI team with Claude&rsquo;s assistance. Independent blind review by domain experts (e.g., biologists, clinicians) has not yet been performed.</li>
  <li><strong>Small sample sizes:</strong> Illustration accuracy uses 3 runs per prompt (one extra or fewer error shifts a rate by one-third). Editing (<span class="mono">ED-01</span>&ndash;<span class="mono">ED-05</span>) is one chained trajectory on a single pathway image. Flowcharts (<span class="mono">FC-01</span>&ndash;<span class="mono">FC-08</span>) are single runs on author-drafted paragraphs rather than corpus-sampled published articles.</li>
  <li><strong>Execution surface &amp; pixel metrics:</strong> Suite 1 ran through production generation code rather than the web UI (same model, style, and rules). In Suite 2, pixel-diff counts measure magnitude of change rather than perceptual saliency; crops and difference maps are provided alongside raw counts.</li>
  <li><strong>Scope exclusions:</strong> Evidence images (Western blots, gels, micrographs, medical scans, patient photos) are intentionally blocked from generative editing in the product and are therefore excluded from Suite 2. Suite 4 covers native-shape exports only; raster-to-SVG/PPTX vector redraws of AI illustrations and visual inspection inside Adobe Illustrator, Inkscape, PowerPoint, and Keynote (including CMYK, line weights, and font substitution) remain future work.</li>
</ul>
<p><strong>Planned v1.1+ extensions:</strong> (1) blind multi-annotator biological expert review; (2) expanded disciplines (anatomy, plant biology, chemistry apparatus, methods schematics) and side-by-side runs of identical prompts on other AI figure tools; (3) repeated runs (3&times;) across multiple figures for editing (including arrow-polarity flips and layout moves) and flowcharts (real published methods sections, three-arm trials, nested loops); and (4) picture-to-SVG/PPTX redraw testing plus desktop-software rendering checks.</p>

<h2>8. Open Artifacts and Reproducibility</h2>
<p>All benchmark data, unedited output images, downloadable vector/office exports, companion checking tools, and free deterministic endpoints referenced in this report are publicly accessible under permissive open licenses:</p>

<div class="table-block">
<table class="artifact-table">
  <thead>
    <tr>
      <th>Artifact / Resource</th>
      <th>Canonical URL</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Public Benchmark Pages</td><td><span class="mono">https://scidrawai.com/benchmark</span></td></tr>
    <tr><td>Zenodo Dataset Archive (DOI)</td><td><span class="mono">https://doi.org/10.5281/zenodo.25404782</span></td></tr>
    <tr><td>GitHub Dataset Repository</td><td><span class="mono">https://github.com/openscifig/scifig-benchmark</span></td></tr>
    <tr><td>Hugging Face Dataset Mirror</td><td><span class="mono">https://huggingface.co/datasets/openscifig/scifig-benchmark</span></td></tr>
    <tr><td>Free Streamable HTTP MCP &amp; API</td><td><span class="mono">https://scidrawai.com/mcp</span> (<span class="mono">/api/mcp</span>, <span class="mono">/openapi.json</span>, <span class="mono">/apis.json</span>)</td></tr>
    <tr><td>FigLint CLI (PyPI, MIT)</td><td><span class="mono">https://pypi.org/project/figlint/</span></td></tr>
    <tr><td>FigLint Zero-Upload HF Space</td><td><span class="mono">https://huggingface.co/spaces/openscifig/figlint</span></td></tr>
    <tr><td>Scientific Figure Skills Repo</td><td><span class="mono">https://github.com/openscifig/scientific-figure-skills</span></td></tr>
  </tbody>
</table>
<div class="table-note">Table 8: Canonical public URLs for reproducing and inspecting OpenSciFig Benchmark v1.0 and companion OpenSciFig tooling.</div>
</div>

<h2>References</h2>
<ol class="refs">
  <li>OpenSciFig (2026). <em>OpenSciFig Benchmark v1.0: Scientific Figure Accuracy, Editing, Flowcharts, and Export Quality</em> [Dataset]. Zenodo. <a href="https://doi.org/10.5281/zenodo.25404782">https://doi.org/10.5281/zenodo.25404782</a></li>
  <li>SciDraw AI (2026). <em>SciDraw AI Public Benchmark Suites</em>. <a href="https://scidrawai.com/benchmark">https://scidrawai.com/benchmark</a></li>
${data.references
  .map(
    (r) =>
      `  <li><strong>${esc(r.name)}</strong>. ${esc(r.note)} <a href="${esc(r.url)}">${esc(r.url)}</a></li>`
  )
  .join('\n')}
</ol>

</body>
</html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: outPdfPath,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate:
      '<div style="width:100%;font-family:-apple-system,Arial,sans-serif;font-size:6.8pt;color:#64748b;padding:0 15mm;display:flex;justify-content:space-between;"><span>OpenSciFig Benchmark v1.0 &mdash; Technical Report</span><span>DOI: 10.5281/zenodo.25404782</span></div>',
    footerTemplate:
      '<div style="width:100%;font-family:-apple-system,Arial,sans-serif;font-size:6.8pt;color:#64748b;padding:0 15mm;display:flex;justify-content:space-between;"><span>OpenSciFig &middot; CC-BY-4.0 &middot; scidrawai.com/benchmark</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
    margin: {
      top: '16mm',
      right: '15mm',
      bottom: '16mm',
      left: '15mm',
    },
  });
  console.log(`PDF generated: ${outPdfPath}`);
} finally {
  await browser.close();
}
