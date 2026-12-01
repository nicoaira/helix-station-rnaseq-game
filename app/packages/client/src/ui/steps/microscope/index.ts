import type { SceneId } from "@ttt/shared";
import { cdna, ligation, polya } from "./scenes-library";
import { overview } from "./scenes-intro";
import { length } from "./scenes-norm";
import { depth } from "./scenes-depth";
import { pcr, readthrough, sbs } from "./scenes-seq";
import { align, fastq, fdr, volcano } from "./scenes-more";
import { star_lookup, star_mmp, star_sa, star_sjdb, star_translate } from "./scenes-star";
import { salmon_build, salmon_em, salmon_isoforms, salmon_lookup, salmon_score, salmon_strand, salmon_words, why_index } from "./scenes-index";
import { demux, samples } from "./scenes-samples";
import { bypass } from "./scenes-bypass";
import { braf } from "./scenes-braf";
import { qc_report } from "./scenes-qc";
import { foldchange } from "./scenes-foldchange";
import type { SceneDef } from "./types";

export const SCENE_DEFS: Record<SceneId, SceneDef> = { bypass, overview, polya, cdna, ligation, pcr, sbs, fastq, readthrough, align, length, depth, fdr, volcano, why_index, star_sa, star_lookup, star_mmp, star_sjdb, star_translate, salmon_words, salmon_build, salmon_lookup, salmon_score, salmon_strand, salmon_em, salmon_isoforms, samples, demux, braf, qc_report, foldchange };
export type { SceneDef } from "./types";
