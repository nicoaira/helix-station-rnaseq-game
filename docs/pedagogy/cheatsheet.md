# Cheatsheet: every answer and command that finishes the game

> Generated 2026-11-24 by `app/tools/content-report/cheatsheet.py` from the content files (`app/packages/content/data/`) and the scenario packs. Do not edit by hand: rerun the script after content changes.

The instructor's copy: it holds every answer, so keep it away from students. It is not part of the classroom build.
Stations are listed in the order of the path. Each one starts with a short explanation of what it teaches.

## How the game lets you go on

- A gold marker shows where to go next; the Lab Notebook (key N) has the station map. Talk with E or Space, or click.
- **A station with a computer is three short visits** (since 2026-11-23): the character explains, the computer opens its terminal at once, and the character then asks about the result. The computer is locked until the character has explained the task; the gold marker always shows which of the two is next. Dr. Vega stands beside whichever of her stations is next.
- **Next** goes to the next step; on the last step of a visit the button reads **Finish**. The checkpoint is given at the end of the last visit.
- **Info pages and charts**: nothing to do.
- **Questions**: the answer below is the correct one. A wrong answer shows why it is wrong and still lets you go on.
- **Decisions**: no wrong answer; the choice is recorded in the Lab Notebook.
- **Guides**: turn every page. **Magic Microscope**: press Step until the last step. Next waits for both.
- **Consoles**: Finish waits until every listed command has run.
- At a console: ↑ brings back the last command, Tab completes a file name, `clear` empties the screen, and the hint button gives one more hint each time (the last one is the full answer). `edit FILE` opens a file in the built-in editor.
- Steps marked *Advanced only* appear when the Simple / Advanced switch is on Advanced; the class route skips them.
- To start in the middle: the title screen has "Jump to a station" (instructor preview), which starts solo with all earlier checkpoints done. Its design "crossed" is the tube split of every game.

## The path at a glance

| # | Station | Talk to | Where | Checkpoint | What you do (class route) |
|---|---|---|---|---|---|
| 1 | Welcome aboard | Dr. Vega (Station Director) | Docking Bay (Bench Deck) | — | 1 question |
| 2 | The sample tubes | Sample table | Briefing Corner (Bench Deck) | `alloc` | reading only |
| 3 | Building the library | Liga | Library Bench (Bench Deck) | `ligation` | 1 question |
| 4 | Amplifying the library | Polly the thermocycler | PCR Station (Bench Deck) | `pcr` | 1 question |
| 5 | Sequencing by synthesis | The Lumen sequencer | Sequencing Core (Bench Deck) | `fastq` | 1 question, your index pairs |
| 6 | Your reads have landed | Dr. Vega | Launch Bay (Flow Deck) | `reads` | 2 questions, console commands |
| 7 | FastQC, by hand | Phred | QC Observatory (Flow Deck) | `qc` | 1 question, console commands |
| 8 | Trim Galore, by hand | Cutter | Trimming Mill (Flow Deck) | `trim` | 2 questions, console commands |
| 9 | STAR, by hand | Nav | Alignment Starfield (Flow Deck) | `align` | 3 questions, console commands |
| 10 | Salmon, by hand | Salma | Salmon Run (Flow Deck) | `quant` | 1 question, console commands |
| 11 | Teach the Flow Engine | Dr. Vega | Control Room (Flow Deck) | `auto` | 1 question, console commands |
| 12 | The whole experiment at once | The MultiQC wall | Control Room (Flow Deck) | `pca` | 2 questions, a decision |
| 13 | DESeq2, by hand | The Oracle of Dispersion | Oracle of Dispersion (Observatory Deck) | `design` | 2 questions, console commands |
| 14 | The FDR Gate | The Twin Wardens | FDR Gate (Observatory Deck) | `fdr` | 2 questions |
| 15 | The volcano plot, by hand | Dr. Vega | The Volcano (Observatory Deck) | `volcano` | 1 question, console commands, genes to click |
| 16 | Enrichment, by hand | Dr. Vega | Pathway Gardens (Observatory Deck) | `enrich` | 1 question, console commands |
| 17 | Teach the Flow Engine, again | Dr. Vega | Council Chamber (Observatory Deck) | `autode` | 1 question, console commands |
| 18 | The Council Chamber | Haste Lab hologram | Council Chamber (Observatory Deck) | `launchkey` | 1 question |

## Act I — Bench Deck

The wet lab: from the question to a pair of FASTQ files per sample. No terminal yet: dialogue, Magic Microscope scenes, questions and decisions (no bench exercises since 2026-11-23, ADR-0013). It ends at the sequencer's workstation, with the data drive.

### 1. Welcome aboard

Where: **Dr. Vega (Station Director)**, Docking Bay. Gives no checkpoint.

> Sets the question, starting with a Microscope scene on BRAF, BRAF V600E and what the drug does. A drug that blocks BRAF V600E stopped the growth of two melanoma cell lines; after some weeks some cells grew again (resistant). Their DNA shows no new mutation, so the expedition compares the amount of RNA of every gene between sensitive and resistant cells of the same two lines: 2 lines × 2 conditions × 2 replicates = 8 tubes.

1. Read: "Welcome aboard Helix Station".
2. **Magic Microscope: BRAF, the stuck switch, and the drug that blocks it** (6 steps). Press Step until the last one: Next waits for it.
3. Read: "The puzzle", "Not in the DNA".
4. **Question** (Dr. Vega): We have the regrown, resistant cells of each line. What else must we sequence to find out what changed in them?
    - **Answer: The sensitive cells of the same two lines, also grown with HXS-6014.** (third of 4 options)
    - Why: Each line then gives samples grown the same way, with the drug, that differ mainly in one thing: whether the cells became resistant. Comparing each line with itself accounts for the many differences between the lines.
5. Read: "Two dishes of each".
6. **Magic Microscope: The question: which genes change, and by how much?** (7 steps). Press Step until the last one: Next waits for it.
7. Read: "How to move".

### 2. The sample tubes

Where: **Sample table**, Briefing Corner. Gives checkpoint `alloc`.

> The eight tubes are already shared out between the two partners (nothing to choose since 2026-11-24, ADR-0014): tubes 1, 3, 5 and 7 with Kit A, tubes 2, 4, 6 and 8 with Kit B. The game does not mention the batch effect here. For the instructor: the kit is a batch, and this split decides the numbers of the later stations (PCA, DESeq2, the Council); see the table below.

1. Read: "Eight tubes, two pairs of hands".
2. **The tube split (fixed).** Kit A: tubes 1, 3, 5, 7. Kit B: tubes 2, 4, 6, 8. In solo play the trainee has Kit A and the partner Kit B.
    - Each kit gets one culture of every cell line and condition, so the kit is not tied to the cell line or to the condition, and DESeq2 can separate the three.
    - The eight tubes: 1 = HM27 sensitive rep1; 2 = HM27 sensitive rep2; 3 = HM27 resistant rep1; 4 = HM27 resistant rep2; 5 = HM41 sensitive rep1; 6 = HM41 sensitive rep2; 7 = HM41 resistant rep1; 8 = HM41 resistant rep2.

    What the split gives later (real DESeq2 runs; genes with padj < 0.05, seven samples, tube 6 left out). The second row is the other split that "Jump to a station" can load:

    | Split | Kit A | Kit B | PC1 of the PCA separates | `~ condition` | `~ line + condition` | `~ line + batch + condition` |
    |---|---|---|---|---|---|---|
    | crossed (the game's split) | 1, 3, 5, 7 | 2, 4, 6, 8 | the kit | 317 | 631 | 2,529 |
    | blocked (preview only) | 1, 2, 3, 4 | 5, 6, 7, 8 | the kit and the cell line (the same thing in this split) | 589 | 2,736 | DESeq2 stops: the model matrix is not full rank |

    The class route asks for the first two designs only.

### 3. Building the library

Where: **Liga**, Library Bench. Opens after checkpoint `alloc`. Gives checkpoint `ligation`.

> RNA becomes a sequencing library in three steps, each shown in a Microscope scene: catch the mRNA by its poly(A) tail, cut it and copy it into double-stranded cDNA, then join the adapters to both ends.

1. Read: "Copies, not conversions", "Catching the messenger RNA".
2. **Magic Microscope: Catching messenger RNA** (5 steps). Press Step until the last one: Next waits for it.
3. Read: "Fragment and copy".
4. **Magic Microscope: From RNA to double-stranded cDNA** (5 steps). Press Step until the last one: Next waits for it.
5. *(Advanced only: the class route skips this step.)* Read: "Which strand?".
6. Read: "A meets T".
7. **Magic Microscope: Adapters meet the fragment** (5 steps). Press Step until the last one: Next waits for it.
8. **Question** (Liga): What do the adapters carry?
    - **Answer: Flow-cell binding sites, primer sites and the sample's indexes.** (first of 3 options)
    - Why: The indexes, one in each adapter, are how reads from different tubes can be pooled and sorted back out after sequencing.

### 4. Amplifying the library

Where: **Polly the thermocycler**, PCR Station. Opens after checkpoint `ligation`. Gives checkpoint `pcr`.

> PCR copies the fragments that carry an adapter on both ends, so that there is enough library to load on the sequencer. In ideal PCR each cycle doubles the copies in every sample, so the ratio of a gene's copies between two samples stays the same. Kits usually run 10 to 15 cycles: too few give too little library; too many add bias.

1. Read: "Doubling time!".
2. **Magic Microscope: PCR, cycle by cycle** (5 steps). Press Step until the last one: Next waits for it.
3. **Question** (Polly): Another gene has 3 times as many copies in the sensitive sample as in the resistant sample. I run 12 cycles on both samples. How do the two samples compare after PCR?
    - **Answer: The sensitive sample still has 3 times as many copies.** (second of 3 options)
    - Why: In ideal PCR, each cycle doubles the copies in both samples, so both grow by the same factor and the ratio stays the same. There is more DNA to sequence, in the same proportions.
4. Read: "How many cycles?".

### 5. Sequencing by synthesis

Where: **The Lumen sequencer** (who explains) and **Sequencer workstation** (the computer), Sequencing Core. Opens after checkpoint `pcr`. Gives checkpoint `fastq`.

> The libraries are pooled, bound to the flow cell and read one base per cycle (sequencing by synthesis). The two indexes sort the reads back to their samples (demultiplexing), and every base gets a Phred quality score. Then, at the workstation beside the Lumen, the team ticks the index pairs of its own tubes and copies their reads to the data drive, which it keeps to the end of the game.

1. Read: "Pool the libraries", "One base per cycle".
2. **Magic Microscope: Sequencing by synthesis** (9 steps). Press Step until the last one: Next waits for it.
3. Read: "Mixed in, sorted out".
4. **Magic Microscope: One run, many samples: sorting reads by index** (5 steps). Press Step until the last one: Next waits for it.
5. Read: "Your FASTQ files".
6. **Question** (The Lumen): A base has quality Q30. What is the chance that this base call is wrong?
    - **Answer: 1 in 1,000** (first of 3 options)
    - Why: Q = −10·log10(P). Q20 is 1 in 100, Q30 is 1 in 1,000, Q40 is 1 in 10,000.
7. Read: "Collect your reads".

    *Finish, then go to **Sequencer workstation** (the gold marker shows it). It was locked until now; it opens its screen at once.*

8. **Sequencer workstation — run H7SIMDSXX, sorted by index.** Tick the index pairs that are on your tube labels (the labels are on the same screen), then press the copy button. The order of the list changes from game to game; these are the eight to tick:
    - `CCGCGGTT+CTAGCGCT` (HM27_sensitive_rep1, UDI0001)
    - `TTATAACC+TCGATATC` (HM27_sensitive_rep2, UDI0002)
    - `GGACTTGG+CGTCTGCG` (HM27_resistant_rep1, UDI0003)
    - `AAGTCCAA+TACTCATA` (HM27_resistant_rep2, UDI0004)
    - `ATCCACTG+ACGCACCT` (HM41_sensitive_rep1, UDI0005)
    - `GCTTGTCA+GTATGTTC` (HM41_sensitive_rep2, UDI0006)
    - `CAAGCTAG+CGCTATGT` (HM41_resistant_rep1, UDI0007)
    - `TGGATCGA+TATCGCAC` (HM41_resistant_rep2, UDI0008)
    - A wrong tick costs nothing: the screen says how many ticked pairs are not on your tubes and how many of your tubes are missing.
    - Why: every read pair carries its sample's index pair, and that is how reads pooled on one flow cell are sorted back (demultiplexing). The other eight pairs belong to other libraries of the run. The data drive now holds the raw reads; it is carried by hand until the pipeline is automated and then stays in the top bar to the end of the game.

## Act II — Flow Deck: reads, quality, trimming

The first terminal stations. Each tool is run by hand, once, on a small practice file (the first 200,000 read pairs of tube 1).

### 6. Your reads have landed

Where: **Dr. Vega** (who explains) and **Launch Bay workstation** (the computer), Launch Bay. Gives checkpoint `reads`.

> A first look inside a FASTQ file, in the terminal: one read takes four lines, and the quality line stores Q + 33 as one character per base. From here on, every tool is run by hand once before anything is automated.

1. Read: "By hand first", "Your data drive".
2. **Magic Microscope: Inside a FASTQ file** (4 steps). Press Step until the last one: Next waits for it.

    *Finish, then go to **Launch Bay workstation** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Launch Bay workstation.**

    Type each command, then Enter:

    List the files the sequencer delivered, two per sample.
    ```bash
    ls -l fastq
    ```

    Look at one read.
    ```bash
    zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 4
    ```

    How many reads does that file hold? This counts its lines.
    ```bash
    zcat fastq/HM27_sensitive_rep1_1.fastq.gz | wc -l
    ```

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. **Question** (Dr. Vega): How many reads does the file fastq/HM27_sensitive_rep1_1.fastq.gz hold?
    - **Answer: 27,760,262** (first of 3 options)
    - Why: The file has 111,041,048 lines, and each read takes four of them, as you saw when you printed one read.
5. **Question** (Dr. Vega): In the first read of HM27_sensitive_rep1_1, base 1 has the quality character 'F' (ASCII code 70). What is its Phred quality?
    - **Answer: Q37 — the ASCII code minus 33** (first of 3 options)
    - Why: 70 − 33 = 37. Q30 is 1 error in 1,000 and Q40 is 1 in 10,000, so Q37 is about 1 in 5,000.
6. Read: "A practice file".

### 7. FastQC, by hand

Where: **Phred** (who explains) and **QC Observatory console** (the computer), QC Observatory. Opens after checkpoint `reads`. Gives checkpoint `qc`.

> Run FastQC by hand on the practice file, then see Phred's illustrated guide and the real reports for all 16 files. Sequence-content and duplication flags can be expected in RNA-seq. Compare the same checks across files and look for unusual quality flags or low read counts. Tube 6 is flagged as a suspect here; it still goes through the pipeline, and it is left out at the Control Room (ADR-0015).

1. Read: "I only ever pressed the button".
2. **Guide: FastQC: look before you analyse.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **QC Observatory console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: QC Observatory console.**

    **Run FastQC on the practice reads.**
    ```bash
    mkdir qc
    fastqc --outdir qc raw_reads/HM27_sensitive_rep1_1.fastq.gz raw_reads/HM27_sensitive_rep1_2.fastq.gz
    ```
    What the command has to do:
    - Check both read files of the practice sample (read 1 and read 2, in raw_reads/).
    - Put the reports in a folder called qc. FastQC does not create folders, so make it first.

    *Finish, then go back to **Phred** for the questions about what you found.*

4. Read: "How to read it".
5. **Magic Microscope: How to read a FastQC report** (5 steps). Press Step until the last one: Next waits for it.
6. *(Advanced only: the class route skips this step.)* Chart: the per-base quality of the practice file. Nothing to answer.
7. Read: "Reading a real report".
8. **The grid of the 16 real FastQC reports.** Click a row to open its report. Nothing to answer here, but look for the tube with a flag that no other tube has: the next question asks for it (tube 6).
9. **Question** (Phred): Before the reads go on: which tube's reports stand apart from all the others?
    - **Answer: Tube 6 (HM41_sensitive_rep2).** (third of 4 options)
    - Why: Only tube 6 fails Adapter Content, about three in four of its reads are duplicates (about half elsewhere), and it holds about 14 million read pairs, against 23 to 28 million. That makes it a suspect. These reports cannot say what went wrong in the tube.
10. Read: "A suspect, not a verdict".
11. *(Advanced only: the class route skips this step.)* **Question** (Phred): Sequence Duplication Levels warns or fails in the healthy files too, but your practice file, 200,000 reads of tube 1, passes. What is the most likely reason?
    - **Answer: A few genes make a large share of the mRNA, so their reads often repeat.** (first of 3 options)
    - Why: FastQC was designed for DNA, where each place in the genome is read about equally often. In RNA-seq, highly expressed genes give many identical reads, and the more reads a file holds, the more often a sequence comes back. That is why your 200,000-read practice file passes and the 25-million-read files do not.
12. *(Advanced only: the class route skips this step.)* **Question** (Phred): Most positions stay above Q30, with a small drop towards the end of the read. What does that tell you?
    - **Answer: Normal for Illumina reads — quality declines slightly along the read.** (first of 3 options)
    - Why: A gentle 3' drop is expected; a collapse below Q20 would worry us.
13. *(Advanced only: the class route skips this step.)* **Question** (Phred): In every report, FastQC's "Per base sequence content" module flags the first bases of the reads (a fail for read 1, a warning for read 2), because their A/C/G/T are uneven. Is such data bad?
    - **Answer: Not necessarily — this pattern is expected in RNA-seq.** (first of 3 options)
    - Why: Random primers favour some sequences, so the first ~12 bases of RNA-seq reads are uneven. Your files show it too, in every report. Interpret QC flags in context.

### 8. Trim Galore, by hand

Where: **Cutter** (who explains) and **Trimming Mill console** (the computer), Trimming Mill. Opens after checkpoint `qc`. Gives checkpoint `trim`.

> Trim Galore cuts adapter sequence and poor-quality ends, and removes pairs that become shorter than 20 bases. The questions teach how to read its report: most "reads with adapters" lost a single base.

1. Read: "The bits we glued on ourselves".
2. **Guide: Trim Galore: cut what is not biology.** Turn every page (Next page): Next waits for the last page.
3. Read: "The Mill needs your help".

    *Finish, then go to **Trimming Mill console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

4. **Console: Trimming Mill console.**

    **Trim the practice reads with Trim Galore.**
    ```bash
    trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC --output_dir trimmed raw_reads/HM27_sensitive_rep1_1.fastq.gz raw_reads/HM27_sensitive_rep1_2.fastq.gz
    ```
    What the command has to do:
    - Trim read 1 and read 2 together as pairs, read 1 first, so each read keeps its partner.
    - Tell Trim Galore which adapter to cut: AGATCGGAAGAGC, the letters you saw where the read ran on into the adapter.
    - Add no quality or length option: the default settings (quality 20, length 20) are what we want.
    - Write the results into a folder called trimmed.
    - Use 4 cores (4 processor cores work at once: faster).
    - Ask Trim Galore to check the quality of the trimmed reads when it has finished (a quality report in FastQC's format for each trimmed file).

    **Also needed: a look at a file.**

    Open the quality report of the trimmed read 1.
    ```bash
    open trimmed/HM27_sensitive_rep1_1_val_1_fastqc.html
    ```

    Worth doing, not needed to finish:
    - Read what was cut: cat trimmed/HM27_sensitive_rep1_1.fastq.gz_trimming_report.txt

    *Finish, then go back to **Cutter** for the questions about what you found.*

5. *(Advanced only: the class route skips this step.)* **Magic Microscope: Trimming the reads** (4 steps). Press Step until the last one: Next waits for it.
6. **Question** (Cutter): A read from HM27_sensitive_rep1_1 (its first 66 of 100 bases): ATTTTCAACCAGTAAATAGTTGCCACTGAGAAACTGACAGCCAGGAGTCTGTCAGATCGGAAGAGC… Bases 54 to 66 are AGATCGGAAGAGC. What does Trim Galore do with it?
    - **Answer: It keeps the first 53 bases, and the read pair stays in the data.** (first of 3 options)
    - Why: Everything from the adapter start (base 54) on is cut. 53 bases is well above the 20-base minimum, so the pair is kept. The insert was shorter than the read, so the sequencer read on into the adapter.
7. *(Advanced only: the class route skips this step.)* **Question** (Cutter): Your report says "Reads with adapters: 74,214 (37.1%)". Yet only 5,659 of the 200,000 reads (2.8%) contain the full adapter start. Why does Trim Galore report so many?
    - **Answer: It cuts even one base that matches the adapter's first letter, and 47,066 reads lost just one base.** (first of 3 options)
    - Why: With stringency 1, a read ending in A (the adapter's first letter) loses that base. About one read in four ends in A by chance, so the count is high and the loss is tiny.
8. **Question** (Cutter): Compare the two reports of read 1. "Per base sequence content" fails in both, for the first bases. After trimming there is something new: at the last position (100) not one read has an A. The adapter is AGATCGGAAGAGC. What …
    - **Answer: Trim Galore cut the last base of every read that ended in A, so the reads that are still 100 bases long never end in A.** (first of 3 options)
    - Why: The adapter starts with A, and Trim Galore cuts even one matching base at the read end. The red mark describes what the trimmer did, not a problem in the sample.
9. *(Advanced only: the class route skips this step.)* **Decision** (Cutter): Real numbers from the nf-core test data: a quality cutoff of 20 discarded 0.43% of read pairs as too short; a cutoff of 30 discarded 5.73%. Which cutoff would you choose for this good-quality run?
    - **Suggested: 20 (Trim Galore's default)**
    - Any option lets you go on: a decision is recorded in the Lab Notebook, not marked. A cutoff of 30 would discard about 13 times more read pairs of this good run, for little gain.

## Acts III–IV — Flow Deck and Observatory Deck

Alignment and counting by hand, then one pipeline run for all samples; after that the statistics, by hand in R, then a second pipeline.

### 9. STAR, by hand

Where: **Nav** (who explains) and **Alignment Starfield console** (the computer), Alignment Starfield. Opens after checkpoint `trim`. Gives checkpoint `align`.

> Fetch the reference (the genome sequence and its annotation, from the same GENCODE release), then align the trimmed reads with STAR, which splits a read across an intron when it spans two exons. The STAR index is ready-made.

1. Read: "Every read finds its place".
2. **Guide: STAR: find where each read came from.** Turn every page (Next page): Next waits for the last page.
3. Read: "Fetch the reference, then align".

    *Finish, then go to **Alignment Starfield console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

4. **Console: Alignment Starfield console.**

    **1. Download the gene annotation: a GTF file that says where each gene and exon lies on the genome.**
    ```bash
    wget -P genome https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/gencode.v50.annotation.gtf.gz
    ```
    What the command has to do:
    - Take it from GENCODE human release 50 (the page the button opens; check its title: "Release 50"). If GENCODE's home page shows a newer release, do not take that one.
    - In the table "GTF / GFF3 files", take "Comprehensive gene annotation", region CHR (the chromosomes), in GTF format.
    - Save it into a folder called genome (wget creates the folder).

    **2. Download the genome sequence: a FASTA file with the DNA letters of every chromosome.**
    ```bash
    wget -P genome https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/GRCh38.primary_assembly.genome.fa.gz
    ```
    What the command has to do:
    - The same release as the annotation (release 50). Genome and annotation must match.
    - In the table "Fasta files", take "Genome sequence, primary assembly (GRCh38)", region PRI (primary assembly).
    - Save it into the folder genome.

    **3. Unpack the two files.**
    ```bash
    gunzip genome/*.gz
    ```
    What the command has to do:
    - Unpack the two .gz files you downloaded into genome/. STAR's index builder cannot read .gz files, and you will look inside the files with head.

    **4. Align the trimmed reads to the genome.**
    ```bash
    STAR --genomeDir index/star --readFilesIn trimmed/HM27_sensitive_rep1_1_val_1.fq.gz trimmed/HM27_sensitive_rep1_2_val_2.fq.gz --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix aligned/HM27_sensitive_rep1. --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM
    ```
    What the command has to do:
    - Use the station's ready-made STAR index, in the folder index/star. It was built from the same two files you downloaded, so STAR does not ask for them here. The pipeline will ask for them later.
    - Align the two trimmed read files from trimmed/, read 1 first.
    - The read files stay compressed (.gz). Tell STAR which command prints them as text (you used it at the Launch Bay).
    - Make every output file name start with aligned/HM27_sensitive_rep1. (with the final dot). STAR creates the folder aligned if it is missing.
    - Write the alignments as a BAM file, unsorted.
    - Also write the alignments translated to transcript positions. Salmon needs that file.
    - Use 12 threads (12 processor cores work at once: faster).

    **Also needed: a look at a file.**

    Look at the first lines of the annotation.
    ```bash
    head -n 7 genome/gencode.v50.annotation.gtf
    ```

    Optional commands (detailed route; the station is complete without them):
    - Build a STAR index yourself.
      ```bash
      STAR --runMode genomeGenerate --genomeDir star_index --genomeFastaFiles genome/GRCh38.primary_assembly.genome.fa --sjdbGTFfile genome/gencode.v50.annotation.gtf --runThreadN 12
      ```

    *Finish, then go back to **Nav** for the questions about what you found.*

5. **Question** (Nav): STAR's summary of your run (Log.final.out) says: "Uniquely mapped reads % | 98.60%" and "% of reads mapped to multiple loci | 1.36%". What happened to that 1.36%?
    - **Answer: They fit several places in the genome equally well, and STAR reported each place.** (first of 3 options)
    - Why: Genes with close copies give such reads. STAR lists every place; later Salmon decides how to share them.
6. **Question** (Nav): A read starts at the end of exon 2 and finishes at the start of exon 3. What does STAR do with it?
    - **Answer: It splits the read, placing one part on each exon and jumping over the intron.** (first of 3 options)
    - Why: STAR is splice-aware: it places both parts and records the jump as a splice junction. In your run, reads were split like this 115,727 times, at 42,752 different junctions (the file SJ.out.tab).
7. **Question** (Nav): A colleague offers a GTF made for an older genome build. Can you use it with GRCh38?
    - **Answer: No — gene coordinates differ between builds.** (first of 3 options)
    - Why: Always pair a FASTA and a GTF from the same build and compatible releases.

### 10. Salmon, by hand

Where: **Salma** (who explains) and **Salmon Run console** (the computer), Salmon Run. Opens after checkpoint `align`. Gives checkpoint `quant`.

> Fetch the transcript sequences, then Salmon counts the reads of each transcript from STAR's transcript alignments. The counts (NumReads), not TPM, are what DESeq2 will need.

1. Read: "Sharing the ambiguous reads".
2. **Guide: Salmon: from alignments to counts.** Turn every page (Next page): Next waits for the last page.
3. Read: "One more file, then one command".

    *Finish, then go to **Salmon Run console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

4. **Console: Salmon Run console.**

    **1. Download the transcript sequences: a FASTA file with the sequence of every annotated transcript.**
    ```bash
    wget -P genome https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/gencode.v50.transcripts.fa.gz
    ```
    What the command has to do:
    - Take it from GENCODE human release 50 (the page the button opens; check its title: "Release 50").
    - In the table "Fasta files", take "Transcript sequences": all transcripts, not only the protein-coding ones.
    - Save it into the folder genome.

    **2. Unpack the file.**
    ```bash
    gunzip genome/*.gz
    ```
    What the command has to do:
    - Unpack the .gz file you downloaded into genome/. Salmon reads the unpacked file.

    **3. Count reads per transcript, from STAR's alignments.**
    ```bash
    salmon quant --targets genome/gencode.v50.transcripts.fa --alignments aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam --libType A --threads 8 --output quant/HM27_sensitive_rep1
    ```
    What the command has to do:
    - Count from STAR's transcript alignments (the toTranscriptome BAM file in aligned/), not from the FASTQ files.
    - Give Salmon the transcript sequences those alignments refer to (the file you downloaded into genome/).
    - Let Salmon find the library type itself: type A (automatic).
    - Write the result into quant/HM27_sensitive_rep1.
    - Use 8 threads (8 processor cores work at once: faster).

    **Also needed: a look at a file.**

    Look at the first lines of the transcript file.
    ```bash
    head -n 3 genome/gencode.v50.transcripts.fa
    ```

    Optional commands (detailed route; the station is complete without them):
    - Find out the library type yourself: which strand do the reads come from?
      ```bash
      salmon quant --index index/salmon --libType A --mates1 trimmed/HM27_sensitive_rep1_1_val_1.fq.gz --mates2 trimmed/HM27_sensitive_rep1_2_val_2.fq.gz --skipQuant --output strandcheck
      ```
    - Build a Salmon index yourself.
      ```bash
      salmon index --transcripts genome/gencode.v50.transcripts.fa --index salmon_index --threads 8
      ```

    *Finish, then go back to **Salma** for the questions about what you found.*

5. **Question** (Salma): Your quant.sf has a NumReads column and a TPM column. Which one will DESeq2 need to compare a gene between sensitive and resistant cells?
    - **Answer: NumReads, the estimated number of reads.** (first of 3 options)
    - Why: DESeq2 works on counts and corrects for depth itself (size factors). TPM is for comparing genes within one sample.
6. *(Advanced only: the class route skips this step.)* **Question** (Salma): The optional strand check (strandcheck/lib_format_counts.json) counted 9,567 fragments with read 1 on the sense strand (ISF) and 197,875 on the opposite strand (ISR). What kind of library is this?
    - **Answer: Reverse-stranded — read 1 comes from the strand opposite to the gene.** (first of 3 options)
    - Why: Only 4.6% of fragments have read 1 on the sense strand. nf-core/rnaseq calls a library reverse-stranded at 20% or less, so Salmon's type is ISR. With --libType A, Salmon found this for you while counting.

### 11. Teach the Flow Engine

Where: **Dr. Vega** (who explains) and **Flow Engine console** (the computer), Control Room. Opens after checkpoint `quant`. Gives checkpoint `auto`.

> Everything done by hand is written down once: a samplesheet (which FASTQ files belong to which sample) and a params file (which reference files and tools). One `nextflow run` then processes all eight samples, the flagged tube 6 too.

1. Read: "One practice file is done. Eight samples wait.".
2. **Guide: Nextflow: the same commands, for every sample.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Flow Engine console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Flow Engine console.**
    Two files to complete, then one command. For each file: download it from the file box beside the terminal, change it in a plain text editor and load it back; or type `edit samplesheet.csv` (`edit params.yaml`) to change it in the built-in editor.

    `samplesheet.csv`: add the row of the missing tube (HM41_resistant_rep2) and write `auto` at the end of every row. All eight tubes go in, the flagged one (HM41_sensitive_rep2) too. The complete file:
    ```csv
    sample,fastq_1,fastq_2,strandedness
    HM27_sensitive_rep1,fastq/HM27_sensitive_rep1_1.fastq.gz,fastq/HM27_sensitive_rep1_2.fastq.gz,auto
    HM27_sensitive_rep2,fastq/HM27_sensitive_rep2_1.fastq.gz,fastq/HM27_sensitive_rep2_2.fastq.gz,auto
    HM27_resistant_rep1,fastq/HM27_resistant_rep1_1.fastq.gz,fastq/HM27_resistant_rep1_2.fastq.gz,auto
    HM27_resistant_rep2,fastq/HM27_resistant_rep2_1.fastq.gz,fastq/HM27_resistant_rep2_2.fastq.gz,auto
    HM41_sensitive_rep1,fastq/HM41_sensitive_rep1_1.fastq.gz,fastq/HM41_sensitive_rep1_2.fastq.gz,auto
    HM41_sensitive_rep2,fastq/HM41_sensitive_rep2_1.fastq.gz,fastq/HM41_sensitive_rep2_2.fastq.gz,auto
    HM41_resistant_rep1,fastq/HM41_resistant_rep1_1.fastq.gz,fastq/HM41_resistant_rep1_2.fastq.gz,auto
    HM41_resistant_rep2,fastq/HM41_resistant_rep2_1.fastq.gz,fastq/HM41_resistant_rep2_2.fastq.gz,auto
    ```
    - Why: one row per sample tells the pipeline which two FASTQ files belong together. The flagged tube goes through too: what the pipeline measures after alignment settles its case. `auto` lets the pipeline find the strandedness of the library itself.

    `params.yaml`: replace each `____`. The complete file:
    ```yaml
    input: samplesheet.csv
    outdir: results
    fasta: genome/GRCh38.primary_assembly.genome.fa
    gtf: genome/gencode.v50.annotation.gtf
    trimmer: trimgalore
    aligner: star_salmon
    ```
    - Why: `fasta` and `gtf` are the genome and the annotation downloaded at the Alignment Starfield (same release); `trimmer` and `aligner` name the tools run by hand. They are the pipeline's defaults, but the file is the record of what was run.

    Then launch:
    ```bash
    nextflow run nf-core/rnaseq -r 3.27.0 -profile docker -params-file params.yaml
    ```
    - Why: `-r 3.27.0` pins the release of the pipeline, `-profile docker` runs every tool from its container, and `-params-file` gives the choices above.

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. **Question** (Dr. Vega): By hand, Trim Galore used its default quality cutoff of 20. You want 30 for all eight samples in the automated run. What do you change?
    - **Answer: One line in params.yaml: extra_trimgalore_args: "--quality 30"** (first of 3 options)
    - Why: The pipeline passes that text to Trim Galore for every sample, and the params file keeps a record of it.

### 12. The whole experiment at once

Where: **The MultiQC wall**, Control Room. Opens after checkpoint `auto`. Gives checkpoint `pca`.

> Tube 6 is confirmed and left out: the MultiQC table of the eight samples (its 5'-3' bias is near 0.5, about two in three of its read pairs are duplicates) and the PCA of the eight samples, then the question that leaves it out. After that, the PCA of the seven samples. Look for the factor that separates them along PC1: with the game's tube split it is the kit (see the sample table, station 2).

1. Read: "The MultiQC wall".
2. Chart: the MultiQC table of the eight samples (find the row of tube 6). Nothing to answer.
3. **Question** (Dr. Vega): Tube 6 (HM41_sensitive_rep2) has a 5'-3' bias near 0.5; the other tubes are near 1. What does that tell you?
    - **Answer: Its reads pile up at the 3' ends of genes. The RNA was broken before the library was made.** (first of 3 options)
    - Why: The poly(A) beads keep only pieces still joined to the tail, so broken RNA leaves mostly the 3' ends. About two in three of its read pairs are duplicates too: few different molecules were caught.
4. *(Advanced only: the class route skips this step.)* **Question** (Dr. Vega): Kit B samples show more duplicate reads. A colleague blames too many PCR cycles. What mainly drives duplication in RNA-seq?
    - **Answer: How many unique molecules went in, and how deeply we sequenced.** (first of 3 options)
    - Why: Highly expressed genes also produce many identical reads naturally, so RNA-seq duplicates are usually kept.
5. Read: "A map of the eight samples".
6. Chart: the PCA of all eight samples (tube 6 stands apart). Nothing to answer.
7. **Question** (Dr. Vega): The table and the map say the same about tube 6. What do you do with it in the analysis?
    - **Answer: Leave it out and compare the other seven samples.** (first of 3 options)
    - Why: The damage changed its counts, and by a different amount for each gene: no setting repairs that. Leaving a sample out is a decision. Take it now, before you look at any result, and write down why.
8. Read: "A map of the seven samples".
9. Chart: the PCA of the seven samples. Nothing to answer.
10. **Decision** (Dr. Vega): Use "Colour by" to try kit, condition and cell line. Which one splits the samples left–right (PC1)?
    - **Suggested: The library kit (Kit A vs Kit B)**
    - Any option lets you go on: a decision is recorded in the Lab Notebook, not marked. With the game's tube split, the Kit A samples sit on one side of PC1 and the Kit B samples on the other (see the table at the sample table, station 2).

### 13. DESeq2, by hand

Where: **The Oracle of Dispersion** (who explains) and **Oracle's console** (the computer), Oracle of Dispersion. Gives checkpoint `design`.

> DESeq2 by hand: an R script with three blanks. Run it twice, with `~ condition` and then with `~ line + condition`. Same counts, different model, different number of genes: the design has to describe how the experiment was done.

1. Read: "The cart stops here".
2. **Question** (The Oracle of Dispersion): Which pipeline output should go into DESeq2 for differential expression?
    - **Answer: salmon.merged.gene_counts.tsv (estimated counts)** (first of 3 options)
    - Why: DESeq2 needs counts because it estimates its own size factors.
3. *(Advanced only: the class route skips this step.)* Read: "First, fair comparisons".
4. *(Advanced only: the class route skips this step.)* **Magic Microscope: Sequencing depth** (3 steps). Press Step until the last one: Next waits for it.
5. *(Advanced only: the class route skips this step.)* **Question** (The Oracle of Dispersion): Sample B was sequenced twice as deeply as sample A. Gene X has 100 reads in A and 200 in B. After normalisation, gene X is…
    - **Answer: about equally expressed in A and B** (first of 3 options)
    - Why: Twice the depth gives twice the reads. Size factors remove that difference.
6. **Guide: DESeq2: which genes changed?** Turn every page (Next page): Next waits for the last page.
7. Read: "Ask the right question".

    *Finish, then go to **Oracle's console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

8. **Console: Oracle's console (R).**

    **1. Run DESeq2 with the condition only: design ~ condition. (edit scripts/01_deseq2.R, then Rscript scripts/01_deseq2.R)**
    Open the script (`edit scripts/01_deseq2.R`, or the button of the file box), replace each `____`, save, then run it. The lines with blanks become:
    ```r
    dds <- DESeqDataSetFromMatrix(countData = counts, colData = samples, design = ~ condition)
    res <- results(dds, contrast = c("condition", "resistant", "sensitive"), alpha = 0.05)
    ```
    ```bash
    Rscript scripts/01_deseq2.R
    ```
    What the blanks have to say:
    - The design is a formula made of column names of de/samples.csv. For this first run, the condition only: ~ condition.
    - Compare the resistant cells (resistant) with the sensitive cells (sensitive): the group of interest first, the reference group last.

    **2. Run it again with the cell line added: design ~ line + condition. Compare the number of genes.**
    Open the script (`edit scripts/01_deseq2.R`, or the button of the file box), replace each `____`, save, then run it. The lines with blanks become:
    ```r
    dds <- DESeqDataSetFromMatrix(countData = counts, colData = samples, design = ~ line + condition)
    res <- results(dds, contrast = c("condition", "resistant", "sensitive"), alpha = 0.05)
    ```
    ```bash
    Rscript scripts/01_deseq2.R
    ```
    What the blanks have to say:
    - Add the cell line to the design: the column line of de/samples.csv, before the condition. The condition stays in the formula.
    - The same comparison as before: resistant first, sensitive last.

    Worth doing, not needed to finish:
    - Add the kit to the design as well: ~ line + batch + condition. DESeq2 may stop: read its message.
    - Compare your runs: cat de/runs/condition.txt and cat de/runs/line_condition.txt. The last design you run goes on to the next stations.

    - The station is finished after the second run. The last design you run goes on to the volcano, the enrichment and the Council console: if you try `~ line + batch + condition`, the contrasts file must say so later (blocking `line;batch`), or run `~ line + condition` again.
    - Any change outside the blanks is refused ("is no longer as it was"): restore the file with the file box.

    *Finish, then go back to **The Oracle of Dispersion** for the questions about what you found.*

9. **Question** (The Oracle of Dispersion): The same counts gave different numbers of genes with different designs. Which design should a scientist keep?
    - **Answer: The one that describes how the experiment was done, such as cell-line pairs and kits.** (first of 3 options)
    - Why: The design is decided from the experiment, before looking at the results. If DESeq2 stops when you add the kit, the kit cannot be separated from the cell line or the condition in your tube split. The Council comes back to this.

### 14. The FDR Gate

Where: **The Twin Wardens**, FDR Gate. Gives checkpoint `fdr`.

> One test per gene means many false discoveries at p < 0.05. The adjusted p-value (padj, Benjamini–Hochberg) controls the share of false discoveries in the list of reported genes.

1. **Question** (The Twin Wardens): DESeq2 runs one test per gene. Imagine 20,000 genes, and suppose none of them truly changed. About how many would still have p < 0.05?
    - **Answer: About 1,000.** (second of 4 options)
    - Why: 5% of 20,000. Each one is a false discovery: it looks significant with nothing behind it. The Microscope shows what DESeq2 does about it.
2. Read: "Twenty thousand tests at once".
3. **Magic Microscope: Twenty thousand tests** (5 steps). Press Step until the last one: Next waits for it.
4. **Question** (The Twin Wardens): Suppose your list has 200 genes with padj < 0.05. What can you say about it?
    - **Answer: About 10 of them or fewer are expected to be false; I cannot tell which.** (first of 3 options)
    - Why: 5% of 200 is 10. padj controls the share of false discoveries in the whole list, on average. It does not point at them.

### 15. The volcano plot, by hand

Where: **Dr. Vega** (who explains) and **Volcano console** (the computer), The Volcano. Gives checkpoint `volcano`.

> The results table drawn as a volcano plot: log2 fold change from left to right, −log10 of padj upwards. The size of a change and the evidence for it are two different things. Then you find the marked genes on your own plot.

1. Read: "Effect size meets evidence".
2. **Guide: The volcano plot: effect and evidence.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Volcano console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Volcano console (R).**

    **Fill in the script, then draw the volcano plot.**
    Open the script (`edit scripts/02_volcano.R`, or the button of the file box), replace each `____`, save, then run it. The lines with blanks become:
    ```r
    padj_cut <- 0.05     # the false discovery rate you accept
    lfc_cut  <- 1     # the smallest change you care about, in log2 units
    p <- ggplot(res, aes(x = log2FoldChange, y = -log10(padj), colour = change)) + geom_point(size = 0.6)
    ```
    ```bash
    Rscript scripts/02_volcano.R
    ```
    What the blanks have to say:
    - Report a gene as changed only if its adjusted p-value is below 0.05.
    - And only if it at least doubles or halves: a log2 fold change above 1 or below -1 (2 to the power 1 is 2). Write 1.
    - Left to right (x): how much the gene changes. Use the fold-change column of the results.
    - Bottom to top (y): how sure we are. Use the adjusted p-value, not the raw one.

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. **Question** (Dr. Vega): Consider two example genes. Example 1 has log2 fold change 3 and padj 0.000001. Example 2 has log2 fold change 0.2 and padj 1e-30. Which gene changes more?
    - **Answer: Example 1 changes about 8-fold (2³)** (first of 3 options)
    - Why: The change in Example 2 is well supported and is about 15%. Significance and effect size are different questions.
5. Read: "Three names from the first day".
6. *(Advanced only: the class route skips this step.)* **Magic Microscope: Building a volcano plot** (4 steps). Press Step until the last one: Next waits for it.
7. Read: "Seven genes to look at".
8. **Your own volcano plot.** Seven genes carry a yellow ring. **Click EGFR and at least two more** of them; Next waits for that.
    - Higher in the resistant cells (right side): EGFR, EREG, HBEGF, AXL. Lower (left side): SOX10, MITF, PMEL.
    - Why: these are the genes of the story's ending. The growth-signal receptor EGFR and its activators rise; the pigment-cell programme falls.

### 16. Enrichment, by hand

Where: **Dr. Vega** (who explains) and **Pathway Gardens console** (the computer), Pathway Gardens. Opens after checkpoint `volcano`. Gives checkpoint `enrich`.

> Over-representation analysis with Gene Ontology: which biological processes hold more of the changed genes than chance would give. One direction at a time, the tested genes as background, adjusted p-values.

1. Read: "A list is not an answer".
2. **Guide: Enrichment: from a gene list to biology.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Pathway Gardens console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Pathway Gardens console (R).**

    **Fill in the script, then test which biological processes are over-represented.**
    Open the script (`edit scripts/03_enrichment.R`, or the button of the file box), replace each `____`, save, then run it. The lines with blanks become:
    ```r
    ego <- enrichGO(gene = up, universe = tested, pAdjustMethod = "BH",
    ```
    ```bash
    Rscript scripts/03_enrichment.R
    ```
    What the blanks have to say:
    - Test one direction at a time: the genes that go up, or the genes that go down (the script names both lists).
    - Compare with the right background: the genes of this experiment that got an adjusted p-value, not every human gene.
    - Thousands of processes are tested: adjust the p-values with the Benjamini-Hochberg method.

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. Chart: the enriched processes, up and down. Nothing to answer.
5. **Question** (Dr. Vega): Your table lists "epidermal growth factor receptor signaling pathway" among the processes of the genes that go up. What can you write in your report?
    - **Answer: Genes of this process are over-represented among the genes that go up — a hypothesis to test in the lab.** (second of 3 options)
    - Why: The test says the overlap is larger than chance. It does not say what the cells do. An experiment has to show that.
6. *(Advanced only: the class route skips this step.)* **Question** (Dr. Vega): A colleague runs the same test with all human genes as background and finds many more enriched processes. Which result do you trust?
    - **Answer: The one with the tested genes as background.** (first of 3 options)
    - Why: Genes that are silent in these melanoma cells could never be in your list. Counting them in the background makes everything these cells express look enriched.
7. *(Advanced only: the class route skips this step.)* **Question** (Dr. Vega): Process A: 19 of your genes, 3.6 times more than expected, adjusted p 0.002. Process B: 3 of your genes, 12 times more than expected, adjusted p 0.04. Which deserves more trust?
    - **Answer: Process A — many genes, a clear excess and strong evidence.** (first of 3 options)
    - Why: Look at the size of the enrichment, the number of genes behind it and the adjusted p together. Three genes can give a large ratio by chance.

### 17. Teach the Flow Engine, again

Where: **Dr. Vega** (who explains) and **Council console** (the computer), Council Chamber. Opens after checkpoint `enrich`. Gives checkpoint `autode`.

> The three R scripts are replaced by a second pipeline, nf-core/differentialabundance, driven by a contrasts file and a params file. Careful: in contrasts.csv the reference group comes first, the opposite of R's `contrast`.

1. Read: "Three scripts, one comparison".
2. **Guide: The second pipeline: your three scripts, automated.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Council console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Council console (Flow Engine).**
    Two files to complete, then one command (file box, or `edit contrasts.csv` and `edit de_params.yaml`).

    `contrasts.csv`: replace the four `____` of the row. For the design `~ line + condition`:
    ```csv
    id,variable,reference,target,blocking
    condition_resistant_vs_sensitive,condition,sensitive,resistant,line
    ```
    - Why: `variable` is the column of the sample table that holds the condition; the reference group (sensitive) comes first here, the target (resistant) second; `blocking` lists the other columns of your design. The file must describe the last design you ran at the Oracle's console: with `~ condition` the last field stays empty, with `~ line + batch + condition` it is `line;batch`.

    `de_params.yaml`: replace the three `____`. The lines to complete:
    ```yaml
    contrasts: contrasts.csv
    matrix: results/star_salmon/salmon.merged.gene_counts.tsv
    gtf: genome/gencode.v50.annotation.gtf
    ```
    - Why: the contrasts file you just wrote, the gene count table that nf-core/rnaseq made, and the annotation those counts were made with. The other lines stay as they are.

    Then launch:
    ```bash
    nextflow run nf-core/differentialabundance -r 2.0.0 -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml
    ```
    - Why: the release is pinned again (`-r 2.0.0`); the profile `rnaseq_deseq2_gprofiler2` chooses DESeq2 for the statistics and g:Profiler for the enrichment. Without `-r` the console asks you to pin the release.

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. **Question** (Dr. Vega): In R you wrote contrast = c("condition", "resistant", "sensitive"). Which row of contrasts.csv (variable, reference, target) says the same?
    - **Answer: condition, sensitive, resistant** (first of 3 options)
    - Why: The contrasts file names the reference group first; R's contrast names it last. Both compare resistant with sensitive cells.

### 18. The Council Chamber

Where: **Haste Lab hologram**, Council Chamber. Opens after checkpoint `autode`. Gives checkpoint `launchkey`.

> The ending. The Haste Lab's gene list could not be reproduced because kit and condition were confounded. Your results point to a bypass through EGFR, around the blocked BRAF: a hypothesis for a second drug, not a proof.

1. Read: "The Haste Lab's mistake".
2. **The Council's two panels**: your tube split beside the Haste Lab's, with the results of each. Nothing to answer.
3. Read: "The Master Launch Key", "Back to the oncology team".
4. **Magic Microscope: The bypass: a side road around the blocked BRAF** (5 steps). Press Step until the last one: Next waits for it.
5. **Question** (Dr. Vega): The team wants a second drug to give together with HXS-6014. Which protein do your results suggest it should block?
    - **Answer: EGFR, where the bypass starts.** (third of 4 options)
    - Why: If the bypass starts at EGFR, blocking it should stop EGFR switching on RAS and close the side road around BRAF. Other receptors, such as PDGFRB and AXL, rose too, so EGFR may not be the only road. Only an experiment can show whether the cells stop growing again. Next I will tell you what happened when real labs tried.
6. Read: "What is invented, what is real", "Blocking two proteins".

## Quizzes the Station Director can broadcast

They are not part of the path: the Director sends them to the whole class from the Director console.

- **What does the index inside an adapter do?** → It identifies which sample a read came from. The index is a short known sequence that identifies the sample, so pooled libraries can be sorted after sequencing.
- **In a FASTQ file, what does the quality character '#' (Q2) tell you?** → The base call is very unreliable. Q2 means the base call is very likely wrong — Illumina writes such low-confidence bases with '#', often as N.
- **Which matrix goes into DESeq2?** → Gene counts. Raw (estimated) counts; DESeq2 does its own normalisation. TPM is for within-sample comparisons and plots.
- **padj < 0.05 means…** → On average, at most about 5% of my significant genes are false discoveries. It keeps the expected proportion of false discoveries among the genes you call significant at or below 5%.
- **One partner prepared all sensitive tubes with Kit A, the other all resistant tubes with Kit B. Can a batch term in the design fix this?** → No — batch and condition are perfectly confounded. No. When batch equals condition the model matrix is not full rank — the two effects cannot be separated. Only the design can prevent it.
- **What mainly drives the duplication rate of an RNA-seq library?** → Input amount and sequencing depth. Library complexity (input amount) relative to sequencing depth; highly expressed genes also produce natural duplicates.
