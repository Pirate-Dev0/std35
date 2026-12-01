"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "@/components/espace/auth-ui";
import {
  IcoFile,
  IcoSpinner,
  IcoUpload,
  IcoX,
} from "@/components/espace/icons";
import { site as siteConfig } from "@/config/site";
import { createClient } from "@/lib/supabase/client";
import { DAYS, LINKS, frDate, type SiteContent } from "@/lib/espace";
import type { DashboardProps } from "./dashboard";
import { dbError, useMutation } from "./use-mutation";

const BUCKET = "contenu";
const MAX_FILE = 10 * 1024 * 1024; // = file_size_limit du bucket
const ACCEPT_IMG = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const ACCEPT_MENU = ACCEPT_IMG + ",application/pdf";

const STYLE_OPTIONS = [
  {
    value: "street",
    label: "Street",
    desc: "Coloré, typo grasse : burgers, tacos, pizza",
    swatch: "linear-gradient(135deg,#FF3E13,#FFC531)",
  },
  {
    value: "nuit",
    label: "Nuit",
    desc: "Sombre et chic : bars, cocktails, gastro",
    swatch: "linear-gradient(135deg,#140c24,#4b2a6b 60%,#c58b3a)",
  },
  {
    value: "clair",
    label: "Clair",
    desc: "Lumineux : cafés, bistrots, boulangeries",
    swatch: "linear-gradient(135deg,#FFF8EC,#E9DCC6)",
  },
  {
    value: "conseil",
    label: "Conseillez-moi",
    desc: "On choisit le style qui vous va",
    swatch: "repeating-linear-gradient(45deg,#F2F7FF 0 8px,#E0EAFF 8px 16px)",
  },
] as const;

type FileKey = "logo_path" | "photo_paths" | "menu_paths";

export function ContentPanel({
  user,
  business,
  site,
  content,
  emptyContent,
}: DashboardProps) {
  const initial = content ?? emptyContent;
  const [form, setForm] = useState<SiteContent>(initial);
  const [removed, setRemoved] = useState<string[]>([]);
  const [uploading, setUploading] = useState<FileKey | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const { run, pending, error, success, setSuccess } = useMutation();

  const dirty = useMemo(
    () => JSON.stringify(strip(form)) !== JSON.stringify(strip(initial)),
    [form, initial],
  );
  const submitted = Boolean(site.content_submitted_at);
  const locked = site.status === "suspendu";

  const set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    setSuccess(null);
    setForm((f) => ({ ...f, [key]: value }));
  };

  // Miniatures : URLs signées (bucket privé), valables 1 h.
  const allPaths = useMemo(
    () =>
      [form.logo_path, ...form.photo_paths, ...form.menu_paths].filter(
        (p): p is string => Boolean(p),
      ),
    [form.logo_path, form.photo_paths, form.menu_paths],
  );
  useEffect(() => {
    const missing = allPaths.filter((p) => !thumbs[p] && !p.endsWith(".pdf"));
    if (!missing.length) return;
    createClient()
      .storage.from(BUCKET)
      .createSignedUrls(missing, 3600)
      .then(({ data }) => {
        if (!data) return;
        setThumbs((t) => {
          const next = { ...t };
          data.forEach((d) => {
            if (d.path && d.signedUrl) next[d.path] = d.signedUrl;
          });
          return next;
        });
      });
  }, [allPaths, thumbs]);

  const upload = async (key: FileKey, files: FileList | null) => {
    if (!files?.length) return;
    setUploadError(null);
    const list = Array.from(files);
    const tooBig = list.find((f) => f.size > MAX_FILE);
    if (tooBig) {
      setUploadError(`« ${tooBig.name} » dépasse 10 Mo.`);
      return;
    }
    setUploading(key);
    const supabase = createClient();
    const folder =
      key === "logo_path" ? "logo" : key === "photo_paths" ? "photos" : "menu";
    const uploaded: string[] = [];
    for (const file of key === "logo_path" ? list.slice(0, 1) : list) {
      const path = `${user.id}/${folder}/${Date.now()}-${slug(file.name)}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type || undefined });
      if (error) {
        setUploadError(
          `Envoi de « ${file.name} » impossible. Formats acceptés : JPG, PNG, WebP, HEIC${key === "menu_paths" ? ", PDF" : ""}.`,
        );
        break;
      }
      uploaded.push(path);
    }
    setUploading(null);
    if (!uploaded.length) return;
    setSuccess(null);
    setForm((f) => {
      if (key === "logo_path") {
        if (f.logo_path) setRemoved((r) => [...r, f.logo_path!]);
        return { ...f, logo_path: uploaded[0] };
      }
      return { ...f, [key]: [...f[key], ...uploaded].slice(0, 40) };
    });
  };

  const removeFile = (key: FileKey, path: string) => {
    setSuccess(null);
    setRemoved((r) => [...r, path]);
    setForm((f) =>
      key === "logo_path"
        ? { ...f, logo_path: null }
        : { ...f, [key]: f[key].filter((p) => p !== path) },
    );
  };

  const save = (andSubmit: boolean) =>
    run(
      async () => {
        const supabase = createClient();
        const { error } = await supabase.from("site_content").upsert({
          business_id: business.id,
          description: form.description?.trim() || null,
          hours: cleanRecord(form.hours),
          menu: form.menu?.trim() || null,
          links: cleanRecord(form.links),
          style_wish: form.style_wish,
          colors: form.colors?.trim() || null,
          notes: form.notes?.trim() || null,
          logo_path: form.logo_path,
          photo_paths: form.photo_paths,
          menu_paths: form.menu_paths,
        });
        if (error) return dbError(error);
        // Fichiers retirés : supprimés seulement une fois le contenu enregistré.
        if (removed.length) {
          await supabase.storage.from(BUCKET).remove(removed);
          setRemoved([]);
        }
        if (andSubmit) {
          const { error: e2 } = await supabase.rpc("submit_site_content");
          if (e2) return dbError(e2);
        }
      },
      andSubmit
        ? `Bien reçu ! On attaque la création de votre site.`
        : "Enregistré.",
    );

  return (
    <>
      <div className="hello">
        <h1>Mon contenu</h1>
        <p>
          Tout ce qu&apos;il faut pour créer le site de {business.name}. Pas
          besoin que ce soit parfait : on améliore vos vraies photos et on met
          en forme vos textes.
        </p>
      </div>

      {submitted && (
        <Alert tone="info">
          Contenu envoyé le {frDate(site.content_submitted_at)}. Vous pouvez
          encore le compléter : vos changements sont visibles par l&apos;équipe
          dès que vous enregistrez.
        </Alert>
      )}

      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          save(!submitted);
        }}
      >
        <fieldset
          disabled={locked || pending}
          style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}
        >
          <div className="form-sec">
            <h2 className="section-t">Présentation</h2>
            <div className="fld">
              <label htmlFor="description">
                Votre commerce en quelques lignes
              </label>
              <textarea
                id="description"
                className="ta"
                rows={4}
                maxLength={4000}
                value={form.description ?? ""}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Ex. : Burgers smashés maison depuis 2019, pain du boulanger d'à côté, frites fraîches coupées chaque matin."
              />
            </div>
          </div>

          <div className="form-sec">
            <h2 className="section-t">Logo et photos</h2>
            <FilePicker
              label="Logo"
              hint="Le fichier le plus net que vous avez. Pas de logo ? Pas de souci, on utilisera le nom."
              paths={form.logo_path ? [form.logo_path] : []}
              thumbs={thumbs}
              accept={ACCEPT_IMG}
              busy={uploading === "logo_path"}
              onPick={(f) => upload("logo_path", f)}
              onRemove={(p) => removeFile("logo_path", p)}
            />
            <FilePicker
              label="Photos"
              hint="Plats, devanture, salle, équipe. Les vraies photos de votre téléphone suffisent : on les détoure et on les retouche."
              paths={form.photo_paths}
              thumbs={thumbs}
              accept={ACCEPT_IMG}
              multiple
              busy={uploading === "photo_paths"}
              onPick={(f) => upload("photo_paths", f)}
              onRemove={(p) => removeFile("photo_paths", p)}
            />
            {uploadError && <Alert>{uploadError}</Alert>}
          </div>

          <div className="form-sec">
            <h2 className="section-t">Menu, services et prix</h2>
            <div className="fld">
              <label htmlFor="menu">Écrivez-le ici…</label>
              <textarea
                id="menu"
                className="ta"
                rows={8}
                maxLength={20000}
                value={form.menu ?? ""}
                onChange={(e) => set("menu", e.target.value)}
                placeholder={
                  "Burgers\n- Classic : 11,50 €\n- Bacon cheese : 13 €\n\nMenus\n- Menu midi (burger + frites + boisson) : 15 €"
                }
              />
            </div>
            <FilePicker
              label="…ou envoyez une photo / un PDF de votre carte"
              paths={form.menu_paths}
              thumbs={thumbs}
              accept={ACCEPT_MENU}
              multiple
              busy={uploading === "menu_paths"}
              onPick={(f) => upload("menu_paths", f)}
              onRemove={(p) => removeFile("menu_paths", p)}
            />
          </div>

          <div className="form-sec">
            <h2 className="section-t">Horaires</h2>
            <p className="hint" style={{ margin: "-6px 0 0" }}>
              Laissez vide les jours de fermeture.
            </p>
            <div className="hours">
              {DAYS.map((d) => (
                <HoursRow
                  key={d}
                  day={d}
                  value={form.hours[d] ?? ""}
                  onChange={(v) => set("hours", { ...form.hours, [d]: v })}
                />
              ))}
            </div>
          </div>

          <div className="form-sec">
            <h2 className="section-t">Liens</h2>
            <div className="grid2">
              {LINKS.map((l) => (
                <div className="fld" key={l.key}>
                  <label htmlFor={`link-${l.key}`}>{l.label}</label>
                  <div className="inp">
                    <input
                      id={`link-${l.key}`}
                      value={form.links[l.key] ?? ""}
                      onChange={(e) =>
                        set("links", { ...form.links, [l.key]: e.target.value })
                      }
                      placeholder={l.placeholder}
                      maxLength={300}
                      inputMode="url"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="form-sec">
            <h2 className="section-t">Style</h2>
            <div
              className="styles"
              role="radiogroup"
              aria-label="Style du site"
            >
              {STYLE_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={form.style_wish === s.value}
                  className={`style-opt${form.style_wish === s.value ? " on" : ""}`}
                  onClick={() => set("style_wish", s.value)}
                >
                  <div className="sw" style={{ background: s.swatch }} />
                  <b>{s.label}</b>
                  <span>{s.desc}</span>
                </button>
              ))}
            </div>
            <div className="grid2">
              <div className="fld">
                <label htmlFor="colors">Couleurs à respecter</label>
                <div className="inp">
                  <input
                    id="colors"
                    value={form.colors ?? ""}
                    onChange={(e) => set("colors", e.target.value)}
                    placeholder="Ex. : rouge et jaune comme la devanture"
                    maxLength={300}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="form-sec">
            <h2 className="section-t">Autre chose ?</h2>
            <div className="fld">
              <label htmlFor="notes">
                Sites que vous aimez, infos à mettre en avant, contraintes…
              </label>
              <textarea
                id="notes"
                className="ta"
                rows={3}
                maxLength={4000}
                value={form.notes ?? ""}
                onChange={(e) => set("notes", e.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <div className="sticky-save">
          <span className="msg">
            {error ? (
              <span style={{ color: "var(--db-coral)" }}>{error}</span>
            ) : success ? (
              <span style={{ color: "var(--db-green)" }}>{success}</span>
            ) : dirty ? (
              "Modifications non enregistrées"
            ) : submitted ? (
              "À jour"
            ) : (
              `Enregistrez en cours de route, puis envoyez à ${siteConfig.name}.`
            )}
          </span>
          {!submitted && (
            <button
              type="button"
              className="btn"
              onClick={() => save(false)}
              disabled={pending || locked || !dirty || Boolean(uploading)}
            >
              Enregistrer le brouillon
            </button>
          )}
          <button
            type="submit"
            className="btn btn-accent"
            disabled={
              pending || locked || Boolean(uploading) || (submitted && !dirty)
            }
          >
            {pending ? <IcoSpinner size={15} /> : null}
            {submitted ? "Enregistrer" : `Envoyer à ${siteConfig.name}`}
          </button>
        </div>
      </form>
    </>
  );
}

function HoursRow({
  day,
  value,
  onChange,
}: {
  day: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <>
      <label className="day" htmlFor={`h-${day}`}>
        {day}
      </label>
      <div className="inp">
        <input
          id={`h-${day}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ex. : 12h-14h30 / 19h-22h30"
          maxLength={120}
        />
      </div>
    </>
  );
}

function FilePicker({
  label,
  hint,
  paths,
  thumbs,
  accept,
  multiple,
  busy,
  onPick,
  onRemove,
}: {
  label: string;
  hint?: string;
  paths: string[];
  thumbs: Record<string, string>;
  accept: string;
  multiple?: boolean;
  busy: boolean;
  onPick: (files: FileList | null) => void;
  onRemove: (path: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  return (
    <div className="fld">
      <span className="lbl">{label}</span>
      {hint && <span className="hint">{hint}</span>}
      <div className="files">
        {paths.map((p) => (
          <div className="file" key={p}>
            {thumbs[p] && !broken[p] ? (
              // eslint-disable-next-line @next/next/no-img-element -- URL signée Supabase, pas d'optimisation Next.
              <img
                src={thumbs[p]}
                alt=""
                onError={() => setBroken((b) => ({ ...b, [p]: true }))}
              />
            ) : (
              <span
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  wordBreak: "break-all",
                }}
              >
                <IcoFile size={18} />
                {fileName(p)}
              </span>
            )}
            <button
              type="button"
              className="x"
              onClick={() => onRemove(p)}
              aria-label={`Retirer ${fileName(p)}`}
            >
              <IcoX size={13} />
            </button>
          </div>
        ))}
        {(multiple || paths.length === 0) && (
          <button
            type="button"
            className="drop"
            onClick={() => input.current?.click()}
            disabled={busy}
          >
            {busy ? (
              <IcoSpinner size={18} />
            ) : (
              <span
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <IcoUpload size={18} />
                Ajouter
              </span>
            )}
          </button>
        )}
        {!multiple && paths.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ alignSelf: "center" }}
            onClick={() => input.current?.click()}
            disabled={busy}
          >
            Remplacer
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** Nom de fichier sûr pour le stockage (sans accents ni espaces). */
const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9.]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-80)
    .toLowerCase();

const fileName = (path: string) =>
  path.split("/").pop()?.replace(/^\d+-/, "") ?? path;

const cleanRecord = (r: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(r)
      .map(([k, v]) => [k, v.trim()])
      .filter(([, v]) => v),
  );

/** Pour comparer le formulaire au contenu enregistré sans tenir compte des champs vides. */
const strip = (c: SiteContent) => ({
  ...c,
  updated_at: undefined,
  description: c.description?.trim() || "",
  menu: c.menu?.trim() || "",
  colors: c.colors?.trim() || "",
  notes: c.notes?.trim() || "",
  hours: cleanRecord(c.hours),
  links: cleanRecord(c.links),
});
