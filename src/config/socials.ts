// Social links. An empty url means "not configured": it is shown disabled, never guessed.
export interface Social { id: string; label: string; url: string }

export const socials: Social[] = [
  { id: "youtube", label: "YouTube", url: "" },
  { id: "instagram", label: "Instagram", url: "" },
  { id: "tiktok", label: "TikTok", url: "" },
  { id: "github", label: "GitHub", url: "" },
];
