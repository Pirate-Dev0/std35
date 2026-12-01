"use client";

import { Alert } from "@/components/espace/auth-ui";
import { IcoCheck, IcoExternal, IcoSpinner } from "@/components/espace/icons";
import { createClient } from "@/lib/supabase/client";
import { STATUS_LABEL, frDate, type SiteStatus } from "@/lib/espace";
import type { DashboardProps, RouteKey } from "./dashboard";
import { RequestForm } from "./requests-panel";
import { dbError, useMutation } from "./use-mutation";

const STEPS = ["Contenu envoyé", "Création du site", "Validation", "En ligne"];
const ORDER: SiteStatus[] = [
  "attente_contenu",
  "en_creation",
  "apercu",
  "valide",
  "en_ligne",
];

/** Étape courante de la frise (0 à 3), et nombre d'étapes terminées. */
function progress(status: SiteStatus, submitted: boolean) {
  if (status === "suspendu") return { current: -1, done: 4 };
  const i = ORDER.indexOf(status);
  if (i <= 0) return { current: submitted ? 1 : 0, done: submitted ? 1 : 0 };
  if (status === "en_ligne") return { current: -1, done: 4 };
  return { current: i, done: i };
}

export function Overview({
  business,
  site,
  requests,
  firstName,
  welcome,
  go,
}: DashboardProps & { firstName: string; go: (r: RouteKey) => void }) {
  const { run, pending, error } = useMutation();
  const greet = (() => {
    const h = Number(
      new Date().toLocaleString("fr-FR", {
        hour: "numeric",
        hour12: false,
        timeZone: "Europe/Paris",
      }),
    );
    return h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
  })();

  const { current, done } = progress(
    site.status,
    Boolean(site.content_submitted_at),
  );
  const status = STATUS_LABEL[site.status];
  const retouchesLeft = Math.max(
    0,
    2 - requests.filter((r) => r.kind === "retouche").length,
  );

  const validate = () =>
    run(async () => {
      const { error } = await createClient().rpc("validate_site");
      return dbError(error);
    });

  return (
    <>
      <div className="hello">
        <h1>
          {greet} {firstName} ✦
        </h1>
        <p>Suivez ici la création du site de {business.name}.</p>
      </div>

      {welcome && (
        <Alert tone="ok">
          Votre espace est prêt. Prochaine étape : envoyez-nous votre contenu
          (photos, menu, horaires), et on s&apos;occupe du reste.
        </Alert>
      )}

      <div className="grid-main">
        <section className="card" aria-labelledby="site-h">
          <div className="card-h">
            <h2 id="site-h">Votre site</h2>
            <span className={`pill ${status.tone} right`}>
              <span className="d" />
              {status.label}
            </span>
          </div>
          <div className="card-b">
            <ol
              className="steps"
              style={{ listStyle: "none", padding: 0 }}
              aria-label="Avancement"
            >
              {STEPS.map((label, i) => (
                <li
                  key={label}
                  className={`step${i < done ? " done" : i === current ? " current" : ""}`}
                >
                  <div className="bar">
                    <div />
                  </div>
                  <span className="t">
                    {i + 1}. {label}
                  </span>
                </li>
              ))}
            </ol>

            {site.admin_note && (
              <div className="note" style={{ marginBottom: 16 }}>
                <b>Message de l&apos;équipe :</b> {site.admin_note}
              </div>
            )}

            <div className="next">
              {site.status === "attente_contenu" && (
                <>
                  <h3>Envoyez-nous votre contenu</h3>
                  <p>
                    Logo, photos, menu ou services, horaires et liens : tout se
                    remplit en une fois. Le compte à rebours des 7 jours démarre
                    à la réception.
                  </p>
                  <div className="row">
                    <button
                      className="btn btn-accent"
                      onClick={() => go("contenu")}
                    >
                      Remplir mon contenu
                    </button>
                  </div>
                </>
              )}

              {site.status === "en_creation" && (
                <>
                  <h3>On crée votre site</h3>
                  <p>
                    {site.content_submitted_at
                      ? `Contenu reçu le ${frDate(site.content_submitted_at)}. `
                      : ""}
                    Vous recevrez un lien d&apos;aperçu par email dès qu&apos;il
                    est prêt (7 jours maximum).
                  </p>
                  <div className="row">
                    <button className="btn" onClick={() => go("contenu")}>
                      Compléter mon contenu
                    </button>
                  </div>
                </>
              )}

              {site.status === "apercu" && (
                <>
                  <h3>Votre aperçu est prêt</h3>
                  <p>
                    Regardez-le sur votre téléphone et votre ordinateur. Tout
                    vous plaît ? Validez-le, et on le met en ligne.
                  </p>
                  {error && <Alert>{error}</Alert>}
                  <div className="row">
                    {site.preview_url && (
                      <a
                        className="btn"
                        href={site.preview_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Voir l&apos;aperçu <IcoExternal size={14} />
                      </a>
                    )}
                    <button
                      className="btn btn-accent"
                      onClick={validate}
                      disabled={pending}
                    >
                      {pending ? (
                        <IcoSpinner size={15} />
                      ) : (
                        <IcoCheck size={15} />
                      )}{" "}
                      Valider mon site
                    </button>
                  </div>
                  {retouchesLeft > 0 ? (
                    <RequestForm
                      kind="retouche"
                      businessId={business.id}
                      quotaText={`${retouchesLeft} série${retouchesLeft > 1 ? "s" : ""} de retouches restante${retouchesLeft > 1 ? "s" : ""}`}
                      compact
                    />
                  ) : (
                    <p className="quota">
                      Les 2 séries de retouches comprises ont été utilisées.
                    </p>
                  )}
                </>
              )}

              {site.status === "valide" && (
                <>
                  <h3>Merci, c&apos;est validé !</h3>
                  <p>
                    On s&apos;occupe du nom de domaine et de la mise en ligne
                    {site.domain ? ` sur ${site.domain}` : ""}. Vous recevrez le
                    lien final par email.
                  </p>
                </>
              )}

              {site.status === "en_ligne" && (
                <>
                  <h3>Votre site est en ligne 🎉</h3>
                  <p>
                    {site.launched_at
                      ? `Depuis le ${frDate(site.launched_at)}. `
                      : ""}
                    Un changement de menu, d&apos;horaires ou de photos ? Une
                    modification par mois est comprise.
                  </p>
                  <div className="row">
                    {site.live_url && (
                      <a
                        className="btn btn-accent"
                        href={site.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Voir mon site <IcoExternal size={14} />
                      </a>
                    )}
                    <button className="btn" onClick={() => go("modifications")}>
                      Demander une modification
                    </button>
                  </div>
                </>
              )}

              {site.status === "suspendu" && (
                <>
                  <h3>Votre site est suspendu</h3>
                  <p>
                    Il est hors ligne pour le moment, souvent à cause d&apos;un
                    paiement non abouti. Contactez-nous pour le réactiver.
                  </p>
                  <div className="row">
                    <button className="btn" onClick={() => go("abonnement")}>
                      Voir mon abonnement
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <aside className="stack">
          <section className="card" aria-labelledby="offer-h">
            <div className="card-h">
              <h3 id="offer-h">Votre offre</h3>
              {site.founder && (
                <span className="pill blue right">Client fondateur</span>
              )}
            </div>
            <div className="card-b">
              <div className="offer-price">
                35 € <small>HT / mois</small>
              </div>
              <ul className="incl">
                {[
                  "Création du site offerte",
                  "Hébergement, nom de domaine et HTTPS",
                  "Adapté au mobile, visible sur Google",
                  "1 modification par mois",
                ].map((t) => (
                  <li key={t}>
                    <IcoCheck size={14} /> {t}
                  </li>
                ))}
              </ul>
              {site.founder && (
                <p className="hint" style={{ marginTop: 14 }}>
                  Prix bloqué à vie, rien à payer avant la mise en ligne.
                </p>
              )}
            </div>
          </section>

          {(site.preview_url || site.live_url || site.domain) && (
            <section className="card" aria-labelledby="links-h">
              <div className="card-h">
                <h3 id="links-h">Liens</h3>
              </div>
              <div className="card-b">
                <dl className="kv">
                  {site.live_url && (
                    <>
                      <dt>Site</dt>
                      <dd>
                        <a
                          className="lnk"
                          href={site.live_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {site.domain || "Ouvrir"}
                        </a>
                      </dd>
                    </>
                  )}
                  {site.preview_url && site.status !== "en_ligne" && (
                    <>
                      <dt>Aperçu</dt>
                      <dd>
                        <a
                          className="lnk"
                          href={site.preview_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Ouvrir
                        </a>
                      </dd>
                    </>
                  )}
                  {site.domain && !site.live_url && (
                    <>
                      <dt>Domaine</dt>
                      <dd>{site.domain}</dd>
                    </>
                  )}
                </dl>
              </div>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
