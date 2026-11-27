# Rebuild the practice pages

The student pages read `data/practice-v1/manifest.json`. Each page loads its own family index. A paper detail shard supplies eligible transcriptions. Question scans use their existing step-3 URLs. The solution opens on demand.

## Refresh from the producer

Run these commands from this repository. Set the three paths to the review checkout of the producer, its hydrated exam-bank data, and a private output folder outside the website. Use the producer's Python environment for the first command.

```sh
python "$BANK_CODE/scripts/export_practice_catalog.py" --source "$BANK_SOURCE" --out "$PRIVATE_CATALOG"
python3 scripts/build_practice_index.py --catalog "$PRIVATE_CATALOG" --audit "$PRIVATE_CATALOG/site-audit.json"
python3 scripts/build_practice_index.py --catalog "$PRIVATE_CATALOG" --audit "$PRIVATE_CATALOG/site-audit.json" --check
```

The public builder reads the existing step-3 bank as its inventory of published questions. It checks source identity, recorded crop issues, duplicated pixels and scheme evidence. The source-bearing catalogue belongs outside the Pages repository. The output contains family and paper JSON, paths to existing images and eligible transcriptions. A new paper can enter the private catalogue as soon as extraction and the global packet run finish. Public inclusion also requires corresponding published assets.

The public manifest is written last. Its filenames include content hashes. Review the changed manifest and its referenced shards together. Previous hashed shards can support already-open pages during an update.

## Try locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

From the local homepage, open P1, P3, P4 or P5. A selected question has a shareable `?q=` address. Part links appear beside aligned, displayed transcriptions. For example, `p1/?q=caie-9709-2008-s-01-q05#part-ii` includes the circle diagram. The P3 modulus example is `p3/?q=caie-9709-2010-s-31-q01`.

The difficulty selector uses 1–5 stars within the primary topic packet. “Suggested” identifies an existing candidate skill mapping. “Unclassified” means there is no eligible subtopic for that entry. A solution marked “under review” has no active answer link in this view.

## Compatibility and checks

Existing page URLs, paper/topic/marks filters, daily seen-question IDs and print export continue to work. Historical easy/medium/hard URLs open the original percentile-based collection. Append `?legacy=1` to open the original view explicitly. The old ingest script and step-3 assets remain available. An installation with no new manifest falls back to the original loader for collection browsing.

With Playwright and Chromium available, run `node scripts/check_practice_browser.cjs`. Set `CHROME_BIN` to use an installed Chrome executable. The check starts a temporary loopback server, opens five actual questions and exercises the student controls. The existing Pages workflow still publishes from main.
