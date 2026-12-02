# Cheatsheet: every answer and command that finishes the game

> Generated 2026-12-02 by `app/tools/content-report/cheatsheet.py` from the content files (`app/packages/content/data/`) and the scenario packs. Do not edit by hand: rerun the script after content changes.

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
- To start in the middle: the title screen has "Jump to a station" (instructor preview), which starts solo with all earlier checkpoints done. Its design "crossed" is the tube split of every game.

## The path at a glance

| # | Station | Talk to | Where | Checkpoint | What you do |
|---|---|---|---|---|---|
| 1 | Welcome aboard | Dr. Vega (Station Director) | Docking Bay (Bench Deck) | — | 1 question |
| 2 | The sample tubes | Sample table | Briefing Corner (Bench Deck) | `alloc` | reading only |
| 3 | Building the library | Liga | Library Bench (Bench Deck) | `ligation` | 1 question |
| 4 | Amplifying the library | Polly the thermocycler | PCR Station (Bench Deck) | `pcr` | 1 question |
| 5 | Sequencing by synthesis | The Lumen sequencer | Sequencing Core (Bench Deck) | `fastq` | 2 questions, your index pairs |
| 6 | Your reads have landed | Dr. Vega | FASTQ Intake (Flow Deck) | `reads` | 1 question, console commands |
| 7 | FastQC, by hand | Phred | QC Observatory (Flow Deck) | `qc` | 4 questions, console commands |
| 8 | Trim Galore, by hand | Cutter | Trimming Mill (Flow Deck) | `trim` | 1 question, console commands |
| 9 | STAR, by hand | Nav | Alignment Starfield (Flow Deck) | `align` | 2 questions, console commands |
| 10 | Salmon, by hand | Salma | Salmon Run (Flow Deck) | `quant` | 1 question, console commands |
| 11 | Teach the Flow Engine | Dr. Vega | Launch Bay (Command Deck) | `auto` | 1 question, console commands |
| 12 | The whole experiment at once | Full-run MultiQC | MultiQC Room (Flow Deck) | `pca` | 3 questions, a decision |
| 13 | The Sieve, by hand | Tally | The Sieve (Observatory Deck) | `filter` | 2 questions, console commands |
| 14 | DESeq2, by hand | The Oracle of Dispersion | Oracle of Dispersion (Observatory Deck) | `design` | 3 questions, console commands |
| 15 | The cut-offs and the volcano plot, by hand | Dr. Vega | The Volcano (Observatory Deck) | `volcano` | 3 questions, console commands |
| 16 | Enrichment, by hand | Dr. Vega | Pathway Gardens (Observatory Deck) | `enrich` | 3 questions, console commands |
| 17 | Teach the Flow Engine, again | Dr. Vega | Launch Bay (Command Deck) | `autode` | 1 question, console commands |
| 18 | The full results | Full results | Launch Bay (Command Deck) | `results` | 1 question, genes to click |
| 19 | Back to the oncology team | Dr. Vega | Launch Bay (Command Deck) | `launchkey` | 1 question |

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

> The eight tubes are already shared out between the two partners (nothing to choose since 2026-11-24, ADR-0014): tubes 1, 3, 5 and 7 with Kit A, tubes 2, 4, 6 and 8 with Kit B. The game does not mention the batch effect here. For the instructor: the kit is a batch, and this split decides the numbers of the later stations (PCA, DESeq2, the full results); see the table below.

1. Read: "Eight sample tubes".
2. **The tube split (fixed).** Kit A: tubes 1, 3, 5, 7. Kit B: tubes 2, 4, 6, 8. In solo play the trainee has Kit A and the partner Kit B.
    - Each kit gets one culture of every cell line and condition, so the kit is not tied to the cell line or to the condition, and DESeq2 can separate the three.
    - The eight tubes: 1 = HM27 sensitive rep1; 2 = HM27 sensitive rep2; 3 = HM27 resistant rep1; 4 = HM27 resistant rep2; 5 = HM41 sensitive rep1; 6 = HM41 sensitive rep2; 7 = HM41 resistant rep1; 8 = HM41 resistant rep2.

    What the split gives later (real DESeq2 runs; genes with padj < 0.05, seven samples, tube 6 left out). The second row is the other split that "Jump to a station" can load:

    | Split | Kit A | Kit B | PC1 of the PCA separates | `~ condition` | `~ line + condition` | `~ batch + condition` | `~ line + batch + condition` |
    |---|---|---|---|---|---|---|---|
    | crossed (the game's split) | 1, 3, 5, 7 | 2, 4, 6, 8 | the kit | 369 | 677 | 925 | 2,459 |
    | blocked (preview only) | 1, 2, 3, 4 | 5, 6, 7, 8 | the kit and the cell line (the same thing in this split) | 639 | 2,587 | 2,587 | DESeq2 stops: the model matrix is not full rank |

    Students run only `~ line + batch + condition` (ADR-0024); the Oracle's console then shows the first row of this table.

### 3. Building the library

Where: **Liga**, Library Bench. Opens after checkpoint `alloc`. Gives checkpoint `ligation`.

> RNA becomes a sequencing library in three steps, each shown in a Microscope scene: catch the mRNA by its poly(A) tail, cut it and copy it into double-stranded cDNA, then join the adapters to both ends.

1. Read: "Copies, not conversions", "Catching the messenger RNA".
2. **Magic Microscope: Catching messenger RNA** (5 steps). Press Step until the last one: Next waits for it.
3. Read: "Fragment and copy".
4. **Magic Microscope: From RNA to double-stranded cDNA** (5 steps). Press Step until the last one: Next waits for it.
5. Read: "A meets T".
6. **Magic Microscope: Adapters meet the fragment** (5 steps). Press Step until the last one: Next waits for it.
7. **Question** (Liga): What do the adapters carry?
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
6. **Question** (The Lumen): I read 100 bases from each end of every fragment. What do you get for each sample?
    - **Answer: Two FASTQ files, Read 1 and Read 2, with the pairs in the same order** (second of 3 options)
    - Why: One file holds one end of every fragment and the other file the other end, in the same order: the first read of one file pairs with the first read of the other, and so on. Most aligners need that order to keep each pair together.
7. **Question** (The Lumen): Your libraries shared this run with other libraries in the pool. How does my workstation know which reads are yours?
    - **Answer: By the two indexes read from each fragment's adapters** (third of 3 options)
    - Why: Each adapter carries an index, and I read both indexes of every fragment in two short index reads. Each sample has its own pair, and my workstation sorts the reads by it: demultiplexing. Your tube labels show your pairs.
8. Read: "Collect your reads".

    *Finish, then go to **Sequencer workstation** (the gold marker shows it). It was locked until now; it opens its screen at once.*

9. **Sequencer workstation — run H7SIMDSXX, sorted by index.** Tick the index pairs that are on your tube labels (the labels are on the same screen), then press the copy button. The order of the list changes from game to game; these are the eight to tick:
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

The first terminal stations. Each tool is run by hand, once, on a small practice file (the first 2,000,000 read pairs of tube 1); the station's keeper then repeats the same command on the other seven tubes, changing only the sample name (ADR-0020).

### 6. Your reads have landed

Where: **Dr. Vega** (who explains) and **FASTQ inspection computer** (the computer), FASTQ Intake. Gives checkpoint `reads`.

> A first look inside a FASTQ file, in the terminal: one read takes four lines, and the quality line stores Q + 33 as one character per base. From here on, every tool is run by hand once before anything is automated.

1. Read: "By hand first", "Your data drive".
2. **Magic Microscope: Inside a FASTQ file** (3 steps). Press Step until the last one: Next waits for it.

    *Finish, then go to **FASTQ inspection computer** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: FASTQ inspection computer.**

    Type each command, then Enter:

    List the files in the folder fastq, with their sizes: the sequencer delivered two files per sample.
    ```bash
    ls -l fastq
    ```

    Print only the first read of fastq/HM27_sensitive_rep1_1.fastq.gz: its four lines. The file is compressed (.gz): zcat prints its text, and a pipe (|) can send that text into head.
    ```bash
    zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 4
    ```

    How many reads does that file hold? Count its lines: zcat again, this time with a pipe into wc.
    ```bash
    zcat fastq/HM27_sensitive_rep1_1.fastq.gz | wc -l
    ```

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. **Question** (Dr. Vega): How many reads does the file fastq/HM27_sensitive_rep1_1.fastq.gz hold?
    - **Answer: 27,760,262** (first of 3 options)
    - Why: The file has 111,041,048 lines, and each read takes four of them, as you saw when you printed one read.
5. Read: "A practice slice".

### 7. FastQC, by hand

Where: **Phred** (who explains) and **QC Observatory console** (the computer), QC Observatory. Opens after checkpoint `reads`. Gives checkpoint `qc`.

> Run FastQC by hand on the practice file; Phred then repeats the command on the other seven tubes and explains why: try a command on one sample, check it, then run it unchanged on every sample, as the pipeline does for each row of the samplesheet. Then Phred's illustrated guide and the real reports for all 16 files. Sequence-content and duplication flags can be expected in RNA-seq. Compare the same checks across files and look for unusual quality flags or low read counts. Tube 6 is flagged as a suspect here; it still goes through the pipeline, and it is left out at the MultiQC Room (ADR-0015).

1. Read: "A number in every character".
2. **Guide: Phred+33: from character to chance of error.** Turn every page (Next page): Next waits for the last page.
3. **Question** (Phred): Base 4 of that first read has the quality character 'F', ASCII code 70. What is its Phred quality?
    - **Answer: Q37, the ASCII code minus 33** (second of 3 options)
    - Why: 70 − 33 = 37. Then P = 10^(−3.7) ≈ 0.0002, about 1 wrong base in 5,000: between Q30 (1 in 1,000) and Q40 (1 in 10,000). I rate your answer Q40.
4. **Question** (Phred): A base has quality Q30. What is the chance that it is wrong?
    - **Answer: 1 in 1,000** (third of 3 options)
    - Why: 30 ÷ 10 = 3, so P = 10^(−3) = 0.001. Every 10 points make an error ten times rarer: Q20 is 1 in 100, Q30 1 in 1,000, Q40 1 in 10,000.
5. Read: "I only ever pressed the button".
6. **Guide: FastQC: look before you analyse.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **QC Observatory console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

7. **Console: QC Observatory console.**

    **Run FastQC on the practice slice.**
    ```bash
    mkdir qc
    fastqc --outdir qc raw_reads/HM27_sensitive_rep1_1.fastq.gz \
      raw_reads/HM27_sensitive_rep1_2.fastq.gz
    ```
    What the command has to do:
    - Check both read files of the practice slice (read 1 and read 2, in raw_reads/).
    - Put the reports in a folder called qc. FastQC does not create folders, so make it first.

    *Finish, then go back to **Phred** for the questions about what you found.*

8. Read: "Once on a slice, then on all", "How to read it".
9. **Magic Microscope: How to read a FastQC report** (5 steps). Press Step until the last one: Next waits for it.
10. **Question** (Phred): In a quality plot, most positions stay above Q30, with a small drop towards the end of the read. What does that tell you?
    - **Answer: Normal for Illumina reads — quality declines slightly along the read.** (first of 3 options)
    - Why: A gentle 3' drop is expected; a collapse below Q20 would worry us.
11. Read: "Reading a real report".
12. **The grid of the 16 real FastQC reports.** Click a row to open its report. Nothing to answer here, but look for the tube with a flag that no other tube has: the next question asks for it (tube 6).
13. **Question** (Phred): Before the reads go on: which tube's reports stand apart from all the others?
    - **Answer: Tube 6 (HM41_sensitive_rep2).** (third of 4 options)
    - Why: Only tube 6 fails Adapter Content, about three in four of its reads are duplicates (about half elsewhere), and it holds about 14 million read pairs, against 23 to 28 million. That makes it a suspect. These reports cannot say what went wrong in the tube.
14. Read: "A suspect, not a verdict".

### 8. Trim Galore, by hand

Where: **Cutter** (who explains) and **Trimming Mill console** (the computer), Trimming Mill. Opens after checkpoint `qc`. Gives checkpoint `trim`.

> Trim Galore cuts adapter sequence and poor-quality ends, and removes pairs that become shorter than 20 bases. A Microscope scene shows its three steps in order on six made-up reads: quality, then adapter, then length. The guide shows how to read its report (most "reads with adapters" lost a single base); the question is on one read with adapter, then the quality cutoff is chosen. After the run Cutter repeats it on the other tubes, and the last page explains why trimming changes read length (read 1 now 20–100 bases: Sequence Length Distribution warns, Adapter Content passes).

1. Read: "The bits we glued on ourselves".
2. **Guide: Trim Galore: cut what is not biology.** Turn every page (Next page): Next waits for the last page.
3. Read: "The Mill needs your help".

    *Finish, then go to **Trimming Mill console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

4. **Console: Trimming Mill console.**

    **1. Trim the practice slice with Trim Galore.**
    ```bash
    trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC \
      --output_dir trimmed raw_reads/HM27_sensitive_rep1_1.fastq.gz \
      raw_reads/HM27_sensitive_rep1_2.fastq.gz
    ```
    What the command has to do:
    - Trim read 1 and read 2 together as pairs, read 1 first, so each read keeps its partner.
    - Tell Trim Galore which adapter to cut: AGATCGGAAGAGC, the letters you saw where the read ran on into the adapter.
    - Add no quality or length option: the default settings (quality 20, length 20) are what we want.
    - Write the results into a folder called trimmed.
    - Use 4 cores (4 processor cores work at once: faster).
    - Ask Trim Galore to check the quality of the trimmed reads when it has finished (a quality report in FastQC's format for each trimmed file).

    **2. Open the quality report of the trimmed read 1.**
    ```bash
    open trimmed/HM27_sensitive_rep1_1_val_1_fastqc.html
    ```

    Worth doing, not needed to finish:
    - Read what was cut: `cat trimmed/HM27_sensitive_rep1_1.fastq.gz_trimming_report.txt`

    *Finish, then go back to **Cutter** for the questions about what you found.*

5. Read: "Trimming changes read length".
6. **Question** (Cutter): A read from HM27_sensitive_rep1_1 (its first 63 of 100 bases): ACCGGAAGGTCTCAGACTTCATATTCCAGCATAAACACAGTGCTCCCCTCAGATCGGAAGAGC… Bases 51 to 63 are AGATCGGAAGAGC. What does Trim Galore do with it?
    - **Answer: It keeps the first 50 bases, and the read pair stays in the data.** (first of 3 options)
    - Why: Everything from the adapter start (base 51) on is cut. 50 bases is well above the 20-base minimum, so the pair is kept. The insert was shorter than the read, so the sequencer read on into the adapter.

## Acts III–IV — Flow Deck and Observatory Deck

Alignment and counting by hand, then one pipeline run for all samples; after that the statistics, by hand in R, then a second pipeline.

### 9. STAR, by hand

Where: **Nav** (who explains) and **Alignment Starfield console** (the computer), Alignment Starfield. Opens after checkpoint `trim`. Gives checkpoint `align`.

> Fetch the reference (the genome sequence and its annotation, from the same GENCODE release), then align the trimmed reads with STAR, which splits a read across an intron when it spans two exons. Students build STAR's index themselves with a given command, look at the annotation's first lines, align, then read Log.final.out and one BAM line (two short guides on the route). Nav then repeats the command on the other tubes.

1. Read: "Every read finds its place".
2. **Guide: STAR: find where each read came from.** Turn every page (Next page): Next waits for the last page.
3. Read: "Fetch the reference, build the index, align".

    *Finish, then go to **Alignment Starfield console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

4. **Console: Alignment Starfield console.**

    **1. Download the gene annotation: a GTF file that says where each gene and exon lies on the genome.**
    ```bash
    wget -P genome \
      https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/gencode.v50.annotation.gtf.gz
    ```
    What the command has to do:
    - Take it from GENCODE human release 50 (the page the button opens; check its title: "Release 50"). If GENCODE's home page shows a newer release, do not take that one.
    - In the table "GTF / GFF3 files", take "Comprehensive gene annotation", region CHR (the chromosomes), in GTF format.
    - Save it into a folder called genome (wget creates the folder).

    **2. Download the genome sequence: a FASTA file with the DNA letters of every chromosome.**
    ```bash
    wget -P genome \
      https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/GRCh38.primary_assembly.genome.fa.gz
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

    **4. Look at the first lines of the annotation.**
    ```bash
    head -n 7 genome/gencode.v50.annotation.gtf
    ```

    **5. Build STAR's index of the genome.**
    The console gives this command whole (box "Type this command:"):
    ```bash
    STAR --runMode genomeGenerate --genomeDir star_index \
      --genomeFastaFiles genome/GRCh38.primary_assembly.genome.fa \
      --sjdbGTFfile genome/gencode.v50.annotation.gtf --runThreadN 12
    ```
    What the command has to do:
    - --runMode genomeGenerate tells STAR to build an index instead of aligning reads.
    - --genomeDir star_index is the folder the index is written into.
    - --genomeFastaFiles is the genome sequence to index: the FASTA file in genome/.
    - --sjdbGTFfile is the annotation: the known splice junctions go into the index.
    - --runThreadN 12: 12 threads (12 processor cores work at once: faster).

    **6. Align the trimmed reads to the genome.**
    ```bash
    STAR --genomeDir star_index --readFilesIn trimmed/HM27_sensitive_rep1_1_val_1.fq.gz \
      trimmed/HM27_sensitive_rep1_2_val_2.fq.gz --readFilesCommand zcat --runThreadN 12 \
      --outFileNamePrefix aligned/HM27_sensitive_rep1. --outSAMtype BAM Unsorted \
      --quantMode TranscriptomeSAM
    ```
    What the command has to do:
    - Use the index you built, in the folder star_index.
    - Align the two trimmed read files from trimmed/, read 1 first.
    - The read files stay compressed (.gz). Tell STAR which command prints them as text (you used it at FASTQ Intake).
    - Make every output file name start with aligned/HM27_sensitive_rep1. (with the final dot). STAR creates the folder aligned if it is missing.
    - Write the alignments as a BAM file, unsorted.
    - Also write the alignments translated to transcript positions. Salmon needs that file.
    - Use 12 threads (12 processor cores work at once: faster).

    **7. Read STAR's summary of your run.**
    ```bash
    cat aligned/HM27_sensitive_rep1.Log.final.out
    ```
    Then open the guide under it, **Reading Log.final.out (the real practice run)**, and turn every page.

    **8. Look at the first alignments STAR wrote.**
    ```bash
    samtools view aligned/HM27_sensitive_rep1.Aligned.out.bam | head
    ```
    Then open the guide under it, **Reading one alignment (line 5 of your BAM)**, and turn every page.

    *Finish, then go back to **Nav** for the questions about what you found.*

5. **Question** (Nav): STAR's summary of your run (Log.final.out) says: "Uniquely mapped reads % | 82.55%" and "% of reads mapped to multiple loci | 8.29%". What happened to that 8.29%?
    - **Answer: They fit several places in the genome equally well, and STAR reported each place.** (first of 3 options)
    - Why: Genes with close copies give such reads. STAR lists every place; later Salmon decides how to share them. Your BAM starts with one: NH:i:2, a pair that fits two places on chromosome 8. Each read has one line per place: lines 1 to 4.
6. **Question** (Nav): Line 7 of your BAM is my favourite kind of line. It is one read of a pair, and its CIGAR (column 6) is 76M137N23M: 76 bases aligned, then 137N, then 23 bases aligned. What is the 137N?
    - **Answer: 137 bases of the genome that the read jumps over, an intron spliced out of the mRNA.** (first of 3 options)
    - Why: A jump across an intron! STAR is splice-aware: it placed the read's two parts on two exons. Its mate, on line 8, jumps the same intron (35M137N53M). In your run STAR counted 890,621 such splits in reads that fit one place; SJ.out.tab lists the 109,987 different junctions.

### 10. Salmon, by hand

Where: **Salma** (who explains) and **Salmon Run console** (the computer), Salmon Run. Opens after checkpoint `align`. Gives checkpoint `quant`.

> A gene can have several transcripts (isoforms). Fetch the transcript sequences, then count: Salmon finds the library's strandedness and counts the reads of each transcript from STAR's transcript alignments, with no Salmon index; the pipeline then adds them up per gene (tximport). Building Salmon's index (a given command) and the library-type check that uses it are optional steps in the box "Going deeper (not needed in class)" (ADR-0026 G, 2026-12-02). The main guide shows the job without the how (one gene's fragments become one estimate per transcript, then one number for the gene), then two routes to Salmon's counts (STAR's alignments, this course; or Salmon placing the reads itself, with its own index: the counting is the same), just before the command; how Salmon shares the reads (EM, effective length) and its index with the library-type check are optional going-deeper guides. Salma's question: a fragment that fits three transcripts is shared out, not thrown away or counted three times. TPM is explained later, at the Oracle. Salma then repeats the command on the other tubes. Her last two pages: each quant.sf counts one sample's transcripts, and the pipeline joins them into one gene table (tximport); every tool has now been run by hand, so the Launch Bay hatch at FASTQ Intake and the passage from the MultiQC Room open, and tube 6 goes into the run too (ADR-0028). There is no practice MultiQC report; the MultiQC Room's screens stay dark until the first launch, and its way down to the Observatory Deck opens only after the full run's report.

1. Read: "Sharing the ambiguous reads".
2. **Guide: Salmon: from alignments to counts.** Turn every page (Next page): Next waits for the last page.
3. Read: "One more file, then one command".

    *Finish, then go to **Salmon Run console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

4. **Console: Salmon Run console.**

    **1. Download the transcript sequences: a FASTA file with the sequence of every annotated transcript.**
    ```bash
    wget -P genome \
      https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/gencode.v50.transcripts.fa.gz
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

    **3. Look at the first lines of the transcript file.**
    ```bash
    head -n 3 genome/gencode.v50.transcripts.fa
    ```

    **4. Count reads per transcript, from STAR's alignments.**
    ```bash
    salmon quant --targets genome/gencode.v50.transcripts.fa \
      --alignments aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam --libType A \
      --threads 8 --output quant/HM27_sensitive_rep1
    ```
    What the command has to do:
    - Count from STAR's transcript alignments (the toTranscriptome BAM file in aligned/), not from the FASTQ files.
    - Give Salmon the transcript sequences those alignments refer to (the file you downloaded into genome/).
    - Let Salmon find the library type itself: type A (automatic).
    - Write the result into quant/HM27_sensitive_rep1.
    - Use 8 threads (8 processor cores work at once: faster).

    Optional commands (for after class; the station is complete without them):
    - Build Salmon's own index of the transcripts: the check below needs it.
      ```bash
      salmon index --transcripts genome/gencode.v50.transcripts.fa --index salmon_index \
        --kmerLen 31 --threads 8
      ```
    - Find out the library type yourself: which strand do the reads come from?
      ```bash
      salmon quant --index salmon_index --libType A \
        --mates1 trimmed/HM27_sensitive_rep1_1_val_1.fq.gz \
        --mates2 trimmed/HM27_sensitive_rep1_2_val_2.fq.gz --skipQuant --output strandcheck
      ```

    *Finish, then go back to **Salma** for the questions about what you found.*

5. **Question** (Salma): In the toy gene, a fragment lies entirely in exon E3, which T1, T2 and T3 all contain. What do I do with it?
    - **Answer: Share it out between T1, T2 and T3, by how likely each one is to have made it.** (first of 3 options)
    - Why: Its shares add up to one fragment, which is why NumReads in your quant.sf has decimals.
6. Read: "From transcripts to genes", "Up to the Launch Bay".

### 11. Teach the Flow Engine

Where: **Dr. Vega** (who explains) and **Launch Bay workstation** (the computer), Launch Bay. Opens after checkpoint `quant`. Gives checkpoint `auto`.

> Right after Salmon Run (ADR-0028). Everything done by hand is written down once: a samplesheet (which FASTQ files belong to which sample) and a params file (which reference files and tools). One `nextflow run` then processes all eight samples, the flagged tube 6 too. It reads only the raw reads and the reference from the data drive and makes its own counts; after it the drive goes into the pocket and the courier cart carries the data.

1. Read: "Every tool by hand. Eight samples to run.".
2. **Guide: Nextflow: the same commands, for every sample.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Launch Bay workstation** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Flow Engine console.**
    Two files to complete, then one command. For each file: download it from the file box beside the terminal, change it in a plain text editor and load it back; or type `edit samplesheet.csv` (`edit params.yaml`) to change it in the built-in editor.

    `samplesheet.csv`: write the two FASTQ files of HM41_resistant_rep1 (its row has only the sample name), add the row of the missing tube (HM41_resistant_rep2) and write `auto` at the end of every row. All eight tubes go in, the flagged one (HM41_sensitive_rep2) too. The complete file:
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

Where: **Full-run MultiQC**, MultiQC Room. Opens after checkpoint `auto`. Gives checkpoint `pca`.

> Tube 6 is confirmed and left out: the MultiQC table of the eight samples (its 5'-3' bias is near 0.5, more than half of its read pairs are duplicates), two pages on what a PCA map is and how to read it, the PCA of the eight samples, then the question that leaves it out. Next, why Kit B has more duplicates (13–14% against 8%): fewer different molecules at the same depth, not PCR. After that, the PCA of the seven samples. Look for the factor that separates them along PC1: with the game's tube split it is the kit (see the sample table, station 2). The last page hands over the run's count table without tube 6 (de/gene_counts.tsv) and opens the way down to the Observatory Deck.

1. Read: "The MultiQC wall".
2. Chart: the MultiQC table of the eight samples (find the row of tube 6). Nothing to answer.
3. **Question** (Dr. Vega): Tube 6 (HM41_sensitive_rep2) has a 5'-3' bias near 0.5; the other tubes are near 1. What does that tell you?
    - **Answer: Its reads pile up at the 3' ends of genes. The RNA was broken before the library was made.** (first of 3 options)
    - Why: The poly(A) beads keep only pieces still joined to the tail, so broken RNA leaves mostly the 3' ends. More than half of its read pairs are marked as duplicates too, consistent with capturing fewer different molecules.
4. Read: "What a PCA map is", "How to read a PCA map", "A map of the eight samples".
5. Chart: the PCA of all eight samples (tube 6 stands apart). Nothing to answer.
6. **Question** (Dr. Vega): The table and the map say the same about tube 6. What do you do with it in the analysis?
    - **Answer: Leave it out and compare the other seven samples.** (first of 3 options)
    - Why: The damage changed its counts, and by a different amount for each gene: no setting repairs that. Leaving a sample out is a decision. Take it now, before you see the full results, and write down why.
7. **Question** (Dr. Vega): Back to the table, without tube 6: Kit B libraries have about 13–14% duplicate read pairs and Kit A libraries about 8%, at similar depth. A colleague blames too many PCR cycles in Kit B. What mainly drives duplication in RNA-seq?
    - **Answer: How many different molecules went in, and how deeply we sequenced.** (first of 3 options)
    - Why: Kit B's libraries started from fewer different molecules, so at the same depth more read pairs repeat. Highly expressed genes also give many identical reads, so RNA-seq duplicates are usually kept.
8. Read: "A map of the seven samples".
9. Chart: the PCA of the seven samples. Nothing to answer.
10. **Decision** (Dr. Vega): Use "Colour by" to try kit, condition and cell line. Which one splits the samples left–right (PC1)?
    - **Suggested: The library kit (Kit A vs Kit B)**
    - Any option lets you go on: a decision is recorded in the Lab Notebook, not marked. With the game's tube split, the Kit A samples sit on one side of PC1 and the Kit B samples on the other (see the table at the sample table, station 2).
11. Read: "Down to the Observatory Deck".

### 13. The Sieve, by hand

Where: **Tally** (who explains) and **Sieve console** (the computer), The Sieve. Opens after checkpoint `pca`. Gives checkpoint `filter`.

> Tally's low-count filter, by hand in R: keep a gene when at least 3 tubes (the smallest group) have at least 10 reads. The same rule as nf-core/differentialabundance's filtering_min_abundance and filtering_min_samples. The kept genes go to the Oracle, and later become the background at the Pathway Gardens.

1. Read: "A tally of every gene".
2. Chart: a few real rows of the count table, sensitive and resistant tubes grouped (find NPY: 1, 2, 0 against 0, 0, 0, 0). Nothing to answer.
3. **Question** (Tally): NPY has 1, 2 and 0 reads in the sensitive tubes and 0, 0, 0 and 0 in the resistant tubes. What can we conclude about expression between the groups?
    - **Answer: There are too few reads to tell whether expression differs.** (first of 3 options)
    - Why: With just three reads across both groups, the difference in counts could be due to chance.
4. Read: "The rule".

    *Finish, then go to **Sieve console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

5. **Console: Sieve console (R).**

    **Fill in the script, then keep the genes with enough reads to count as measured.**
    Open the script (`edit scripts/00_filter.R`, or the button of the file box), replace each `____`, save, then run it. The lines with blanks become:
    ```r
    min_abundance <- 10
    min_samples <- 3
    ```
    ```bash
    Rscript scripts/00_filter.R
    ```
    What the blanks have to say:
    - A sample has "seen" a gene when it has at least 10 reads of it: the number DESeq2's guide suggests.
    - Keep a gene when at least as many samples have seen it as your smallest group has. Count the samples of each condition in de/samples.csv.

    *Finish, then go back to **Tally** for the questions about what you found.*

6. **Question** (Tally): Your table has four resistant tubes and three sensitive ones. Why does the guide set the number of samples by the smallest group?
    - **Answer: So that a gene with enough reads in only one group's tubes still passes.** (first of 3 options)
    - Why: If each of the three sensitive tubes has at least 10 reads, the gene passes even with none in the four resistant tubes. Ask for four and you would throw out exactly the kind of gene you are looking for.
7. Read: "Keep the list".

### 14. DESeq2, by hand

Where: **The Oracle of Dispersion** (who explains) and **Oracle's console** (the computer), Oracle of Dispersion. Opens after checkpoint `filter`. Gives checkpoint `design`.

> First sequencing depth: each library is read to its own depth, so raw counts mislead (PGK1, unchanged, looks higher in the deeper culture). Then the median of ratios (size factors) and a question on a sample sequenced twice as deeply; then what TPM is for (longer genes give more reads; TPM compares genes within a sample) and which table goes into DESeq2 (the gene counts, not TPM). Then the design formula. DESeq2 by hand: an R script with three blanks (the design and the contrast's two levels). One design is accepted, the one that describes how the experiment was done: `~ line + batch + condition` (decision B8, ADR-0024). After the run the console shows the number of genes each design allowed by the sample table gives with the same counts; the Oracle explains how to read `summary(res)` (up, down, outliers, low counts), and the question asks which design a scientist chooses.

1. Read: "First, fair comparisons".
2. **Magic Microscope: Sequencing depth** (5 steps). Press Step until the last one: Next waits for it.
3. **Guide: DESeq2: the median of ratios.** Turn every page (Next page): Next waits for the last page.
4. **Question** (The Oracle of Dispersion): Imagine two samples that differ only in sequencing depth: B was sequenced twice as deeply as A. Gene X has 100 read pairs in A and 200 in B. After normalisation, gene X is…
    - **Answer: about equally expressed in A and B** (first of 3 options)
    - Why: If depth is the only difference, correcting for it removes the twofold gap in counts.
5. **Magic Microscope: Longer genes, more reads** (3 steps). Press Step until the last one: Next waits for it.
6. **Question** (The Oracle of Dispersion): Which pipeline output should go into DESeq2 for differential expression?
    - **Answer: salmon.merged.gene_counts.tsv (estimated counts)** (first of 3 options)
    - Why: DESeq2 needs counts because it estimates its own size factors.
7. **Guide: DESeq2: design and comparison.** Turn every page (Next page): Next waits for the last page.
8. Read: "Ask the right question".

    *Finish, then go to **Oracle's console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

9. **Console: Oracle's console (R).**

    **Run DESeq2 with the design that describes how the experiment was done. (edit scripts/01_deseq2.R, then Rscript scripts/01_deseq2.R)**
    Open the script (`edit scripts/01_deseq2.R`, or the button of the file box), replace each `____`, save, then run it. The lines with blanks become:
    ```r
    dds <- DESeqDataSetFromMatrix(countData = counts, colData = samples, design = ~ line + batch + condition)
    res <- results(dds, contrast = c("condition", "resistant", "sensitive"), alpha = 0.05)
    ```
    ```bash
    Rscript scripts/01_deseq2.R
    ```
    What the blanks have to say:
    - The design is a formula made of column names of de/samples.csv. Name each column that says how a tube was made (its cell line, and the kit of its library), then the condition, last.
    - Compare the resistant cells (resistant) with the sensitive cells (sensitive): the group of interest first, the reference group last.

    - The station is finished after one run. Any other design (`~ condition`, `~ line + condition`, `~ batch + condition`) is refused before R runs; the three terms may come in any order. After the run the console lists the genes at padj < 0.05 of all four designs, the student's marked "← yours". The result goes on to the volcano, the enrichment and the Flow Engine console (second pipeline, blocking `line;batch`).
    - Any change outside the blanks is refused ("is no longer as it was"): restore the file with the file box.

    *Finish, then go back to **The Oracle of Dispersion** for the questions about what you found.*

10. Read: "Reading summary(res)", "Genes set aside".
11. **Question** (The Oracle of Dispersion): My station fitted different designs to the same counts. The number of genes called changed can differ between designs. Which design should a scientist choose?
    - **Answer: The one that describes how the experiment was done, such as cell-line pairs and kits.** (first of 3 options)
    - Why: The design is decided from the experiment, before looking at the results: which cell line each tube came from, and which kit made its library.

### 15. The cut-offs and the volcano plot, by hand

Where: **Dr. Vega** (who explains) and **Volcano console** (the computer), The Volcano. Opens after checkpoint `design`. Gives checkpoint `volcano`.

> First the false discovery rate: one test per gene means many false discoveries at p < 0.05, so DESeq2 reports padj (Benjamini–Hochberg). Then the pipeline's two cut-offs (padj at most 0.05, at least a doubling or halving), and the results drawn as a volcano plot: log2 fold change from left to right, −log10 of padj upwards. It is the pilot's plot, not the final answer.

1. Read: "One test per gene", "What a p-value says", "Thousands of tests at once".
2. **Magic Microscope: Twenty thousand tests** (5 steps). Press Step until the last one: Next waits for it.
3. **Question** (Dr. Vega): DESeq2 runs one test per gene. Imagine 10,000 genes, and suppose none of them truly changed. About how many would still have p < 0.05?
    - **Answer: About 500.** (second of 4 options)
    - Why: 5% of 10,000. Each one is a false discovery: it looks significant with nothing behind it. That is why DESeq2 also reports padj.
4. **Question** (Dr. Vega): If you report genes with padj < 0.05, what does the cut-off control?
    - **Answer: The proportion of reported genes that are false discoveries, at 5% or less on average.** (first of 3 options)
    - Why: In a list of 200 genes, 5% would be 10 false discoveries. That illustrates the target, not a limit on the number in any one list. The adjustment does not tell you which genes are false.
5. Read: "How much did it change?".
6. **Magic Microscope: Fold change and log2** (6 steps). Press Step until the last one: Next waits for it.
7. Read: "Two cut-offs", "Effect size meets evidence".
8. **Magic Microscope: Building a volcano plot** (4 steps). Press Step until the last one: Next waits for it.
9. **Guide: The volcano plot: effect and evidence.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Volcano console** (the gold marker shows it). It was locked until now; it opens its screen at once.*

10. **Console: Volcano console (R).**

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

11. **Question** (Dr. Vega): Consider two example genes. Example 1 has log2 fold change 3 and padj 0.000001. Example 2 has log2 fold change 0.2 and padj 1e-30. Which gene changes more?
    - **Answer: Example 1.** (first of 3 options)
    - Why: A log2 fold change of 3 is 2³ = 8-fold. Example 2's change is well supported but small, about 1.15-fold (2^0.2). Significance and effect size are different questions.
12. Read: "From a plot to a list".

### 16. Enrichment, by hand

Where: **Dr. Vega** (who explains) and **Pathway Gardens console** (the computer), Pathway Gardens. Opens after checkpoint `volcano`. Gives checkpoint `enrich`.

> Over-representation analysis with Gene Ontology: which biological processes hold more of the changed genes than chance would give. Two lists, up and down, one at a time, with adjusted p-values. Then back up to the Launch Bay for the second pipeline.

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
    - Compare with the right background: the genes the Sieve kept (de/kept_genes.txt), the ones DESeq2 tested, not every human gene.
    - Thousands of processes are tested: adjust the p-values with the Benjamini-Hochberg method.

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. Chart: the enriched processes, up and down. Nothing to answer.
5. **Question** (Dr. Vega): Your table lists "epidermal growth factor receptor signaling pathway" among the processes of the genes that go up. What can you write in your report?
    - **Answer: Genes of this process are over-represented among the genes that go up — a hypothesis to test in the lab.** (second of 3 options)
    - Why: The test says the overlap is larger than chance. It does not say what the cells do. An experiment has to show that.
6. **Question** (Dr. Vega): A colleague runs the same test with all human genes as background and finds many more enriched processes. Which result do you trust?
    - **Answer: The one with the genes this experiment could detect as background.** (first of 3 options)
    - Why: Genes that are silent in these melanoma cells could never be in your list. Counting them in the background makes everything these cells express look enriched.
7. **Question** (Dr. Vega): Your table lists Process A: 19 of your genes, 3.6 times more than expected, adjusted p 0.002. A colleague's table also keeps terms with fewer than 10 genes. It lists Process B: 3 genes, 12 times more than expected, adjusted p …
    - **Answer: Process A — many genes, a clear excess and strong evidence.** (first of 3 options)
    - Why: Look at the size of the enrichment, the number of genes behind it and the adjusted p together. Three genes can give a large ratio by chance.

### 17. Teach the Flow Engine, again

Where: **Dr. Vega** (who explains) and **Flow Engine console (second pipeline)** (the computer), Launch Bay. Opens after checkpoint `enrich`. Gives checkpoint `autode`.

> The three R scripts are replaced by a second pipeline, nf-core/differentialabundance, driven by a contrasts file and a params file. Careful: in contrasts.csv the reference group comes first, the opposite of R's `contrast`.

1. Read: "Four scripts, one comparison".
2. **Guide: The second pipeline: your four scripts, automated.** Turn every page (Next page): Next waits for the last page.

    *Finish, then go to **Flow Engine console (second pipeline)** (the gold marker shows it). It was locked until now; it opens its screen at once.*

3. **Console: Flow Engine console (second pipeline).**
    Two files to complete, then one command (file box, or `edit contrasts.csv` and `edit de_params.yaml`).

    `contrasts.csv`: replace the four `____` of the row. For the design `~ line + batch + condition`:
    ```csv
    id,variable,reference,target,blocking
    condition_resistant_vs_sensitive,condition,sensitive,resistant,line;batch
    ```
    - Why: `variable` is the column of the sample table that holds the condition; the reference group (sensitive) comes first here, the target (resistant) second; `blocking` lists the other columns of the design, joined with a semicolon. The file must describe the design run at the Oracle's console: with any other `blocking` the console warns when the file is saved, and the launch is refused.

    `de_params.yaml`: replace the three `____`. The lines to complete:
    ```yaml
    contrasts: contrasts.csv
    matrix: results/star_salmon/salmon.merged.gene_counts.tsv
    gtf: genome/gencode.v50.annotation.gtf
    filtering_min_abundance: 10
    filtering_min_samples: 3
    ```
    - Why: the contrasts file you just wrote, the gene count table that nf-core/rnaseq made, and the annotation those counts were made with. The other lines stay as they are.

    Then launch:
    ```bash
    nextflow run nf-core/differentialabundance -r 2.0.0 \
      -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml
    ```
    - Why: the release is pinned again (`-r 2.0.0`); the profile `rnaseq_deseq2_gprofiler2` chooses DESeq2 for the statistics and g:Profiler for the enrichment. Without `-r` the console asks you to pin the release.

    *Finish, then go back to **Dr. Vega** for the questions about what you found.*

4. **Question** (Dr. Vega): In R you wrote contrast = c("condition", "resistant", "sensitive"). Which row of contrasts.csv (variable, reference, target) says the same?
    - **Answer: condition, sensitive, resistant** (first of 3 options)
    - Why: The contrasts file names the reference group first; R's contrast names it last. Both compare resistant with sensitive cells.

### 18. The full results

Where: **Full results**, Launch Bay. Opens after checkpoint `autode`. Gives checkpoint `results`.

> The full results on the Command Deck: DESeq2 on all the reads of the seven tubes, with the design and cut-offs the team chose. Genes A, B and C are named (EGFR, SDHB, PMEL), then the team finds seven marked genes on its plot.

1. Read: "All the reads, seven tubes", "Three names from the first day", "Seven genes to look at".
2. **Your own volcano plot.** Seven genes carry a yellow ring. **Click EGFR and at least two more** of them; Next waits for that.
    - Higher in the resistant cells (right side): EGFR, EREG, HBEGF, AXL. Lower (left side): SOX10, MITF, PMEL.
    - Why: these are the genes of the story's ending. The growth-signal receptor EGFR and its activators rise; the pigment-cell programme falls.
3. **Question** (Dr. Vega): The pipeline sent g:Profiler one list, the up and the down genes together. You sent two. What can the single list find that your two lists can miss?
    - **Answer: A process whose genes moved both ways, some up and some down.** (first of 3 options)
    - Why: Split in two, each half may be too small to pass; together they can. The price: the single table cannot say which way the process moved. Your two lists can.

### 19. Back to the oncology team

Where: **Dr. Vega**, Launch Bay. Opens after checkpoint `results`. Gives checkpoint `launchkey`.

> The ending, on the Command Deck. The results point to a bypass through EGFR, around the blocked BRAF: a hypothesis for a second drug, not a proof. What is invented and what is real, then the four files that make the Master Launch Key.

1. Read: "Back to the oncology team".
2. **Magic Microscope: The bypass: a side road around the blocked BRAF** (5 steps). Press Step until the last one: Next waits for it.
3. **Question** (Dr. Vega): The team wants a second drug to give together with HXS-6014. Which protein do your results suggest it should block?
    - **Answer: EGFR, where the bypass starts.** (third of 4 options)
    - Why: If the bypass starts at EGFR, blocking it should stop EGFR switching on RAS and close the side road around BRAF. Other receptors, such as PDGFRB and AXL, rose too, so EGFR may not be the only road. Only an experiment can show whether the cells stop growing again. Soon I will show you how real treatments block two points at once.
4. Read: "What is invented, what is real", "Blocking two proteins", "The Master Launch Key".

## Quizzes the Station Director can broadcast

They are not part of the path: the Director sends them to the whole class from the Director console.

- **What does the index inside an adapter do?** → It identifies which sample a read came from. The index is a short known sequence that identifies the sample, so pooled libraries can be sorted after sequencing.
- **In a FASTQ file, what does the quality character '#' (Q2) tell you?** → The base call is very unreliable. Q2 means the base call is very likely wrong — Illumina writes such low-confidence bases with '#', often as N.
- **Which matrix goes into DESeq2?** → Gene counts. Raw (estimated) counts; DESeq2 does its own normalisation. TPM is for within-sample comparisons and plots.
- **padj < 0.05 means…** → On average, at most about 5% of my significant genes are false discoveries. It keeps the expected proportion of false discoveries among the genes you call significant at or below 5%.
- **What mainly drives the duplication rate of an RNA-seq library?** → Input amount and sequencing depth. Library complexity (input amount) relative to sequencing depth; highly expressed genes also produce natural duplicates.
- **Another lab runs nf-core/rnaseq with Salmon alone (pseudo_aligner: salmon, skip_alignment: true) instead of this course's star_salmon. What changes?** → Salmon places the reads on the transcripts itself, with its own index, then shares them out in the same way.. Only the step that decides which transcripts each read fits changes: Salmon places the reads itself, with its own index, instead of counting from STAR's alignments. Salmon then shares out the reads in the same way. With no genome alignments, the quality checks on them are skipped.
