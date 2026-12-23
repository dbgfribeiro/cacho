/** Without accents or capitals, so "Maçã" and "maca" compare as equal. */
export const plain = (text: string) => text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
