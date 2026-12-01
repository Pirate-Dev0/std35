"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ClipboardEvent } from "react";
import { resendSignupCode, signUp, verifyEmailOtp } from "@/app/actions/auth";
import { Alert, AuthShell, Field, PasswordField, StrengthBar, SubmitButton } from "@/components/espace/auth-ui";
import { IcoLock, IcoMail, IcoUser } from "@/components/espace/icons";
import { site } from "@/config/site";

export function SignupForm({ verifyEmail }: { verifyEmail: string | null }) {
  const [email, setEmail] = useState(verifyEmail ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"form" | "code">(verifyEmail ? "code" : "form");
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    if (!fd.get("agree")) {
      setError("Vous devez accepter les conditions générales.");
      return;
    }
    startTransition(async () => {
      const res = await signUp(fd);
      if (res?.error) setError(res.error);
      else if (res?.needsConfirmation) setStep("code");
    });
  };

  if (step === "code") return <CodeStep email={email} />;

  return (
    <AuthShell>
      <h1>Créer mon compte</h1>
      <p className="sub">Création du site offerte, 35 € HT/mois tout compris.</p>

      <form className="au-form" onSubmit={onSubmit} noValidate>
        {error && <Alert>{error}</Alert>}
        <Field
          id="name"
          label="Votre nom"
          autoComplete="name"
          placeholder="Marie Dupont"
          icon={<IcoUser size={15} />}
          disabled={pending}
          required
        />
        <Field
          id="email"
          label="Adresse email"
          type="email"
          autoComplete="email"
          placeholder="vous@moncommerce.fr"
          icon={<IcoMail size={15} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={pending}
          required
        />
        <PasswordField
          autoComplete="new-password"
          placeholder="8 caractères minimum"
          icon={<IcoLock size={15} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={pending}
          required
          minLength={8}
        >
          <StrengthBar password={password} />
        </PasswordField>

        <label className="check">
          <input type="checkbox" name="agree" value="1" />
          <span>
            J&apos;accepte les conditions générales de {site.name} et le traitement de mes données pour la création de
            mon site (<Link href="/mentions-legales">mentions légales</Link>).
          </span>
        </label>

        <SubmitButton pending={pending} pendingLabel="Création du compte…">
          Créer mon compte
        </SubmitButton>
      </form>

      <p className="au-foot">
        Déjà un compte ? <Link href="/connexion">Se connecter</Link>
      </p>
    </AuthShell>
  );
}

/** Saisie du code à 6 chiffres reçu par email (repris de Revna). */
function CodeStep({ email }: { email: string }) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Accepte aussi le collage / l'autofill iOS du code complet dans une case.
  const onChange = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      setOtp(otp.slice(0, i));
      return;
    }
    setOtp((otp.slice(0, i) + digits + otp.slice(i + digits.length)).slice(0, 6));
    refs.current[Math.min(i + digits.length, 5)]?.focus();
  };

  const verify = () => {
    setError(null);
    setNotice(null);
    const fd = new FormData();
    fd.set("email", email);
    fd.set("token", otp);
    startTransition(async () => {
      const res = await verifyEmailOtp(fd);
      if (res?.error) setError(res.error);
    });
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) {
      e.preventDefault();
      setOtp(otp.slice(0, i - 1));
      refs.current[i - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
    if (e.key === "Enter" && otp.length === 6 && !pending) verify();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    setOtp(digits);
    refs.current[Math.min(digits.length, 5)]?.focus();
  };

  const resend = () => {
    if (cooldown > 0) return;
    setError(null);
    setNotice(null);
    const fd = new FormData();
    fd.set("email", email);
    startTransition(async () => {
      const res = await resendSignupCode(fd);
      if (res?.error) setError(res.error);
      else {
        setNotice("Un nouveau code vient d'être envoyé.");
        setCooldown(60);
      }
    });
  };

  return (
    <AuthShell>
      <div style={{ textAlign: "center" }}>
        <div className="au-ico">
          <IcoMail size={24} />
        </div>
        <h1>Vérifiez votre email</h1>
        <p className="sub">
          Saisissez le code à 6 chiffres envoyé à <strong style={{ color: "var(--db-ink)" }}>{email}</strong>.
        </p>

        <div className={`otp${error ? " err" : ""}`}>
          {Array.from({ length: 6 }).map((_, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={otp[i] ?? ""}
              onChange={(e) => onChange(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onPaste={onPaste}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              autoFocus={i === 0}
              aria-label={`Chiffre ${i + 1} sur 6`}
            />
          ))}
        </div>

        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          {error && <Alert>{error}</Alert>}
          {notice && !error && <Alert tone="ok">{notice}</Alert>}
          <button type="button" className="btn btn-primary btn-block" onClick={verify} disabled={pending || otp.length !== 6}>
            {pending ? "Vérification…" : "Valider le code"}
          </button>
        </div>

        <p className="au-foot">
          Rien reçu ? Regardez dans les spams, ou{" "}
          <button
            type="button"
            onClick={resend}
            disabled={pending || cooldown > 0}
            style={{ border: 0, background: "none", padding: 0, cursor: cooldown > 0 ? "default" : "pointer", fontWeight: 500, color: cooldown > 0 ? "var(--db-ink-4)" : "var(--db-accent)" }}
          >
            {cooldown > 0 ? `renvoyez le code (${cooldown} s)` : "renvoyez le code"}
          </button>
          .
        </p>
      </div>
    </AuthShell>
  );
}
