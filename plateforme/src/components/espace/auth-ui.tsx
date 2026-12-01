"use client";

import Link from "next/link";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { site } from "@/config/site";
import { EyeIcon, IcoAlert, IcoSpinner } from "./icons";

/** Logo texte, comme dans la nav de la landing. */
export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      {site.name}
    </span>
  );
}

/** Cadre commun des pages d'authentification : logo + carte centrée. */
export function AuthShell({
  children,
  wide,
  legal,
}: {
  children: ReactNode;
  wide?: boolean;
  legal?: boolean;
}) {
  return (
    <div className="au">
      <Link
        href="/"
        className="au-logo"
        aria-label={`${site.name}, retour à l'accueil`}
      >
        <Wordmark />
      </Link>
      <div className={`au-card${wide ? " wide" : ""}`}>{children}</div>
      {legal && (
        <p className="au-legal">
          En continuant, vous acceptez les conditions générales de {site.name}.
          Voir les <Link href="/mentions-legales">mentions légales</Link>.
        </p>
      )}
    </div>
  );
}

export function Alert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "ok" | "info";
}) {
  return (
    <div
      className={`alert${tone === "error" ? "" : " " + tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <IcoAlert size={15} />
      <span>{children}</span>
    </div>
  );
}

type FieldProps = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  aside?: ReactNode;
  hint?: ReactNode;
  invalid?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

/** Champ texte avec icône (repris des pages Revna). */
export function Field({
  id,
  label,
  icon,
  aside,
  hint,
  invalid,
  ...input
}: FieldProps) {
  return (
    <div className="fld">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <label htmlFor={id} className="lbl">
          {label}
        </label>
        {aside}
      </div>
      <div className={`inp${invalid ? " err" : ""}`}>
        {icon}
        <input id={id} name={id} {...input} />
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

/** Champ mot de passe avec bouton afficher/masquer. */
export function PasswordField({
  id = "password",
  label = "Mot de passe",
  icon,
  aside,
  children,
  ...input
}: {
  id?: string;
  label?: string;
  icon?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type">) {
  const [show, setShow] = useState(false);
  return (
    <div className="fld">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <label htmlFor={id} className="lbl">
          {label}
        </label>
        {aside}
      </div>
      <div className="inp">
        {icon}
        <input id={id} name={id} type={show ? "text" : "password"} {...input} />
        <button
          type="button"
          className="eye"
          onClick={() => setShow((v) => !v)}
          aria-label={
            show ? "Masquer le mot de passe" : "Afficher le mot de passe"
          }
        >
          <EyeIcon open={show} />
        </button>
      </div>
      {children}
    </div>
  );
}

export function SubmitButton({
  pending,
  children,
  pendingLabel,
}: {
  pending: boolean;
  children: ReactNode;
  pendingLabel: string;
}) {
  return (
    <button
      type="submit"
      className="btn btn-primary btn-block"
      disabled={pending}
    >
      {pending ? (
        <>
          <IcoSpinner size={16} /> {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Score 0-4 de solidité du mot de passe (repris de Revna). */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;
}

const STRENGTH_COLORS = [
  "",
  "var(--db-coral)",
  "var(--db-amber)",
  "var(--db-accent)",
  "var(--db-green)",
];

export function StrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const s = passwordStrength(password);
  return (
    <div className="strength" aria-hidden>
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={s >= i ? { background: STRENGTH_COLORS[s] } : undefined}
        />
      ))}
    </div>
  );
}
