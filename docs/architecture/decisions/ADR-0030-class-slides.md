# ADR-0030 — Class slides: the Lab Notebook's explanations as a PDF to keep

Status: **ACCEPTED** (2026-12-02; the instructor approved shipping the Lab
Notebook's class-slides PDF export).

## Context

The explanations live in the game: the illustrated guides, the Magic
Microscope scenes and the tool manuals. After class, a student can reopen them
only inside the game, from the Lab Notebook's library and Microscope shelf
([ADR-0012](ADR-0012-world-and-explanations-pass.md)). The instructor wants
students to be able to keep them as study material, shaped as slides. The
animations should become a few pictures, not one slide per frame.

The solution has to:

- work offline and through Wi-Fi loss (AGENTS.md §3.6);
- add no third-party service, font or CDN (§3.7);
- keep the text exactly as the game shows it, with no new science (§3.1–3.3);
- keep player-facing text as data (§3.4);
- avoid hand-maintained generated files (§3.8).

Options considered:

1. **A print view in the game, saved with the browser's "Save as PDF".**
   It needs no new dependency. The pictures stay vector drawings, and the
   slides always match the content and the student's progress. It costs two
   clicks in the print window (choose "Save as PDF", then save).
2. **PDFs prebuilt at build time** (Playwright's `page.pdf()`), served as
   static files. A student gets the file in one click. But the build would
   need Chromium, or binary PDFs would be committed and go stale with every
   content change. A prebuilt file also cannot follow a student's progress.
3. **A PDF or PPTX library in the client** (jsPDF, pptxgenjs). This adds a
   dependency, the SVG scenes come out poorly, and the layout would be written
   twice.
4. **A downloaded HTML file.** Students would get a web page rather than
   slides. The scenes' animated state, the styles and the fonts would all have
   to be packed into the file.

## Decision

1. **Where.** The Lab Notebook has a "Class slides" section. Its button opens
   a full-screen view of the slides, which are 16:9 (297 × 167 mm, the width of
   A4 landscape). "Save as PDF" opens the browser's print window. The print
   style prints only the slides, one per page, keeping their backgrounds. The
   page title, "Helix Station class slides", names the PDF. Back or Esc returns
   to the Notebook.
2. **What, in which order.** The slides follow the stations in the order of
   the path. Each station brings:
   - its guides' slide pages, unchanged (the same renderer as in the game);
   - each Microscope scene as its stored pictures (point 3);
   - its console's guides: the console guide, the task guides and the
     "Deeper" guides (marked as such).

   The tool manuals form a last section. Every guide, scene and manual
   appears once, where it is first met. A cover shows how much of the course
   the slides hold, the date, and the contents with page numbers; each entry
   links to its section, in the view and in the saved PDF. A long
   manual section is split over two slides. A manual with Basic and Advanced
   views has separate slides for each, regardless of the reader's saved view.
3. **Stored pictures, not frames.** Each scene in `microscope*.yaml` has a
   `handout` list: the steps whose end picture becomes a slide. A picture is
   the end state of that step, the same picture reduced-motion mode shows.
   Each picture carries the captions, notes and parameter chips of the steps
   since the previous picture, so every caption is printed exactly once. The
   pictures were chosen by hand on the dev page `/stills.html`. A picture is
   kept wherever the drawing changes in a way that later pictures do not keep,
   and no slide carries more than 120 words of captions (§3.5). A caption that
   describes a state the picture no longer shows gets its own picture (science
   review 2026-12-02: PCR cycles, sbs zoom-out, BRAF's normal signal). The 32
   scenes have 169 steps and keep 81 pictures. `crossCheck` validates the
   lists, and a content test checks the word limit and that each caption
   appears once. A picture prints only the labels it shows: text that is
   invisible at that step is left out, so the PDF's search, copy and screen
   readers do not find labels of other steps.
4. **Who gets what.** The same rule as the Notebook's Microscope shelf:
   - the stations a student has finished;
   - the stations without a checkpoint, once the expedition has started;
   - the overview scene only after the Volcano, because it names the genes
     found there;
   - every station for the Station Director.

   A station not reached yet leaves its guides and scenes to a later station
   that shows them again. Nothing is uploaded or stored, and no new data is
   collected (§3.7, §9).
5. **No `simplifies` note** on the slides: the instructor removed it from the
   scenes on 2026-11-23 (ADR-0012).
6. **Readable on paper.** If a slide's text is too long, it shrinks to fit
   (CSS zoom). The e2e test `e2e/class-slides.spec.ts` fails if any slide
   needs less than 80 % (12 px, about 9 pt printed) or still overflows. It
   also prints the whole course to PDF and checks there is one page per
   slide and a link for each contents entry.

## Consequences

- No dependency, no build step, no stored binary files. The slides change
  with the content, and their text is the game's own text.
- A student saves the PDF themselves from the print window. The hint in the
  toolbar says to choose "Save as PDF". Print windows differ between
  browsers; the PDF output is tested in Chromium. The whole course is 164
  pages (about 10 MB). A student who has finished half the course gets
  about half of that.
- When a scene's steps change, its `handout` list must be checked again. The
  content check catches a list that is out of range or misses the last step,
  and the content test catches a slide over 120 words.
- Prebuilt PDFs (option 2) can be added later on top of the same view, for
  example a whole-course PDF for the course page. It would be made the way the
  e2e test makes its PDF.
- Not on the slides: NPC dialogue, quizzes, and the student's own decisions
  and results (the Notebook's experiment table).
