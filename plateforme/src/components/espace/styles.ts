/**
 * Styles de l'espace client (connexion, inscription, dashboard), repris du dashboard Revna.
 * Injectés via <style> dans le layout (espace) : une classe CSS classique dans globals.css serait
 * retirée par Tailwind 4 (voir README). Tokens --db-* + alias courts (--ink, --accent…).
 */
export const ESPACE_STYLES = `
html, body { background-color: #F9F9F9 !important; color-scheme: light; }

.espace {
  --db-bg:        #F9F9F9;
  --db-surface:   #FFFFFF;
  --db-soft:      #F2F7FF;
  --db-border:    #EFF0F6;
  --db-border-str:#E4E5E7;
  --db-ink:       #151E23;
  --db-ink-2:     #44444F;
  --db-ink-3:     #696974;
  --db-ink-4:     #848A95;
  --db-accent:    #1B59F8;
  --db-accent-2:  #1746C7;
  --db-accent-50: #F2F7FF;
  --db-accent-100:#E0EAFF;
  --db-coral:     #E5391A;
  --db-coral-50:  #FFECE6;
  --db-amber:     #D97F2B;
  --db-amber-50:  #FEF3E9;
  --db-green:     #12A26E;
  --db-green-50:  #E6FAF2;
  --db-shadow-sm: 0 5px 20px rgba(0,0,0,.04);
  --db-shadow-md: 0 10px 30px -8px rgba(27,89,248,.12), 0 4px 12px -4px rgba(0,0,0,.06);
  --db-shadow-lg: 0 20px 48px -16px rgba(27,89,248,.16), 0 6px 16px -6px rgba(0,0,0,.06);

  background: var(--db-bg);
  color: var(--db-ink);
  font-family: var(--font-inter, ui-sans-serif), system-ui, 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 14.5px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  min-height: 100svh;
}
.espace * { box-sizing: border-box; }
.espace a { color: inherit; text-decoration: none; }
.espace button, .espace input, .espace textarea, .espace select { font: inherit; color: inherit; }
.espace :focus-visible { outline: 2px solid var(--db-accent); outline-offset: 2px; }
@keyframes es-spin { to { transform: rotate(360deg); } }
.espace .spin { animation: es-spin .8s linear infinite; }
.espace .wordmark { font-weight: 800; letter-spacing: -0.06em; color: var(--db-ink); line-height: 1; }

/* ── Boutons ─────────────────────────────────────────────── */
.espace .btn {
  appearance: none; border: 1px solid var(--db-border-str); background: var(--db-surface); color: var(--db-ink);
  padding: 9px 16px; border-radius: 11px; font-size: 13.5px; font-weight: 500; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: all .18s;
  box-shadow: var(--db-shadow-sm); white-space: nowrap;
}
.espace .btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: var(--db-shadow-md); }
.espace .btn:disabled { opacity: .5; cursor: not-allowed; }
.espace .btn-primary { background: var(--db-ink); color: #fff; border-color: var(--db-ink); }
.espace .btn-primary:hover:not(:disabled) { background: #000; box-shadow: 0 8px 22px -10px rgba(0,0,0,.35); }
.espace .btn-accent { background: var(--db-accent); color: #fff; border-color: var(--db-accent); box-shadow: 0 4px 14px -2px rgba(27,89,248,.35); }
.espace .btn-accent:hover:not(:disabled) { background: var(--db-accent-2); }
.espace .btn-ghost { background: transparent; border-color: transparent; color: var(--db-ink-2); box-shadow: none; }
.espace .btn-ghost:hover:not(:disabled) { background: color-mix(in oklab, var(--db-ink) 4%, transparent); box-shadow: none; transform: none; }
.espace .btn-danger { color: var(--db-coral); }
.espace .btn-sm { padding: 6px 11px; border-radius: 9px; font-size: 12.5px; }
.espace .btn-block { width: 100%; height: 46px; font-size: 14.5px; font-weight: 600; border-radius: 10px; }

/* ── Champs ──────────────────────────────────────────────── */
.espace .fld { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.espace .fld > label, .espace .lbl { font-size: 13.5px; font-weight: 500; color: var(--db-ink-2); }
.espace .hint { font-size: 12.5px; color: var(--db-ink-3); line-height: 1.5; }
.espace .inp {
  display: flex; align-items: center; gap: 10px; border: 1px solid var(--db-border-str); border-radius: 10px;
  padding: 0 12px; min-height: 44px; background: var(--db-surface); transition: border-color .15s, box-shadow .15s;
}
.espace .inp:focus-within { border-color: var(--db-accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--db-accent) 15%, transparent); }
.espace .inp.err { border-color: var(--db-coral); }
.espace .inp svg { color: var(--db-ink-3); flex-shrink: 0; }
.espace .inp input, .espace .inp select {
  flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font-size: 14px; color: var(--db-ink); height: 42px;
}
.espace .inp input::placeholder, .espace textarea::placeholder { color: var(--db-ink-4); }
.espace .inp .eye { background: none; border: 0; cursor: pointer; color: var(--db-ink-3); padding: 2px; display: grid; }
.espace textarea.ta {
  width: 100%; border: 1px solid var(--db-border-str); border-radius: 10px; padding: 11px 12px; background: var(--db-surface);
  font-size: 14px; line-height: 1.55; resize: vertical; min-height: 96px; outline: 0; transition: border-color .15s, box-shadow .15s;
}
.espace textarea.ta:focus { border-color: var(--db-accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--db-accent) 15%, transparent); }
.espace .check { display: flex; align-items: flex-start; gap: 9px; font-size: 13px; color: var(--db-ink-3); line-height: 1.45; cursor: pointer; }
.espace .check input { width: 16px; height: 16px; margin: 1px 0 0; accent-color: var(--db-accent); flex-shrink: 0; }
.espace .check a { color: var(--db-accent); text-decoration: underline; }

.espace .alert {
  padding: 10px 14px; border-radius: 10px; font-size: 13.5px; line-height: 1.45; display: flex; gap: 8px; align-items: flex-start;
  background: var(--db-coral-50); border: 1px solid color-mix(in oklab, var(--db-coral) 30%, transparent); color: var(--db-coral);
}
.espace .alert.ok { background: var(--db-green-50); border-color: color-mix(in oklab, var(--db-green) 30%, transparent); color: var(--db-green); }
.espace .alert.info { background: var(--db-accent-50); border-color: var(--db-accent-100); color: var(--db-accent-2); }
.espace .alert svg { flex-shrink: 0; margin-top: 2px; }
.espace .alert a { font-weight: 600; text-decoration: underline; }

/* ── Pages d'authentification ────────────────────────────── */
.espace .au { min-height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px 16px; }
.espace .au-logo { margin-bottom: 28px; font-size: 30px; }
.espace .au-card {
  width: 100%; max-width: 420px; background: var(--db-surface); border: 1px solid var(--db-border); border-radius: 20px;
  box-shadow: 0 4px 24px rgba(11,11,10,.06), 0 1px 3px rgba(11,11,10,.04); padding: 32px 32px 28px;
}
.espace .au-card.wide { max-width: 560px; }
.espace .au-card h1 { margin: 0 0 6px; font-size: 22px; font-weight: 600; letter-spacing: -.02em; }
.espace .au-card .sub { margin: 0 0 24px; font-size: 14px; color: var(--db-ink-3); }
.espace .au-form { display: flex; flex-direction: column; gap: 16px; }
.espace .au-foot { text-align: center; font-size: 13.5px; color: var(--db-ink-3); margin: 22px 0 0; }
.espace .au-foot a, .espace .lnk { color: var(--db-accent); font-weight: 500; }
.espace .au-legal { margin-top: 22px; font-size: 12px; color: var(--db-ink-4); text-align: center; line-height: 1.5; max-width: 420px; }
.espace .au-legal a { text-decoration: underline; color: var(--db-ink-3); }
.espace .au-ico { width: 52px; height: 52px; margin: 0 auto 18px; border-radius: 50%; background: var(--db-accent-50); color: var(--db-accent); display: grid; place-items: center; }
.espace .strength { display: flex; gap: 4px; margin-top: 2px; }
.espace .strength div { flex: 1; height: 3px; border-radius: 99px; background: var(--db-border-str); transition: background .2s; }
.espace .otp { display: flex; gap: 8px; justify-content: center; }
.espace .otp input {
  width: 48px; height: 56px; text-align: center; font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums;
  border: 1.5px solid var(--db-border-str); border-radius: 12px; outline: 0; background: var(--db-surface); caret-color: transparent;
  transition: border-color .12s, box-shadow .12s;
}
.espace .otp input:focus { border-color: var(--db-accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--db-accent) 15%, transparent); }
.espace .otp.err input { border-color: var(--db-coral); }
.espace .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 520px) {
  .espace .au-card { padding: 26px 20px 22px; }
  .espace .grid2 { grid-template-columns: 1fr; }
  .espace .otp input { width: 42px; height: 50px; }
}

/* ── Dashboard (shell Revna) ─────────────────────────────── */
.espace .db { padding: 24px; }
.espace .app { display: flex; height: calc(100svh - 48px); background: var(--db-surface); border: 1px solid var(--db-border); border-radius: 16px; overflow: hidden; box-shadow: var(--db-shadow-sm); position: relative; }
.espace .side {
  padding: 18px 14px 18px 18px; display: flex; flex-direction: column; gap: 10px; width: 264px; height: 100%; flex-shrink: 0;
  background: color-mix(in oklab, var(--db-bg) 60%, var(--db-surface)); border-right: 1px solid var(--db-border);
  overflow-y: auto; scrollbar-width: none; z-index: 40;
}
.espace .side::-webkit-scrollbar { display: none; }
.espace .main { flex: 1; height: 100%; overflow-y: auto; padding: 0 28px 40px; display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.espace .brand { display: flex; align-items: center; gap: 10px; padding: 6px 10px; font-size: 24px; }
.espace .brand small { font-size: 10.5px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--db-ink-4); margin-top: 6px; }
.espace .ws {
  margin: 8px 4px 4px; padding: 12px; border-radius: 14px; background: var(--db-surface); border: 1px solid var(--db-border);
  display: flex; align-items: center; gap: 11px; box-shadow: var(--db-shadow-sm);
}
.espace .avi {
  width: 36px; height: 36px; border-radius: 11px; flex-shrink: 0; background: linear-gradient(140deg, #4C86FF, #005BFF);
  display: grid; place-items: center; color: #fff; font-weight: 600; font-size: 13px; box-shadow: inset 0 1px 0 rgba(255,255,255,.3);
}
.espace .ws-name { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.espace .ws-meta { font-size: 11.5px; color: var(--db-ink-3); display: flex; align-items: center; gap: 6px; }
.espace .ws-meta .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--db-ink-4); }
.espace .nav { display: flex; flex-direction: column; gap: 2px; padding: 8px 0; }
.espace .nav-item {
  display: flex; align-items: center; gap: 11px; padding: 9px 12px; border-radius: 11px; color: var(--db-ink-2);
  font-weight: 500; font-size: 14px; background: transparent; border: 0; width: 100%; text-align: left; cursor: pointer; transition: all .15s;
}
.espace .nav-item:hover { background: color-mix(in oklab, var(--db-ink) 4%, transparent); color: var(--db-ink); }
.espace .nav-item.active { background: var(--db-accent-50); color: var(--db-accent-2); font-weight: 600; }
.espace .nav-item svg { width: 17px; height: 17px; color: var(--db-ink-3); flex-shrink: 0; }
.espace .nav-item.active svg { color: var(--db-accent); }
.espace .nav-item .pip { margin-left: auto; width: 7px; height: 7px; border-radius: 50%; background: var(--db-coral); box-shadow: 0 0 0 3px var(--db-coral-50); }
.espace .navh { font-size: 10.5px; font-weight: 600; color: var(--db-ink-4); letter-spacing: .12em; text-transform: uppercase; padding: 16px 12px 6px; }
.espace .side-help { margin-top: auto; padding: 14px; border-radius: 14px; background: var(--db-surface); border: 1px solid var(--db-border); font-size: 12.5px; color: var(--db-ink-3); line-height: 1.5; }
.espace .side-help b { color: var(--db-ink); display: block; font-size: 13px; margin-bottom: 4px; }

.espace .topbar {
  position: sticky; top: 0; z-index: 30; display: flex; align-items: center; gap: 12px; padding: 16px 28px; margin: 0 -28px;
  background: color-mix(in oklab, var(--db-surface) 85%, transparent); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--db-border); transform: translateZ(0);
}
.espace .crumb { display: flex; align-items: center; gap: 8px; color: var(--db-ink-3); font-size: 13px; }
.espace .crumb b { color: var(--db-ink); font-weight: 600; }
.espace .tools { margin-left: auto; display: flex; align-items: center; gap: 10px; position: relative; }
.espace .iconbtn {
  width: 42px; height: 42px; border-radius: 13px; border: 1px solid var(--db-border); background: var(--db-surface);
  display: grid; place-items: center; color: var(--db-ink); cursor: pointer; box-shadow: var(--db-shadow-sm);
}
.espace .menu-toggle { display: none; }
.espace .overlay { display: none; }
.espace .acct {
  position: absolute; top: calc(100% + 10px); right: 0; width: 290px; background: var(--db-surface); border: 1px solid var(--db-border-str);
  border-radius: 16px; box-shadow: var(--db-shadow-lg); padding: 10px; z-index: 100;
}
.espace .acct-head { display: flex; align-items: center; gap: 10px; padding: 6px 6px 12px; min-width: 0; }
.espace .acct-name { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.espace .acct-mail { font-size: 11.5px; color: var(--db-ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.espace .acct-item {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 6px; border-radius: 10px; background: transparent; border: 0;
  border-top: 1px solid var(--db-border); cursor: pointer; text-align: left; font-size: 13px; font-weight: 500;
}
.espace .acct-item.danger { color: var(--db-coral); font-weight: 600; }

.espace .hello { padding-top: 6px; }
.espace .hello h1 { margin: 0; font-size: 30px; font-weight: 500; letter-spacing: -.03em; line-height: 1.15; }
.espace .hello p { margin: 6px 0 0; color: var(--db-ink-3); font-size: 14px; }
.espace .card { background: var(--db-surface); border: 1px solid var(--db-border); border-radius: 20px; box-shadow: var(--db-shadow-sm); }
.espace .card-h { padding: 20px 22px 4px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.espace .card-h h2, .espace .card-h h3 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -.01em; }
.espace .card-h .sub { color: var(--db-ink-3); font-size: 12.5px; width: 100%; margin-top: -6px; }
.espace .card-h .right { margin-left: auto; }
.espace .card-b { padding: 16px 22px 22px; }
.espace .grid-main { display: grid; grid-template-columns: 1.6fr 1fr; gap: 18px; align-items: start; }
.espace .stack { display: flex; flex-direction: column; gap: 18px; }

.espace .pill {
  display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px;
  background: color-mix(in oklab, var(--db-ink) 5%, transparent); color: var(--db-ink-2); white-space: nowrap;
}
.espace .pill .d { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.espace .pill.blue { background: var(--db-accent-50); color: var(--db-accent-2); }
.espace .pill.green { background: var(--db-green-50); color: var(--db-green); }
.espace .pill.amber { background: var(--db-amber-50); color: var(--db-amber); }
.espace .pill.red { background: var(--db-coral-50); color: var(--db-coral); }

/* Frise du parcours */
.espace .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 6px 0 20px; }
.espace .step { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.espace .step .bar { height: 6px; border-radius: 99px; background: color-mix(in oklab, var(--db-ink) 6%, transparent); overflow: hidden; }
.espace .step .bar > div { height: 100%; width: 0; background: var(--db-accent); border-radius: 99px; transition: width .6s cubic-bezier(.4,0,.2,1); }
.espace .step.done .bar > div { width: 100%; background: var(--db-green); }
.espace .step.current .bar > div { width: 50%; }
.espace .step .t { font-size: 12.5px; font-weight: 600; color: var(--db-ink-4); }
.espace .step.done .t, .espace .step.current .t { color: var(--db-ink); }
.espace .next {
  border-radius: 16px; padding: 18px 20px; background: color-mix(in oklab, var(--db-accent) 5%, var(--db-surface));
  border: 1px solid var(--db-accent-100); display: flex; flex-direction: column; gap: 12px;
}
.espace .next h3 { margin: 0; font-size: 17px; font-weight: 600; letter-spacing: -.01em; }
.espace .next p { margin: 0; color: var(--db-ink-2); font-size: 14px; }
.espace .next .row { display: flex; gap: 10px; flex-wrap: wrap; }
.espace .note { padding: 12px 14px; border-radius: 12px; background: var(--db-amber-50); color: var(--db-ink-2); font-size: 13.5px; border: 1px solid color-mix(in oklab, var(--db-amber) 25%, transparent); }
.espace .note b { color: var(--db-amber); }

.espace .offer-price { font-size: 34px; font-weight: 600; letter-spacing: -.03em; line-height: 1; }
.espace .offer-price small { font-size: 14px; font-weight: 500; color: var(--db-ink-3); letter-spacing: 0; }
.espace .incl { list-style: none; padding: 0; margin: 14px 0 0; display: flex; flex-direction: column; gap: 8px; font-size: 13.5px; color: var(--db-ink-2); }
.espace .incl li { display: flex; gap: 8px; align-items: flex-start; }
.espace .incl svg { color: var(--db-green); flex-shrink: 0; margin-top: 3px; }
.espace .kv { display: grid; grid-template-columns: auto 1fr; gap: 10px 18px; font-size: 13.5px; }
.espace .kv dt { color: var(--db-ink-3); }
.espace .kv dd { margin: 0; font-weight: 500; text-align: right; overflow: hidden; text-overflow: ellipsis; }

/* Formulaire de contenu */
.espace .section-t { margin: 0 0 4px; font-size: 15px; font-weight: 600; }
.espace .form-sec { display: flex; flex-direction: column; gap: 14px; padding: 20px 22px; border-top: 1px solid var(--db-border); }
.espace .form-sec:first-child { border-top: 0; }
.espace .hours { display: grid; grid-template-columns: 96px 1fr; gap: 8px 12px; align-items: center; }
.espace .hours .day { font-size: 13.5px; font-weight: 500; color: var(--db-ink-2); text-transform: capitalize; }
.espace .styles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.espace .style-opt {
  border: 1.5px solid var(--db-border-str); border-radius: 14px; padding: 12px; cursor: pointer; text-align: left; background: var(--db-surface);
  display: flex; flex-direction: column; gap: 8px; transition: all .15s;
}
.espace .style-opt:hover { border-color: var(--db-ink-4); }
.espace .style-opt.on { border-color: var(--db-accent); box-shadow: 0 0 0 3px var(--db-accent-50); }
.espace .style-opt .sw { height: 46px; border-radius: 9px; }
.espace .style-opt b { font-size: 13.5px; }
.espace .style-opt span { font-size: 12px; color: var(--db-ink-3); line-height: 1.4; }
.espace .files { display: flex; flex-wrap: wrap; gap: 10px; }
.espace .file {
  position: relative; width: 96px; height: 96px; border-radius: 12px; overflow: hidden; border: 1px solid var(--db-border-str);
  background: var(--db-bg); display: grid; place-items: center; font-size: 11px; color: var(--db-ink-3); text-align: center; padding: 6px;
}
.espace .file img { width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; }
.espace .file .x {
  position: absolute; top: 5px; right: 5px; width: 24px; height: 24px; border-radius: 8px; border: 0; cursor: pointer;
  background: rgba(0,0,0,.6); color: #fff; display: grid; place-items: center; z-index: 1;
}
.espace .drop {
  width: 96px; height: 96px; border-radius: 12px; border: 1.5px dashed var(--db-border-str); background: var(--db-bg);
  display: grid; place-items: center; cursor: pointer; color: var(--db-ink-3); font-size: 12px; text-align: center; padding: 8px; transition: all .15s;
}
.espace .drop:hover { border-color: var(--db-accent); color: var(--db-accent); }
.espace .sticky-save {
  position: sticky; bottom: 0; display: flex; gap: 10px; align-items: center; justify-content: flex-end; flex-wrap: wrap;
  padding: 14px 22px; border-top: 1px solid var(--db-border); background: color-mix(in oklab, var(--db-surface) 92%, transparent);
  backdrop-filter: blur(10px); border-radius: 0 0 20px 20px;
}
.espace .sticky-save .msg { margin-right: auto; font-size: 13px; color: var(--db-ink-3); }

/* Demandes */
.espace .req { display: flex; flex-direction: column; gap: 10px; }
.espace .req-item { padding: 14px 16px; border-radius: 14px; background: var(--db-bg); border: 1px solid var(--db-border); display: flex; flex-direction: column; gap: 6px; }
.espace .req-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--db-ink-3); }
.espace .req-head b { color: var(--db-ink); font-size: 13.5px; }
.espace .req-head .pill { margin-left: auto; }
.espace .req-msg { font-size: 14px; color: var(--db-ink-2); white-space: pre-wrap; }
.espace .empty { padding: 28px 16px; text-align: center; color: var(--db-ink-3); font-size: 13.5px; }
.espace .quota { font-size: 12.5px; color: var(--db-ink-3); }
.espace .quota b { color: var(--db-ink); }

@media (max-width: 1100px) {
  .espace .grid-main { grid-template-columns: 1fr; }
  .espace .styles { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 768px) {
  .espace .db { padding: 0; }
  .espace .app { display: block; height: auto; min-height: 100svh; overflow: visible; border: 0; border-radius: 0; }
  .espace .main { height: auto; overflow: visible; padding: 0 16px 32px; }
  .espace .topbar { margin: 0 -16px; padding: 12px 16px; position: sticky; }
  .espace .side {
    position: fixed; top: 0; left: 0; bottom: 0; z-index: 1000; transform: translateX(-100%);
    transition: transform .28s cubic-bezier(.4,0,.2,1); background: var(--db-bg); box-shadow: 0 0 30px rgba(0,0,0,.18);
  }
  .espace .side.open { transform: translateX(0); }
  .espace .overlay.open { display: block; position: fixed; inset: 0; z-index: 999; background: rgba(0,0,0,.45); backdrop-filter: blur(4px); }
  .espace .menu-toggle { display: grid; }
  .espace .hello h1 { font-size: 24px; }
  .espace .steps { grid-template-columns: repeat(2, 1fr); }
  .espace .hours { grid-template-columns: 1fr; gap: 4px; }
  .espace .hours .day { margin-top: 6px; }
  .espace .card-h, .espace .card-b, .espace .form-sec, .espace .sticky-save { padding-left: 16px; padding-right: 16px; }
}
`;
