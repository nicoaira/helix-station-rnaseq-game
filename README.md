# Helix Station: The RNA Trail

**Status (2026-12-03)** · Playable classroom release

Helix Station is a browser-based, top-down RPG for teaching bulk RNA sequencing (RNA-seq) to undergraduate biomedical science students. As a trainee, you follow a rack of samples from the lab bench through sequencing and data analysis. Station keepers guide you through each task, and the course instructor can unlock later acts as the class progresses.

[Play at helixstation.quest](https://helixstation.quest) · [Repository](https://github.com/nicoaira/helix-station-rnaseq-game) · [Course map and learning outcomes](docs/pedagogy/course-map.md)

![The trainee meets Dr. Vega in the Docking Bay](app/packages/client/src/assets/landing/docking.webp)

## What you do

1. **Prepare and sequence libraries.** Visit the Library Bench, use Magic Microscope animations to see what happens to the molecules, and follow the prepared libraries through sequencing.
2. **Work with the reads.** Carry the data drive between stations. In the simulated terminal, run FastQC, Trim Galore, STAR, and Salmon by hand and check the outputs against each station’s requirements.
3. **Automate the workflow.** Prepare the samplesheet and parameters for Nextflow. Launch `nf-core/rnaseq` to turn reads into counts and inspect a MultiQC report before moving on to analysis.
4. **Interpret the results.** Fill in short R scripts for the DESeq2 analysis, read a volcano plot, and explore pathways. Return to the Command Deck to launch `nf-core/differentialabundance` and see how a pipeline automates the analysis steps.

The study uses simulated reads to teach how library preparation, sequencing quality, and batch effects can influence analysis. The browser terminal checks the commands you type and plays back recorded tool and pipeline runs. FastQC and MultiQC generated the downloadable reports from the simulated reads. The classroom differential-expression results come from DESeq2 analyses prepared for the game. [Dataset documentation](app/tools/dataset-sim/README.md) · [Analysis provenance](docs/architecture/decisions/ADR-0032-display-analysis-provenance.md)

## Classroom play

Students sign in with Google on the hosted site. They begin with access to Act I and can resume a saved expedition on another device. Instructors can unlock later acts and preview individual stations for demonstrations. Students can revisit guides, tool manuals, and Magic Microscope scenes in the Lab Notebook and save the class slides as a PDF. [Classroom setup](app/README.md#google-sign-in-and-class-access) · [Lab Notebook slides](docs/architecture/decisions/ADR-0030-class-slides.md)

## Inside the station

| Meet the crew | Look inside library preparation |
| --- | --- |
| ![Phred greets the trainee at the QC Observatory](app/packages/client/src/assets/landing/crew.webp) | ![The Magic Microscope shows sequencing adapters attached to a library fragment](app/packages/client/src/assets/landing/microscope.webp) |

| Carry the data drive | Read a real FastQC report |
| --- | --- |
| ![The trainee carries a data drive beside the Conduit](app/packages/client/src/assets/landing/drive.webp) | ![The in-game FastQC report displays per-base sequence quality](app/packages/client/src/assets/landing/qc.webp) |

| Run Trim Galore by hand | Launch a Nextflow pipeline |
| --- | --- |
| ![The Trim Galore terminal sits beside the station’s checklist](app/packages/client/src/assets/landing/terminal.webp) | ![The terminal displays a successful nf-core/rnaseq run](app/packages/client/src/assets/landing/pipeline.webp) |

| Visit the Command Deck | Interpret differential expression |
| --- | --- |
| ![Both pipeline panels are lit on the Command Deck](app/packages/client/src/assets/landing/deck.webp) | ![An in-game volcano plot displays differential-expression results](app/packages/client/src/assets/landing/results.webp) |

## Run locally

Use Node.js 24 and pnpm 10. From the repository root, install the workspace and start the developer preview.

```bash
pnpm -C app install
pnpm -C app --filter @ttt/client exec vite --mode e2e
```

Open the URL Vite prints. The `e2e` mode lets you preview the game without setting up a Google account. For classroom sign-in, builds, and hosting, follow the [application setup guide](app/README.md#google-sign-in-and-class-access).

```bash
pnpm -C app verify       # Typecheck and run unit and content tests
pnpm -C app build        # Build the classroom client
pnpm -C app screenshots  # Recapture the landing page and README images
```

## Project guide

The client uses Phaser for the station, React for the interface, xterm.js for the simulated terminal, and ECharts for interactive plots. The hosted classroom release uses Cloudflare Workers and D1 for Google sign-in, progress saves, and instructor access controls.

| Where | What you’ll find |
| --- | --- |
| [Application guide](app/README.md) | Workspace layout, local account setup, generated data, and hosting |
| [Course map](docs/pedagogy/course-map.md) | Learning outcomes and station activities |
| [World bible](docs/lore/world-bible.md) | The station layout, crew, and story |
| [Science reference](docs/science/facts-ledger.md) | Sources and teaching simplifications |
| [Architecture decisions](docs/architecture/decisions/) | Design, implementation, and classroom decisions |
| [Documentation index](docs/README.md) | Design, pedagogy, research, and other project documentation |
