#!/usr/bin/env node
/**
 * Donne un nouveau mot de passe solide au compte admin, directement dans la base D1 de prod.
 * Le mot de passe est créé sur ta machine, seul son hachage part dans la base :
 * il n'est écrit nulle part ailleurs que dans ton terminal (et ton presse-papiers sur Mac).
 *
 * Usage (dans le dossier std35) :  npm run admin:mdp
 *                         ou :     node scripts/admin-mot-de-passe.mjs autre@email.com
 * Aucune dépendance à installer : seul `npx wrangler login` doit avoir été fait une fois.
 * Option --local : vise la base locale (.wrangler) au lieu de la prod.
 */
import { execFileSync } from "node:child_process";
import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

// Copie exacte du hachage de Better Auth (@better-auth/utils/password.node) : scrypt N=16384, r=16, p=1,
// clé de 64 octets, format « sel:clé » en hexadécimal. Sans dépendance pour marcher sans node_modules.
const scryptKey = (password, salt) =>
  new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 }, (err, key) =>
      err ? reject(err) : resolve(key)
    )
  );
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptKey(password, salt)).toString("hex")}`;
}
async function verifyPassword({ hash, password }) {
  const [salt, key] = hash.split(":");
  const actual = Buffer.from((await scryptKey(password, salt)).toString("hex"));
  return actual.length === key.length && timingSafeEqual(actual, Buffer.from(key));
}

const args = process.argv.slice(2);
const local = args.includes("--local");
const email = (args.find((a) => !a.startsWith("--")) ?? "ethan.cortes1107@gmail.com").trim().toLowerCase();

if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
  console.error(`Adresse invalide : ${email}`);
  process.exit(1);
}

// 28 caractères tirés au hasard (lettres, chiffres, quelques symboles) : environ 170 bits.
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_.!@#%+=";
const password = Array.from({ length: 28 }, () => alphabet[randomInt(alphabet.length)]).join("");

// Même hachage que Better Auth (scrypt) : vérifié avant d'écrire quoi que ce soit.
const hash = await hashPassword(password);
if (!(await verifyPassword({ hash, password }))) {
  console.error("Le hachage ne se vérifie pas : rien n'a été modifié.");
  process.exit(1);
}

const now = new Date().toISOString();
const accountId = randomBytes(16).toString("hex");
const userOf = `(SELECT id FROM user WHERE lower(email) = '${email}')`;

// L'adresse est marquée confirmée (sinon /admin refuse) ; le compte « mot de passe » est mis à jour,
// ou créé s'il n'existe pas encore (compte ouvert seulement avec Google).
const sql = [
  `UPDATE user SET emailVerified = 1, updatedAt = '${now}' WHERE lower(email) = '${email}';`,
  `UPDATE account SET password = '${hash}', updatedAt = '${now}' WHERE providerId = 'credential' AND userId = ${userOf};`,
  `INSERT INTO account (id, accountId, providerId, userId, password, createdAt, updatedAt)
     SELECT '${accountId}', id, 'credential', id, '${hash}', '${now}', '${now}' FROM user
     WHERE lower(email) = '${email}'
       AND NOT EXISTS (SELECT 1 FROM account WHERE providerId = 'credential' AND userId = user.id);`,
  `SELECT u.email, u.emailVerified, (a.password = '${hash}') AS mot_de_passe_pose
     FROM user u JOIN account a ON a.userId = u.id AND a.providerId = 'credential'
     WHERE lower(u.email) = '${email}';`,
].join("\n");

let output;
try {
  output = execFileSync(
    "npx",
    ["--yes", "wrangler", "d1", "execute", "std35-db", local ? "--local" : "--remote", "--json", "--command", sql],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }
  );
} catch {
  console.error("\nwrangler a échoué : rien n'a été modifié. Lance `npx wrangler login` puis réessaie.");
  process.exit(1);
}

const results = JSON.parse(output);
const check = results.at(-1)?.results?.[0];
if (!check || !check.mot_de_passe_pose) {
  console.error(`\nAucun compte trouvé pour ${email} : crée-le d'abord sur std35.com (inscription ou Google).`);
  process.exit(1);
}

let copied = false;
if (process.platform === "darwin") {
  try {
    execFileSync("pbcopy", { input: password });
    copied = true;
  } catch {}
}

console.log(`\nCompte admin prêt (${local ? "base locale" : "prod"}) : ${email}`);
console.log(`Mot de passe : ${password}`);
if (copied) console.log("(déjà copié dans le presse-papiers)");
console.log("\nRange-le dans ton gestionnaire de mots de passe, puis connecte-toi sur https://std35.com/admin/connexion");
