# Rebuild the difficulty-first preview

The committed site can run directly from this checkout with Node 22.

```sh
node scripts/review-server.mjs . - 8197
```

Open [the local preview](http://127.0.0.1:8197/Rock-Paper-Scissors/). The server binds to loopback and serves the site's static runtime paths. To include the phase 1 baseline, replace the dash with its checkout path. Opening the HTML as a file does not support the catalogue fetches.

Each course preloads its content-addressed reader index. The index provides difficulty, routing and scan paths. Only the selected paper's detail shard loads when its text or marking guidance is needed. The full family shards and manifest remain available for audits. Historical percentile links show a notice and open the reviewed selection. Direct legacy question IDs and canonical IDs are supported within that selection. Today’s seen list still supports print export.

After a bank review, regenerate from the private standards catalogue using Pillow. The default presentation review path points into a sibling exam-bank-pipeline checkout. Pass `--reviews` to select another location.

```sh
python3 scripts/build_practice_index.py --catalog "$PRIVATE_CATALOG" --reviews "$PILOT_REVIEWS"
python3 scripts/build_practice_index.py --catalog "$PRIVATE_CATALOG" --reviews "$PILOT_REVIEWS" --check
python3 scripts/check-practice-coverage.py
node scripts/check-marking.cjs
```

The builder checks the old public inventory, site and bank pixel bindings, held crops and scheme status. The private hydrated producer and the two adjudicated phase 1 pairs provide the provenance for the new records. Existing hashed shards can support already-open pages. The repository's deployment workflow continues to target main.

The [verification report](reports/student-practice.md) includes exact local paths, the retained comparison PDFs, browser commands, measured results, grading boundaries and the deterministic order used by the reader.
