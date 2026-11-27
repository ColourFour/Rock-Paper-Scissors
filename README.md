# CAIE 9709 Practice Page

This repository is only the GitHub Pages deployment repo for:

```text
https://colourfour.github.io/Rock-Paper-Scissors/
```

The root landing page is preserved in `index.html`. The old extraction pipeline, generated practice app, and generated image exports have been removed from this repo.

The extraction pipeline now lives in the newer `exam-bank` project. Future updates should be copied into this repo from that project's clean static export, not generated here.

## Practice catalogue

The review branch reads the versioned practice manifest and one subject index per visit. The four existing pages support primary and secondary topics, subtopics, marks, packet difficulty and stable question links. Reviewed or eligible native text appears alongside required diagrams. Other questions open as scans.

The landing page and Court of Proof remain available at their original addresses. For generation, compatibility, sample URLs and local browser checks, see [Rebuild notes](REBUILD_NOTES.md).


### Multitopic practice

Each question has one permanent ID. The topic selector includes it under each assigned topic, and each topic shows its own subtopics. The card lists the placements and any parts that were identified. A provisional label means the subtopic still needs independent confirmation.

Use **Mark complete** after finishing a question. The same question shows **Completed ✓** in every topic and after reopening the page in the same browser profile. Press the button again to clear it. Today's **Seen** list continues to support PDF export. Difficulty stars refer to the original primary packet.
