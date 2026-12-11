import type { Case } from "../lib/case";
import analysis from "./analysis";
import canary from "./canary";
import create from "./create";
import approved from "./edit-approved-audit";
import confirm from "./edit-confirm-first";
import measure from "./measure";
import poSpec from "./po-spec";
import query from "./query";
import routing from "./routing";

export const CASES: Case[] = [canary, confirm, approved, ...query, ...routing, ...create, analysis, ...poSpec, ...measure];
