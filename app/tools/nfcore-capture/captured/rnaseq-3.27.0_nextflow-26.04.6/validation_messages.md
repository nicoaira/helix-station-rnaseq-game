# Real nf-schema validation messages (nf-core/rnaseq 3.27.0, Nextflow 26.04.6)

Captured 2026-11-08 by running the pinned pipeline locally (`-profile docker`,
agent-detection variables unset); validation stops before any task runs.
These are the exact formats the game's validator reproduces.

```text
ERROR ~ Validation of pipeline parameters failed!

 -- Check '.nextflow.log' file for details
The following invalid input values have been detected:

* --aligner (star): Expected any of [[star_salmon, star_rsem, hisat2, bowtie2_salmon]]
```

```text
* --input (samples.txt): "samples.txt" does not match regular expression [^\S+\.csv$] (The input must be a valid CSV file path with no spaces, ending in '.csv', and must exist.)
* --input (samples.txt): the file or directory 'samples.txt' does not exist (The input must be a valid CSV file path with no spaces, ending in '.csv', and must exist.)
```

```text
* Missing required parameter(s): outdir
```

```text
* --gtf (g.gtf): the file or directory 'g.gtf' does not exist (The GTF file must have a .gtf or .gtf.gz extension, must not contain spaces, and must exist.)
* --fasta (g.fa): the file or directory 'g.fa' does not exist (The FASTA file path must end with .fa, .fna, .fasta optionally with .gz, must not contain spaces, and must exist.)
```

```text
* --skip_alignment (true): Value is [string] but should be [boolean]
```

Samplesheet validation (strandedness `stranded`):

```text
* --input (bad_sheet.csv): Validation of file failed:
	-> Entry 1: Error for field 'strandedness' (stranded): Expected any of [[forward, reverse, unstranded, auto]] (Strandedness must be provided and be one of 'auto', 'forward', 'reverse' or 'unstranded')
```

Unknown parameter (a typo) is only a **warning**; the run continues:

```text
WARN: The following invalid input values have been detected:

* --trimer: fastp
```
