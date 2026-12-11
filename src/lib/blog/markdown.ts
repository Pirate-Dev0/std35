/**
 * Markdown d'un article → HTML de la page, plus le sommaire (titres H2).
 * Utilisé au build (pages statiques) et, plus tard, par l'aperçu des articles dans l'admin.
 */
import { Marked, type Tokens } from "marked";

export type TocItem = { id: string; text: string };

export type RenderedArticle = {
  /** HTML découpé aux endroits « <!-- offre --> » : l'encadré de l'offre va entre deux morceaux. */
  parts: string[];
  toc: TocItem[];
};

const OFFER_MARK = "\u0000OFFRE\u0000";

/** « Combien ça coûte ? » → « combien-ca-coute » */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;|&#\d+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const stripTags = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/**
 * @param images largeur et hauteur des images de public/ (IMAGES de @/lib/blog), pour width/height.
 */
export function renderArticle(markdown: string, images: Record<string, [number, number]> = {}): RenderedArticle {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const marked = new Marked({ gfm: true });

  marked.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Heading["tokens"]) => string } }, { tokens, depth }: Tokens.Heading) {
        const html = this.parser.parseInline(tokens);
        // Un seul H1 par page (le titre de l'article) : un « # » dans le texte devient un H2.
        const level = Math.min(Math.max(depth, 2), 4);
        let id = slugify(html) || "partie";
        for (let n = 2; used.has(id); n++) id = `${slugify(html)}-${n}`;
        used.add(id);
        if (level === 2) toc.push({ id, text: stripTags(html) });
        return `<h${level} id="${id}">${html}</h${level}>\n`;
      },
      image({ href, title, text }: Tokens.Image) {
        const size = images[href];
        const attrs = [
          `src="${escapeAttr(href)}"`,
          `alt="${escapeAttr(text)}"`,
          size ? `width="${size[0]}" height="${size[1]}"` : "",
          'loading="lazy" decoding="async"',
        ].filter(Boolean);
        const img = `<img ${attrs.join(" ")}>`;
        return title ? `<figure>${img}<figcaption>${escapeAttr(title)}</figcaption></figure>` : img;
      },
      link(this: { parser: { parseInline: (t: Tokens.Link["tokens"]) => string } }, { href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?std35\.com(\/|$)/.test(href);
        const t = title ? ` title="${escapeAttr(title)}"` : "";
        const ext = external ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${escapeAttr(href)}"${t}${ext}>${inner}</a>`;
      },
      html({ text }: Tokens.HTML | Tokens.Tag) {
        if (/^\s*<!--\s*offre\s*-->\s*$/i.test(text)) return OFFER_MARK;
        // Autres commentaires (notes de rédaction) : jamais affichés.
        if (/^\s*<!--[\s\S]*-->\s*$/.test(text)) return "";
        return text;
      },
    },
  });

  const html = (marked.parse(markdown, { async: false }) as string)
    // Tableaux : défilement horizontal sur téléphone
    .replace(/<table>/g, '<div class="tbl"><table>')
    .replace(/<\/table>/g, "</table></div>")
    // Le repère de l'offre est seul dans son paragraphe quand il est écrit en ligne
    .replace(new RegExp(`<p>\\s*${OFFER_MARK}\\s*</p>`, "g"), OFFER_MARK);

  return { parts: html.split(OFFER_MARK), toc };
}
