import { describe, expect, it } from "vitest";
import { comfyGraphInspection } from "../../../src/api/contentWorkflowSchemas";

const base = {
  inspection_version: "comfy-inspection-v1" as const,
  format: "comfy-api" as const,
  structurally_valid: false,
  execution_status: "not_admitted" as const,
  node_count: 1,
  link_count: 0,
  signature_snapshot: "ComfyUI@4d64a8bc/nodes.py; output signatures only",
  classes: [
    {
      class_type: "SaveImage",
      node_count: 1,
      dependency_status: "unverified" as const,
      output_count: 1,
    },
  ],
  issues: [
    {
      severity: "error" as const,
      code: "INVALID_LINK",
      node_id: "7",
      input: "images",
      message: "A direct link needs [node_id, output_index].",
    },
  ],
  limitations: ["Offline inspection only."],
};

const blanks = ["", "   ", "\u200b", "\u2800", "\u0085", "\u0007", "\uFFF9", "\u{13430}"];

describe("comfyGraphInspection blank-rendering fields", () => {
  it("accepts visible signature/node/input and omitted optionals, keeping caps", () => {
    expect(comfyGraphInspection.safeParse(base).success).toBe(true);
    const omitted = {
      ...base,
      issues: [{ severity: "error" as const, code: "X", message: "m" }],
    };
    expect(comfyGraphInspection.safeParse(omitted).success).toBe(true);
    expect(
      comfyGraphInspection.safeParse({
        ...base,
        signature_snapshot: "a".repeat(201),
      }).success,
    ).toBe(false);
    expect(
      comfyGraphInspection.safeParse({
        ...base,
        issues: [{ ...base.issues[0], node_id: "a".repeat(161) }],
      }).success,
    ).toBe(false);
  });

  it("refuses blank-rendering signature_snapshot, node_id and input at their own paths", () => {
    for (const blank of blanks) {
      const sig = comfyGraphInspection.safeParse({
        ...base,
        signature_snapshot: blank,
      });
      expect(sig.success).toBe(false);
      if (!sig.success)
        expect(sig.error.issues.map((i) => i.path)).toContainEqual([
          "signature_snapshot",
        ]);
      for (const field of ["node_id", "input"] as const) {
        const parsed = comfyGraphInspection.safeParse({
          ...base,
          issues: [{ ...base.issues[0], [field]: blank }],
        });
        expect(parsed.success).toBe(false);
        if (!parsed.success)
          expect(parsed.error.issues.map((i) => i.path)).toContainEqual([
            "issues",
            0,
            field,
          ]);
      }
    }
  });
});
