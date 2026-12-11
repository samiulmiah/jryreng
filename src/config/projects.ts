// Central project registry. Add an entry here and the galaxy, the index, routing and the info panel pick it up.
// Leave `orbit` out to let the layout place the project automatically (spaced away from existing ones).

export type ProjectStatus = "in-development" | "prototype" | "available" | "archived";
export type SymbolKind = "ford" | "triviature" | "slime" | "generic";

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  description: string;
  status: ProjectStatus;
  palette: { primary: string; secondary: string };
  symbol: SymbolKind;
  /** radius in galaxy units (disk spans ~0.8–9), angle in radians at t=0, y offset above the disk.
   *  speed: rad/s. Keep it equal to PATTERN_SPEED (0.02) so projects co-rotate with the arms and never drift into each other. */
  orbit?: { radius: number; angle: number; speed: number; y: number };
  url?: string;
  sourceUrl?: string;
  preview?: string;
  tags: string[];
  featured: boolean;
  available: boolean;
  visible: boolean;
}

export const projects: Project[] = [
  {
    id: "ford-math",
    title: "Ford Math",
    slug: "ford-math",
    category: "Mathematics / Interactive Visualization",
    summary: "Ford circles, Farey sequences and the geometry hiding inside the rationals.",
    description:
      "An interactive exploration of Ford circles, Farey-related structures and related number-theoretic and geometric patterns. Planned: interactive constructions, zoomable recursive structures, parameter controls and visual explanations of the relationships between them. Final mathematical scope still to be confirmed.",
    status: "in-development",
    palette: { primary: "#6fb6ff", secondary: "#6384ff" },
    symbol: "ford",
    orbit: { radius: 5.2, angle: 2.4, speed: 0.02, y: 0.55 },
    tags: ["number theory", "geometry", "visualization"],
    featured: true,
    available: false,
    visible: true,
  },
  {
    id: "triviature",
    title: "Triviature",
    slug: "triviature",
    category: "AI / Games / Education",
    summary: "Competitive trivia where you pick the topic and AI writes the questions.",
    description:
      "An AI-assisted competitive trivia environment inspired by knowledge-based elimination games and quiz competitions. Planned: user-defined topics, AI-generated questions in several formats, competitive modes, customizable AI opponents, adjustable difficulty, hand-picked question sets and, later, multiplayer.",
    status: "in-development",
    palette: { primary: "#f4b66a", secondary: "#ffd27a" },
    symbol: "triviature",
    orbit: { radius: 6.6, angle: 4.75, speed: 0.02, y: 0.75 },
    tags: ["AI", "games", "education"],
    featured: true,
    available: false,
    visible: true,
  },
  {
    id: "slime",
    title: "This Slime Has No Brain",
    slug: "this-slime-has-no-brain",
    category: "Biology / Algorithms / Simulation",
    summary: "Build a network on a generated map, then race a simulated slime mold.",
    description:
      "A competition between you and a simulated slime mold. Generate a map with obstacles and food sources, build your own network, and watch the slime grow its own. Planned comparisons: total length, travel distance, efficiency, resource use, connectivity and resilience over time. It explores emergent biological optimization without assuming the slime always finds the optimal answer.",
    status: "in-development",
    palette: { primary: "#75e6a4", secondary: "#f3e46b" },
    symbol: "slime",
    orbit: { radius: 4.1, angle: 0.55, speed: 0.02, y: 0.45 },
    tags: ["biology", "algorithms", "simulation", "game"],
    featured: true,
    available: false,
    visible: true,
  },
];

export const statusLabel: Record<ProjectStatus, string> = {
  "in-development": "In development",
  prototype: "Prototype",
  available: "Available",
  archived: "Archived",
};
