---
license: cc-by-4.0
pretty_name: OpenSciFig Benchmark v1.0
language:
  - en
task_categories:
  - text-to-image
  - image-to-image
tags:
  - scientific-figures
  - benchmark
  - prisma
  - consort
  - graphical-abstract
  - flowchart
  - science
size_categories:
  - n<1K
configs:
  - config_name: default
    data_files:
      - split: train
        path: data/cases.jsonl
---

# OpenSciFig Benchmark v1.0

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25404782.svg)](https://doi.org/10.5281/zenodo.25404782)
[![Preprint DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25406516.svg)](https://doi.org/10.5281/zenodo.25406516)

Structured open test cases and unedited output artifacts exported directly from the public [SciDraw AI Benchmark](https://scidrawai.com/benchmark) (maintained under **OpenSciFig**, backed by SciDraw AI at `scidrawai.com`).

> **Vendor disclosure:** We test our own product, SciDraw AI (`scidrawai.com`). Treat these as a vendor's published test results with raw unedited outputs (including failures and partial verdicts), not an independent third-party review. Scoring was performed by our team with Claude's assistance and has not yet undergone blind external expert review.

## Contents

- `data/cases.jsonl` — 20 benchmark cases (one JSON object per line) across 4 suites.
- `data/suites.json` — Full suite metadata, evaluation dimensions, summary tables, limitations, references, and changelog.
- `images/` — All unedited WebP output artifacts (40 image references across the 20 cases, copied verbatim from `public/images/benchmark/`).
- `downloads/` — Exported vector/office files (`fc-01-consort.svg`, `fc-01-consort.pptx`) for direct inspection.
- `paper/` — Preprint technical report (`OpenSciFig-Benchmark-v1.0-Technical-Report.pdf`), arXiv-ready LaTeX source (`paper.tex`, `references.bib`, `arxiv-source.tar.gz`), and deterministic PDF build script (`build-report.mjs`).

## Suite & Verdict Summary

Generated directly from `src/config/benchmark/` (updated `2026-12-17`):

| Suite | Cases | Image refs | Pass | Partial | Fail | N/A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Figure accuracy](https://scidrawai.com/benchmark/figure-accuracy) (`figure-accuracy`) | 6 | 18 | 9 | 2 | 0 | 0 |
| [Figure editing](https://scidrawai.com/benchmark/figure-editing) (`figure-editing`) | 5 | 13 | 13 | 2 | 0 | 0 |
| [Methods to flowchart](https://scidrawai.com/benchmark/methods-to-flowchart) (`methods-to-flowchart`) | 8 | 8 | 33 | 6 | 1 | 0 |
| [Export quality](https://scidrawai.com/benchmark/export-quality) (`export-quality`) | 1 | 1 | 4 | 0 | 0 | 0 |
| **Total** | **20** | **40** | **59** | **10** | **1** | **0** |

Note: Two cases (`ACC-03` and `FC-07`) record inputs typed originally in Chinese with English translations shown in the dataset; rendered Chinese labels are preserved inside the output images.

## Alignment with Published Benchmarks

| Benchmark | What it measures |
| --- | --- |
| [SciFlow-Bench](https://arxiv.org/abs/2602.09809) | Scores generated scientific flowcharts on how well the structure (steps, edges, branches) is recovered. |
| [FEPBench](https://arxiv.org/abs/2606.05949) | Rates scientific figures as faithful, enriched and precise. |
| [ScImage](https://arxiv.org/abs/2412.02368) | Tests whether image models follow spatial, numeric and attribute instructions in scientific images. |
| [SridBench](https://arxiv.org/abs/2505.22126) | A benchmark of scientific research illustration drawing. |
| [GenFig1](https://arxiv.org/abs/2604.04172) | A benchmark of generated scientific figures. |

## Quick Load (Python)

```python
import json

with open("data/cases.jsonl", encoding="utf-8") as f:
    cases = [json.loads(line) for line in f if line.strip()]

print(f"Loaded {len(cases)} cases")
print(cases[0]["case_id"], cases[0]["verdict_counts"])
```

## Links

- Public benchmark pages: https://scidrawai.com/benchmark
- Technical report (Zenodo Preprint DOI): https://doi.org/10.5281/zenodo.25406516
- Zenodo dataset archive (DOI): https://doi.org/10.5281/zenodo.25404782
- Hugging Face Dataset: https://huggingface.co/datasets/openscifig/scifig-benchmark
- FigLint CLI (PyPI): https://pypi.org/project/figlint/
- FigLint Static Space: https://huggingface.co/spaces/openscifig/figlint
- Free MCP server & REST docs: https://scidrawai.com/mcp
- Public changelog: https://scidrawai.com/changelog
- OpenSciFig on GitHub: https://github.com/openscifig
- OpenSciFig on Hugging Face: https://huggingface.co/openscifig

Note: SciDraw AI (`scidrawai.com`) is not affiliated with `sci-draw.com`, `scidraw.io`, or `scidraw.org`.

## Citation

```bibtex
@dataset{openscifig_benchmark_2026,
  author       = {{OpenSciFig}},
  title        = {{OpenSciFig Benchmark v1.0: Scientific Figure Accuracy, Editing, Flowcharts, and Export Quality}},
  year         = {2026},
  version      = {1.0.0},
  publisher    = {OpenSciFig},
  license      = {CC-BY-4.0},
  doi          = {10.5281/zenodo.25404782},
  url          = {https://github.com/openscifig/scifig-benchmark},
  note         = {Exported from https://scidrawai.com/benchmark (vendor-published evaluation of SciDraw AI)}
}

@techreport{openscifig_benchmark_report_2026,
  author       = {{OpenSciFig}},
  title        = {{OpenSciFig Benchmark v1.0: Evaluating Scientific Illustration Accuracy, Iterative Editing, Methods-to-Flowchart Conversion, and Vector Export Quality}},
  year         = {2026},
  institution  = {OpenSciFig},
  type         = {Technical Report (Preprint)},
  license      = {CC-BY-4.0},
  doi          = {10.5281/zenodo.25406516},
  url          = {https://doi.org/10.5281/zenodo.25406516},
  note         = {Vendor-published evaluation of SciDraw AI (https://scidrawai.com)}
}
```

## License

Released under the [Creative Commons Attribution 4.0 International (CC-BY-4.0)](./LICENSE) license.
