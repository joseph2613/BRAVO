// Palette vive de Hapicy (sur fond sombre). Le texte posé sur ces couleurs est noir.
export const VIVID = {
  yellow: "#ffd43b",
  pink: "#ff5c9a",
  orange: "#ff8a3d",
  mint: "#2fd6a0",
  sky: "#4cc2ff",
  violet: "#a184ff",
} as const;

const ORDER = [VIVID.pink, VIVID.mint, VIVID.sky, VIVID.orange, VIVID.violet, VIVID.yellow];

/** Une couleur stable pour un identifiant (avis, personne…). */
export function colorFor(id: string) {
  return ORDER[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % ORDER.length];
}

/** Chaque qualité a sa couleur, partout dans l'app. */
export const QUALITY_COLOR: Record<string, string> = {
  accueil: VIVID.sky,
  sourire: VIVID.yellow,
  conseil: VIVID.violet,
  rapidite: VIVID.orange,
  professionnalisme: VIVID.mint,
};
export const qualityColor = (k: string) => QUALITY_COLOR[k] ?? VIVID.yellow;
