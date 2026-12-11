export type QualityLevel = "low" | "medium" | "high";
export type QualitySetting = QualityLevel | "auto";

export const QUALITY: Record<QualityLevel, { particles: number; dpr: number }> = {
  low: { particles: 2500, dpr: 1 },
  medium: { particles: 6000, dpr: 1.5 },
  high: { particles: 12000, dpr: 2 },
};

/** Starting guess for auto mode; the frame-time monitor in World steps it down if frames are slow. */
export function initialAutoLevel(): QualityLevel {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (coarse || cores <= 2) return "low";
  return cores >= 8 ? "high" : "medium";
}
