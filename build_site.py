#!/usr/bin/env python3
"""Build Niti-Carbon's single-file site from original.html and the supplied data files.

Each numbered patch is exact and must match exactly once. Run from this folder:
    python build_site.py
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE_CANDIDATES = [ROOT / "original.html", ROOT / "Carbon Niti Website (2).html"]
OUTPUT = ROOT / "index.html"

class PatchError(RuntimeError):
    pass

def read_source() -> str:
    src = next((p for p in SOURCE_CANDIDATES if p.exists()), None)
    if src is None:
        raise SystemExit("Source file missing: place the untouched Carbon Niti Website (2).html beside build_site.py as original.html")
    return src.read_text(encoding="utf-8")

def once(text: str, find: str, replace: str, name: str) -> str:
    n = text.count(find)
    if n != 1:
        raise PatchError(f"PATCH {name} failed: expected exact find text once, found {n} times. No index.html written.")
    return text.replace(find, replace, 1)

def embedded_json(path: Path, const: str) -> str:
    if not path.exists():
        raise SystemExit(f"Required data file missing: {path.relative_to(ROOT)}")
    raw = json.loads(path.read_text(encoding="utf-8"))
    payload = json.dumps(raw, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f"const {const} = {payload};"

def build() -> None:
    html = read_source()
    # Validate required source landmarks before any output is created.
    required = {
        "P1.1 navigation": '<nav class="nav"',
        "P1.2 sidebar version": 'PROTOTYPE · VERSION 0.2.0',
        "P1.3 subtitle": 'Neuro-symbolic regulatory triage for nature-based carbon projects in India',
        "P1.4 intake page": '<section class="page" id="intake">',
        "P1.5 coverage insertion point": '<section class="page" id="review">',
        "P1.6 map import": "async function loadIndiaMap()",
        "P1.7 script insertion": "</body>",
        "P1.8 legacy export metadata": "metadata:{version:'0.2.0'",
        "P1.9 dashboard function": "function updateDash()",
        "P1.10 screening function": "function runScreen()",
    }
    for name, needle in required.items():
        if html.count(needle) != 1:
            raise PatchError(f"PATCH {name} failed: expected landmark exactly once, found {html.count(needle)}. No index.html written.")

    # PATCH 1 — navigation, version, subtitle, and typography/width.
    html = once(html, 'PROTOTYPE · VERSION 0.2.0', 'PROTOTYPE · VERSION <span id="app-version">0.3.0</span>', '1A version')
    html = once(html, 'Neuro-symbolic regulatory triage for nature-based carbon projects in India', 'Regulatory issue-spotting for nature-based carbon projects in India', '1B subtitle')
    html = once(html, '<nav class="nav"', '<nav class="nav"', '1C nav landmark')
    # Coverage nav is inserted immediately before the Review group.
    review_nav = '<div class="navlabel">Review</div>'
    html = once(html, review_nav, '<div class="navlabel">Learn</div><button data-page="coverage"><span class="ico">▦</span>Coverage</button><div class="navlabel">Review</div>', '1D Coverage navigation')
    # Rename the Maharashtra case-study navigation label only.
    html = once(html, '>Maharashtra case study</button>', '>Illustrative case study</button>', '1E case-study nav label')

    # PATCH 2 — new coverage page inserted before human review.
    coverage = (ROOT / 'fragments/coverage.html').read_text(encoding='utf-8')
    html = once(html, '<section class="page" id="review">', coverage + '\n<section class="page" id="review">', '2 Coverage page')

    # PATCH 3 — exact map import removal. Existing rendering function is retained.
    old_import = "async function loadIndiaMap(){try{const mod=await import('https://cdn.jsdelivr.net/npm/vardhan-maps@0.21.0/dist/data/index.js');const fc=mod.states;if(!fc||!fc.features)throw new Error('State geometry unavailable');renderIndiaGeoJSON(fc)}catch(err){get('map-loading').textContent='Map boundaries could not load. Use the state selector or region buttons.';get('india-map').innerHTML='<text x=\"280\" y=\"270\" text-anchor=\"middle\" fill=\"#87947e\" font-family=\"IBM Plex Mono\" font-size=\"13\">India map unavailable offline</text>'}}"
    new_import = "function loadIndiaMap(){try{const fc=window.INDIA_STATES_GEOJSON;if(!fc||!fc.features)throw new Error('Inline state geometry unavailable');renderIndiaGeoJSON(fc);if(!document.querySelector('#india-map .state-shape'))throw new Error('No state shapes drawn')}catch(err){const el=get('map-loading');if(el)el.textContent='Map unavailable. Choose a state from the list.';const svg=get('india-map');if(svg)svg.innerHTML=''}}"
    html = once(html, old_import, new_import, '3 Inline map data')
    html = once(html, "path.setAttribute('class','state-shape');", "path.setAttribute('class',props.extent_only?'state-shape map-shape-extent':'state-shape');", '3B Lakshadweep dashed extent')
    html = once(html, "title.textContent=name;", "title.textContent=props.extent_only?'Lakshadweep (approximate extent, not island shapes)':name;", '3C Lakshadweep tooltip')
    html = html.replace('Map data: Vardhan Maps / OpenStreetMap · indicative, not survey-grade', 'Boundaries © OpenStreetMap contributors (ODbL), simplified.')
    html = html.replace('OpenStreetMap contributors (ODbL), simplified.', '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL), simplified.')
    # Remove mismatched source-page provider claim without touching other citations.
    html = once(html, 'served through esm.sh', 'map geometry is embedded in this build', '3D Sources map hosting description')

    # PATCH 4 — version in export metadata; dashboard and screening behavior are overridden by fragment.
    html = once(html, "metadata:{version:'0.2.0'", "metadata:{version:APP_VERSION", '4 Export version')
    html = once(html, "alert('Complete all required evidence fields.');", "document.getElementById('evidence-msg').textContent='Complete all required evidence fields.';", '4B Inline validation message')
    html = once(html, '<button class="btn primary" onclick="addEvidence()">Add evidence record</button>', '<button class="btn primary" onclick="addEvidence()">Add evidence record</button><span id="evidence-msg" class="subtle" role="status"></span>', '4C Evidence inline message')

    # PATCH 5 — CSS additions: do not alter existing design tokens or layout.
    css = (ROOT / 'fragments/patch.css').read_text(encoding='utf-8')
    html = once(html, '</head>', '<style>\n' + css + '\n</style>\n</head>', '5 Additive CSS')

    # PATCH 6 — insert Start here questions and engine-owned screening selection.
    start = (ROOT / 'fragments/start-questions.html').read_text(encoding='utf-8')
    intake_anchor = '<div class="card"><div class="section-title" style="margin-top:0">Project profile</div>'
    html = once(html, intake_anchor, start + '\n' + intake_anchor, '6 Start questions')

    # PATCH 7 — add global scripts and app logic at the end, leaving original.html intact.
    data_script = '\n<script>\n' + embedded_json(ROOT/'data/tracks.json','TRACKS') + '\n' + embedded_json(ROOT/'data/facts.json','FACTS') + '\n' + embedded_json(ROOT/'data/packs/coastal_site_laws.json','_COASTAL_PACK') + '\nconst RULES = (_COASTAL_PACK.rules || []);\n</script>\n'
    engine = (ROOT/'engine/factgap.js').read_text(encoding='utf-8')
    map_data = (ROOT/'india_states_inline.js').read_text(encoding='utf-8')
    # Wrap map file only to preserve its contents while exposing the global.
    extension = (ROOT/'fragments/engine-override.js').read_text(encoding='utf-8')
    extension = extension.replace('__APP_VERSION__', '0.3.0')
    bundle = data_script + '<script>\n' + engine + '\n</script>\n<script>\n' + map_data + '\nwindow.INDIA_STATES_GEOJSON=INDIA_STATES_GEOJSON;\n</script>\n<script>\n' + extension + '\n</script>\n'
    html = once(html, '</body>', bundle + '</body>', '7 Runtime bundle')

    # PATCH 8 — correct navigation labels/crumb and mark case references.
    html = html.replace("case:'MAHARASHTRA CASE STUDY'", "case:'ILLUSTRATIVE CASE STUDY',coverage:'COVERAGE'")
    html = html.replace("if(id==='screen')runScreen();", "if(id==='screen')runScreen();if(id==='coverage')renderCoverage();")
    # Add unverified labels after section/clause references on case page only.
    case_start = html.find('<section class="page" id="case">')
    case_end = html.find('<section class="page" id="intake">', case_start)
    if case_start < 0 or case_end < 0:
        raise PatchError('PATCH 8 case-study labels failed: case/intake page boundaries not found. No index.html written.')
    case_html = html[case_start:case_end]
    case_reference_texts = [
        'BEE CCTS BM FR05.001 vs Verra VM0033',
        'BM FR05.001 is a carbon methodology; it does not itself establish title or community consent.',
        'A tidal-wetland carbon methodology, not an Indian land-title instrument.',
        'FRA 2006 §§3(1)(i), 5 and 6(1); §4(2)(e) only in its specific critical-wildlife-habitat resettlement context.',
        'BM FR05.001 §§3.1–3.2 sets methodology scope and biophysical applicability.',
        'Does not grant Indian CRZ permission.',
        'CRZ Notification 2019 §§2.1.1, 4, 5.1.1 and Annexure I §1.1.',
        'BM FR05.001 §4.2 para 13 requires additionality using BM-T-AR-0001.',
        'Contains baseline and project quantification rules; the methodology alone does not establish additionality under every Indian public programme.',
        'BM FR05.001 §§4.8 and 5.1 distinguish temporary and long-term CCC types, reversal replacement and monitoring data retention.',
        'VCS AFOLU Non-Permanence Risk Tool',
        'Detailed Procedure §§A7.2.3–A7.2.5 provides an outside-India transfer option',
        'Does not itself determine Indian authorisation, corresponding adjustment or CCTS portal transfer eligibility.',
        'BEE CCTS · BM FR05.001 · §3.2 para 7 · printed p. 4',
        'FRA 2006 · §6(1) · PDF p. 4',
        'CRZ Notification 2019 · §2.1.1(i) · PDF p. 8',
    ]
    for idx, phrase in enumerate(case_reference_texts, 1):
        case_html = once(case_html, phrase, phrase + ' <span class="unverified-ref">NOT VERIFIED - check official text</span>', f'9 reference label {idx}')
    case_html = once(case_html, 'NDAIAPA', 'NDAIAPA (name to be verified)', '9 NDAIAPA label')
    case_html = case_html.replace('<p class="mono">', '<p class="mono">')
    # Three quote excerpts get a clear grey status badge immediately after the quote paragraph.
    case_html = case_html.replace('<span class="quote-badge">Not machine-checked</span>', '')
    case_html = re.sub(r'(<p class="mono">.*?</p>)', r'\1<span class="quote-badge">Not machine-checked</span>', case_html, flags=re.S)
    html = html[:case_start] + case_html + html[case_end:]

    # PATCH 9 — remove AI-hosting claim and replace the assistant label honestly.
    html = html.replace("var smp=(window.claude&&claude.use)?await claude.use('sample'):null;if(!smp)throw 0;", "var smp=null;if(!smp)throw 0;")
    html = re.sub(r"if\(window\.claude&&claude\.use\)\{const d=await claude\.use\('downloads'\);if\(d\)\{await d\.save\(\{filename:name,data:content\}\);return\}\}", "", html)
    html = once(html, '<h2>Project assistant</h2>', '<h2>Basic helper (no AI)</h2>', '9A Assistant heading')
    html = once(html, '<a href="https://api.anthropic.com/v1/messages" target="_blank" rel="noopener">Anthropic Claude API with web search</a> — powers the Project assistant, whose answers can be wrong', '<a href="https://api.anthropic.com/v1/messages" target="_blank" rel="noopener">Anthropic API documentation (not connected in this build)</a> — listed as background documentation only', '9B Sources assistant claim')
    # Insert explicit limitation near the assistant page.
    html = html.replace('<section class="page" id="assistant">', '<section class="page" id="assistant"><p class="subtle">An AI-powered assistant needs a separate server and is not part of this version.</p>')

    # PATCH 10 — exact text hygiene and final invariant checks.
    html = html.replace('0.2.0', '0.3.0')
    if 'import(' in html or 'cdn.jsdelivr' in html or 'esm.sh' in html or 'claude.use' in html or 'Neuro-symbolic' in html or '0.2.0' in html:
        leftovers = [x for x in ['import(', 'cdn.jsdelivr', 'esm.sh', 'claude.use', 'Neuro-symbolic', '0.2.0'] if x in html]
        raise PatchError('PATCH 10 final checks failed; forbidden text remains: ' + ', '.join(leftovers) + '. No index.html written.')
    if 'INDIA_STATES_GEOJSON' not in html or 'FactGap' not in html or 'const RULES' not in html or 'const FACTS' not in html or 'const TRACKS' not in html:
        raise PatchError('PATCH 10 final checks failed: required embedded globals missing. No index.html written.')
    OUTPUT.write_text(html, encoding='utf-8')
    print(f'Built {OUTPUT.name} ({len(html):,} characters) from {next(p.name for p in SOURCE_CANDIDATES if p.exists())}.')

if __name__ == '__main__':
    try:
        build()
    except PatchError as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(2)
