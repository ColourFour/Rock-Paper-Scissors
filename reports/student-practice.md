# ColourFour practice preview and verification

**27 November 2026. Local feature branch `feature/difficulty-first-practice` in both repositories.** Choosing Pure Mathematics 1 opens a four-mark integration question with verified mathematical text, a working area and a working checker. All four courses start immediately. The March 2025 identity is a second example of the difference between showing a result and copying the result printed on the paper. [Local homepage](http://127.0.0.1:8197/Rock-Paper-Scissors/) · [March question](http://127.0.0.1:8197/Rock-Paper-Scissors/p1/?q=12spring25_q07) · [June binomial question](http://127.0.0.1:8197/Rock-Paper-Scissors/p1/?q=11summer21_q03)

## What students can use

| Course | Questions | Verified text | Of these, isolated diagrams | Isolated tables | Available scheme scans | Automatically checked units |
|---|---:|---:|---:|---:|---:|---:|
| Pure Mathematics 1 | 896 | 31 | 5 | 0 | 597 | 5 across 4 questions |
| Pure Mathematics 3 | 834 | 4 | 0 | 0 | 538 | 0 |
| Mechanics | 613 | 18 | 8 | 0 | 382 | 0 |
| Probability & Statistics 1 | 561 | 77 | 0 | 1 | 408 | 0 |
| **Total** | **2,904** | **130** | **13** | **1** | **1,925** | **5 across 4 questions** |

Of the 130 text presentations, 116 need only text, 13 include a reviewed diagram and one includes a data table. Their full question scans load on request. The other 2,774 open with a labelled scan and a transcription gap. The actual number of diagrams across those scans has not been independently counted. A classifier's visual flag can also mean a fraction, inequality or table. The 979 questions with held schemes retain the question and draft entry, with a teacher-check message. Every active ID, display mode, scheme status and graded part is recorded. [Per-question coverage](student-practice/coverage.json)

## Ordering and shared work

The default **Start at level 1** pool progresses from easiest to hardest. An explicit level restricts the pool. Each default course opener has a whole-question difficulty score of 6.9. The four first IDs are `12autumn09_q01`, `33autumn12_q01`, `04summer09_q01` and `06autumn08_q01`, respectively.

Course-wide order uses the assessed bank `difficulty.difficulty_score` ascending. The course level uses its whole-question stars. Within a topic or one of its subtopics, the reader uses the bank's easiest-first rank and stars for that **same primary packet**. A supporting placement without its own rank is available under **Unranked** and sorts after ranked questions. There are zero missing course or primary-packet ratings in this export. Ties and ties among unrated questions use ascending canonical ID. Random picks a position without reordering the list. Changing topic can retain the current question if it still qualifies. These are teaching estimates for a learner who has studied the syllabus and practised standard exercises. They have no calibration against observed success rates.

Seven hundred questions have multiple topic placements. Each uses one canonical ID for completion and one draft per part across all placements. Editing a response invalidates its displayed mark. Drafts, checks and completion use local browser storage with an in-tab fallback. Input has spellcheck disabled, the form has no named submission fields, and **Check** runs in the browser. The journey test observed zero external requests and zero requests carrying a body. [Browser results](student-practice/browser.json)

## Reconciliation and release boundary

| Input | Revision or fingerprint |
|---|---|
| Website main base | `57a07529901f9f98f8f1448f2d5a4f327c557149` |
| Phase 1 website preview | `e4a3595033aabe2b229e1f0001153c5424260814` on `feature/topic-first-practice` |
| Phase 1 bank release and WebP library | `bb569875413add49` and `4007135d3c35861e630f` |
| Website standards audit | `ec4f1fe89ba4afc14c08383d02ea8dd33e2447d7`, after packet-index revision `d5ad536` |
| Exam-bank main base | `60b33682221d6a8fefd5577a3af56eda3e02a0ea` |
| Exam-bank standards audit | `e49c17f61281883a32004b2135ff3382109ad9cf`, after packet-index revision `99caf4f` |
| Active private catalogue manifest SHA-256 | `1c025f9eb03ae17673667786f03aba153cce64d290a014c8d661229fd676f91f` |
| Tested website implementation | `6c48fffcf847d34e1a725bf7e603cce8b9f38ff7` |
| Exam-bank marking and evidence revision | `9be9b0651392e8e00997b424268e2d640edf7c94` |

The original checkouts are `/Users/sbrooker/repos/Rock-Paper-Scissors` and `/Users/sbrooker/repos/exam-bank-pipeline`. Their configured remotes are `git@github.com:ColourFour/Rock-Paper-Scissors.git` and `git@github.com:ColourFour/exam-bank-pipeline.git`. Both had local work on main. Separate worktrees in this delivery's `outputs` directory start at the audit commits, through the local review checkouts in the earlier delivery. The source catalogue is the 447-paper, 3,885-question export under the hydrated bank's `output/standards-audit/catalog`. The reader uses the new website manifest, compact family index and paper details. Old hashed shards are not counted as additional questions.

Phase 1 and the audit shared 2,329 IDs. All 2,902 audited website IDs retained their marks, placements, both previous asset paths, scheme availability, topic stars, whole-question stars and existing verified-text coverage. Two phase 1 IDs were restored using their lossless question/scheme pairs after visual source review. The old published question pixels for those IDs were ambiguous. All four recovered WebPs matched their bound producer crops in dimensions and RGB pixels. There are 463 other phase 1 IDs outside the candidate. Of those, 396 have ambiguous legacy question pixels, 62 sit outside current packets and five have a published crop hold. They remain available in the separate local phase 1 preview. The candidate admits no ID outside the earlier website inventories. [Reconciliation results](student-practice/reconciliation.json) · [Local phase 1 preview](http://127.0.0.1:8197/baseline/Rock-Paper-Scissors/)

The landing artwork uses phase 1's responsive WebPs. The eight quotes, Court of Proof route, contact link, paper and marks filters, daily seen history and print action remain. No deployment, external data submission, remote branch or merge was part of this work.

## Pilot source checks

| Question | Question paper | Mark scheme | Reviewed scope |
|---|---|---|---|
| November 2009 9709/12 Q1 | p. 2 | p. 4 | Two integrated terms, use of the given point, constant of integration |
| June 2021 9709/11 Q3 | p. 4, both parts | p. 7 | Three independent expansion terms, then expansion of the second factor, coefficient pairing and accuracy |
| June 2021 9709/11 Q4 | p. 5 | p. 7 | Labelled tangent graph and three independent readings, including equivalent π forms |
| March 2025 9709/12 Q7 | pp. 8–9 | p. 14 | Identity proof in (a), followed by guided self-check for the dependent equation in (b) |

For March Q7 the visual comparison restored the leading coefficient 3, the identity symbol, the fraction, the powers, both mark totals, “Hence” and the strict interval 0° < θ < 270°. The old extraction corrupted the first expression. The new question has no diagram and requests no question scan on entry. The March mark-scheme PDF matched the historical SHA-256. The two November 2009 comparison PDFs have different file digests from the producer copies. Their printed item and marking row were compared directly with the site scans. Both sets of digests are retained as distinct evidence. No source PDFs are included in the student runtime. [Page and digest ledger](student-practice/pilot-source-pages.json) · [Cambridge March scheme, p. 14](https://dynamicpapers.com/wp-content/uploads/2015/09/9709_m25_ms_12.pdf#page=14)

## Marking results and limits

**31 author-marked synthetic responses matched all 101 expected criterion decisions.** Twenty decisions across eight responses deliberately required self-check. The fixtures exercise rearranged factors, a reversed identity proof, a definite-integral method, equivalent π forms, incomplete evidence and arithmetic slips. A supported part can still produce an unresolved criterion. The display gives confirmed marks and the remaining decisions, with a worked solution and the matching scheme. It does not convert an unresolved decision to zero. [Executable response fixtures](../scripts/check-marking.cjs)

| Response | Result |
|---|---|
| P1 opening question, correct integral and point substitution | 4/4 |
| Same working, constant evaluated as 3 | 3/4 |
| Same question, correct final curve alone | Two integrated terms confirmed, substitution and constant referred for self-check |
| June Q3(b), correct square and all coefficient pairs, final value 11053 | 2/3, with the expansion and method marks identified |
| June Q3(b), same working with 11043 | 3/3 |
| March Q7(a), copied printed identity alone | 0/3. The given result earns no proof credit on its own |
| March Q7(b), any response | Four guided criteria, including the dependent second-angle method mark. No automatic total |

During development, a repeated coefficient pair was referred for review even though it clearly supplied only one distinct pair. The checker now distinguishes repeated pairs from two separate contributions. Final fixture disagreements were zero. These fixtures and the rule implementation share an author. Independent scripts marked by a separate assessor were unavailable. Independent disagreements therefore have no denominator. No students were observed. Free-form prose, unrecognised equivalent algebra, unexpected methods, ambiguous follow-through and the 2,900 questions beyond the marking pilot have no measured grading accuracy. No inference about classroom performance follows from the fixture pass rate.

## Browser and cold-load measurements

Playwright exercised all four course links, the default order, a level change, 27 topic choices and 90 topic–subtopic choices. It checked the P1 opener through **Check**, keyboard access, mark allocation, a proof with “Hence”, deferred scans, isolated figures, held schemes, reload persistence, shared completion across tabs and shared drafts across placements. CSS viewport widths were 320, 390, 768 and 1,440 pixels. Compact catalogue identities and links were checked against every full record. The inherited catalogue regression suite also passed. Five exam-bank standards tests passed. The complete historical pipeline suite, physical phones, screen-reader observation and student observation were outside this run.

Each cell below shows **phase 1 → candidate**, median of three fresh Chrome contexts. The benchmark made 36 runs on the same loopback server, with browser caching disabled, gzip level 6, 40 ms network latency, 10 Mbit/s down and 2 Mbit/s up. Desktop used 1440 × 960 at DPR 1. Phone emulation used 390 × 844 at DPR 2 with touch. CPU was unthrottled. The test ran on arm64 macOS 27.2.1 (26B131), Node 22.16.0, Playwright 1.62.1 and headless Google Chrome 158.0.8127.37.

| Device and view | Requests | Transfer bytes | Usable ms | Layout shift |
|---|---:|---:|---:|---:|
| Desktop home | 3 → 3 | 19,987 → 19,082 | 171 → 153 | 0 → 0 |
| Phone home | 3 → 3 | 34,229 → 33,324 | 164 → 158 | 0 → 0 |
| Desktop, same March Q7 | 5 → 8 | 33,644 → 50,299 | 313 → 261 | 0 → .0044 |
| Phone, same March Q7 | 5 → 8 | 33,644 → 50,299 | 309 → 252 | 0 → 0 |
| Desktop, home to first P1 question | 10 → 11 | 59,582 → 69,555 | 665 → 456 | 0 → 0 |
| Phone, home to first P1 question | 10 → 11 | 73,824 → 83,797 | 688 → 468 | 0 → 0 |

The home metric waits for the illustration and course navigation. The matched direct link waits for the printed question image and reveal control in phase 1, or verified text and **Check** in the candidate, followed by an animation frame. In the journey measurement Playwright selects P1 from home, then uses the phase 1 **Practise all** action where required. This measures the two actual paths, which lead to different default questions. The figures include all requests under the site prefix, including headers. CLS uses Chrome's session windows, excludes recent input and allows 650 ms to settle. The journey uses the highest per-document window. The candidate adds marking code and richer topic routing. On the phone it used 9,973 more bytes and reached the first question 220 ms sooner. These are loopback measurements with simulated network conditions. [All runs and per-resource transfer sizes](student-practice/cold-load.json)

## Reproduce on this machine

The folders below refer to this delivery. Keep the local server running in its own terminal. The PDF comparison folder contains the privately retrieved files. For a fresh verification of those files, retrieve the November 2009 [question paper](https://pastpapers.papacambridge.com/directories/CAIE/CAIE-pastpapers/upload/9709_w09_qp_12.pdf), [mark scheme](https://pastpapers.papacambridge.com/directories/CAIE/CAIE-pastpapers/upload/9709_w09_ms_12.pdf) and the [March 2025 mark scheme](https://dynamicpapers.com/wp-content/uploads/2015/09/9709_m25_ms_12.pdf) there using the original filenames. The verifier checks the recorded digests before accepting them.

```sh
RUN=/Users/sbrooker/Documents/Codex/2026-11-27/referenced-chatgpt-conversation-this-is-an-3
SITE="$RUN/outputs/Rock-Paper-Scissors"
BANK="$RUN/outputs/exam-bank-pipeline"
SOURCE=/Users/sbrooker/repos/exam-bank-pipeline
CAT="$SOURCE/output/standards-audit/catalog"
BASE=/Users/sbrooker/Documents/Codex/2026-11-27/referenced-chatgpt-conversation-this-is-an/outputs/practice-site
LIB="$BASE/data/library/4007135d3c35861e630f"
PY="$SOURCE/.venv/bin/python"
export NODE_PATH=/Users/sbrooker/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export CHROME_BIN="$CHROME_PATH" REVIEW_ORIGIN=http://127.0.0.1:8197

cd "$SITE"
"$PY" "$BANK/scripts/verify_practice_pilot.py" --source "$SOURCE" --catalog "$CAT" --phase "$LIB" --comparison-dir "$RUN/work"
"$PY" scripts/build_practice_index.py --catalog "$CAT" --audit "$RUN/work/candidate-audit.json"
"$PY" scripts/build_practice_index.py --catalog "$CAT" --audit "$RUN/work/candidate-audit.json" --check
"$PY" scripts/compare-practice-inputs.py --phase "$LIB" --catalog "$CAT" --audit "$RUN/work/candidate-audit.json"
"$PY" scripts/check-practice-coverage.py > "$RUN/work/reproduced-coverage.json"
cmp "$RUN/work/reproduced-coverage.json" reports/student-practice/coverage.json
node scripts/check-marking.cjs
(cd "$BANK" && PYTHONPATH="src:$SOURCE/output/standards-audit/math-runtime" "$PY" -m pytest -q tests/test_practice_standards.py)

# Start only if the preview server is not already running.
node scripts/review-server.mjs "$SITE" "$BASE" 8197
```

In another terminal with the same environment and site directory, run the browser checks and benchmark. The measurement writes new results to the private work folder.

```sh
node scripts/check_practice_browser.cjs
node scripts/check-student-journey.cjs
node scripts/measure-practice.cjs "$RUN/work/reproduced-cold-load.json"
```

The build used Python 3.13.4 and Pillow 12.2.0. Browser timings will vary. The build check compares the active generated files byte for byte.
