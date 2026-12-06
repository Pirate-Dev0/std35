import { createCn } from "cn/config";

/**
 * Fusion des classes Tailwind (clsx + résolution des conflits, comme tailwind-merge).
 * Les tailles de l'espace client (text-title, text-stat, text-h2, text-body, text-ui, text-meta : voir globals.css)
 * sont déclarées ici comme tailles de police. Sans ça, `cn` les prend pour des couleurs et les supprime dès qu'une
 * couleur text-dash-* arrive après dans la même liste.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["title", "stat", "h2", "body", "ui", "meta"] }],
    },
  },
});
