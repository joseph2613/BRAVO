// Palette Hapicy : blanc, noir, et une touche de jaune.
export const YELLOW = "#ffd43b";
export const INK = "#111111";

/** Couleur de fond des cartes "avis" (noir façon pin's). */
export function colorFor(id: string) {
  void id;
  return INK;
}

/** Les qualités sont toutes en noir : le jaune reste rare. */
export const qualityColor = (k: string) => {
  void k;
  return INK;
};
