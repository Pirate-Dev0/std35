"use client";

import { useState, useTransition, type FormEvent } from "react";
import { signOut, updatePassword } from "@/app/actions/auth";
import {
  Alert,
  Field,
  PasswordField,
  StrengthBar,
} from "@/components/espace/auth-ui";
import {
  IcoGlobe,
  IcoLock,
  IcoPhone,
  IcoPin,
  IcoStore,
  IcoUser,
} from "@/components/espace/icons";
import { createClient } from "@/lib/supabase/client";
import { ACTIVITIES } from "@/lib/espace";
import type { DashboardProps } from "./dashboard";
import { dbError, useMutation } from "./use-mutation";

export function SettingsPanel({ user, business }: DashboardProps) {
  return (
    <>
      <div className="hello">
        <h1>Paramètres</h1>
        <p>Votre profil, votre commerce et la sécurité du compte.</p>
      </div>
      <div className="grid-main">
        <div className="stack">
          <BusinessCard business={business} />
        </div>
        <div className="stack">
          <ProfileCard fullName={user.fullName} email={user.email} />
          <PasswordCard />
        </div>
      </div>
    </>
  );
}

function BusinessCard({ business }: Pick<DashboardProps, "business">) {
  const { run, pending, error, success } = useMutation();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    run(async () => {
      if (!v("name")) return "Le nom du commerce est obligatoire.";
      const { error } = await createClient()
        .from("businesses")
        .update({
          name: v("name"),
          activity: v("activity") ?? "autre",
          address: v("address"),
          city: v("city"),
          phone: v("phone"),
          current_website: v("current_website"),
        })
        .eq("id", business.id);
      return dbError(error);
    }, "Commerce mis à jour.");
  };

  return (
    <section className="card" aria-labelledby="biz-h">
      <div className="card-h">
        <h2 id="biz-h">Mon commerce</h2>
      </div>
      <form className="card-b au-form" onSubmit={onSubmit}>
        <Field
          id="name"
          label="Nom"
          defaultValue={business.name}
          icon={<IcoStore size={15} />}
          maxLength={120}
          required
        />
        <div className="fld">
          <label htmlFor="activity" className="lbl">
            Activité
          </label>
          <div className="inp">
            <select
              id="activity"
              name="activity"
              defaultValue={business.activity}
            >
              {ACTIVITIES.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Field
          id="address"
          label="Adresse"
          defaultValue={business.address ?? ""}
          icon={<IcoPin size={15} />}
          autoComplete="street-address"
          maxLength={300}
        />
        <div className="grid2">
          <Field
            id="city"
            label="Ville"
            defaultValue={business.city ?? ""}
            icon={<IcoPin size={15} />}
            maxLength={120}
          />
          <Field
            id="phone"
            label="Téléphone"
            type="tel"
            defaultValue={business.phone ?? ""}
            icon={<IcoPhone size={15} />}
            maxLength={40}
          />
        </div>
        <Field
          id="current_website"
          label="Site actuel"
          defaultValue={business.current_website ?? ""}
          icon={<IcoGlobe size={15} />}
          maxLength={300}
        />
        {error && <Alert>{error}</Alert>}
        {success && <Alert tone="ok">{success}</Alert>}
        <div>
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </section>
  );
}

function ProfileCard({ fullName, email }: { fullName: string; email: string }) {
  const { run, pending, error, success } = useMutation();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(
      new FormData(e.currentTarget).get("full_name") ?? "",
    ).trim();
    run(async () => {
      if (!name) return "Indiquez votre nom.";
      const { error } = await createClient().auth.updateUser({
        data: { full_name: name.slice(0, 120) },
      });
      return error ? "Enregistrement impossible. Réessayez." : null;
    }, "Profil mis à jour.");
  };

  return (
    <section className="card" aria-labelledby="prof-h">
      <div className="card-h">
        <h3 id="prof-h">Profil</h3>
      </div>
      <form className="card-b au-form" onSubmit={onSubmit}>
        <Field
          id="full_name"
          label="Votre nom"
          defaultValue={fullName}
          icon={<IcoUser size={15} />}
          autoComplete="name"
          required
        />
        <Field
          id="email"
          label="Email de connexion"
          value={email}
          readOnly
          disabled
          hint="Pour changer d'email, écrivez-nous."
        />
        {error && <Alert>{error}</Alert>}
        {success && <Alert tone="ok">{success}</Alert>}
        <div>
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </section>
  );
}

function PasswordCard() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setOk(false);
    const formEl = e.currentTarget;
    const fd = new FormData(formEl);
    fd.set("stay", "1");
    startTransition(async () => {
      const res = await updatePassword(fd);
      if (res?.error) setError(res.error);
      else {
        setOk(true);
        setPassword("");
        formEl.reset();
      }
    });
  };

  return (
    <section className="card" aria-labelledby="pw-h">
      <div className="card-h">
        <h3 id="pw-h">Sécurité</h3>
      </div>
      <form className="card-b au-form" onSubmit={onSubmit}>
        <PasswordField
          label="Nouveau mot de passe"
          autoComplete="new-password"
          icon={<IcoLock size={15} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        >
          <StrengthBar password={password} />
        </PasswordField>
        {error && <Alert>{error}</Alert>}
        {ok && <Alert tone="ok">Mot de passe modifié.</Alert>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Enregistrement…" : "Changer le mot de passe"}
          </button>
          <button
            className="btn btn-ghost btn-danger"
            type="submit"
            formAction={signOut}
            formNoValidate
          >
            Se déconnecter
          </button>
        </div>
      </form>
    </section>
  );
}
