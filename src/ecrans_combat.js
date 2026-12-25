/* Aguerri — visionneuse de combat (AG.combatUI.jouer) et écran des compétences. Se charge après ecrans_base.js.
 * Classes CSS : .cb- (combat) et .cp- (compétences). */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles;

  // ---------- CSS
  var CSS = [
    /* --- combat --- */
    '.cb{flex:1 0 auto;display:flex;flex-direction:column;min-width:0}',
    '.cb-haut{display:flex;align-items:center;gap:8px;padding:14px 16px 0;flex-shrink:0}',
    '.cb-haut h1{flex:1 1 auto;min-width:0;font-size:26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cb-haut button{min-width:48px;height:44px;padding:0 14px;font-size:16px;display:flex;align-items:center;justify-content:center;gap:6px;flex-shrink:0}',
    '.cb-haut button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);color:#3A2108;text-shadow:0 1px 0 rgba(255,246,208,.75);border-color:#5A3606}',
    '.cb-bandeaux{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;flex-shrink:0}',
    '.cb-ban{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px}',
    '.cb-ban.b{flex-direction:row-reverse;text-align:right}',
    '.cb-ban .tete{width:44px;height:44px;border-width:2px;border-color:var(--or2)}',
    '.cb-ban.b .tete{border-color:#F08A4B}',
    '.cb-port{position:relative;flex-shrink:0;display:block;width:44px;height:44px}',
    '.cb-port::after{content:"";position:absolute;inset:-2px;border-radius:50%;box-shadow:0 0 0 3px rgba(255,70,50,.95),0 0 14px 4px rgba(255,50,30,.85);opacity:0;pointer-events:none}',
    '.cb-port.crit::after{animation:cb-pouls .7s ease-in-out infinite alternate}',
    '@keyframes cb-pouls{from{opacity:.1}to{opacity:1}}',
    '.cb-txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px}',
    '.cb-nom{font-size:14px;font-weight:800;line-height:1.1;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;hyphens:auto}',
    '.cb-pv{position:relative;will-change:transform}',
    '.cb-pv .jauge{height:18px;position:relative}',
    '.cb-ban.b .jauge{display:flex;justify-content:flex-end}',
    '.cb-pv .jauge>i{position:relative;z-index:1;transition:width .3s linear}',
    '.cb-trace{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:7px;background:linear-gradient(180deg,#FFFFFF,#FFE6BC);opacity:.9;transform-origin:left center}',
    '.cb-ban.b .cb-trace{transform-origin:right center}',
    '.cb-pv span{position:absolute;left:0;right:0;top:0;height:18px;line-height:18px;text-align:center;font-size:12.5px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap;overflow:hidden;z-index:2}',
    '.cb-mana{display:flex;align-items:center;gap:5px}',
    '.cb-ml{flex-shrink:0;font-size:12.5px;line-height:1;font-weight:800;color:#9CC3FF;white-space:nowrap;text-shadow:0 1px 1px #000}',
    '.cb-mana .jauge{height:6px;border-radius:3px;flex:1 1 auto}',
    '.cb-mana .jauge>i{border-radius:3px;transition:width .3s linear}',
    '.cb-etats{display:flex;flex-wrap:wrap;gap:3px;min-height:18px;overflow:hidden;max-height:18px}',
    '.cb-ban.b .cb-etats{justify-content:flex-end}',
    '.cb-etat{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:5px;font-size:12.5px;font-weight:800;color:#1b1209;border:1px solid rgba(0,0,0,.55);white-space:nowrap}',
    '.cb-bou{color:#9CC3FF;font-weight:800}',
    '.cb-corps{position:relative;flex:1 1 auto;display:flex;flex-direction:column;min-height:0}',
    '.cb-scene{position:relative;flex:1 1 auto;min-height:200px;overflow:hidden;background-color:#0d0a10;border-top:2px solid var(--or2);border-bottom:2px solid var(--or2);box-shadow:0 0 22px rgba(0,0,0,.8);transition:filter 1s}',
    '.cb-scene.def{filter:grayscale(.85) brightness(.55)}',
    '.cb-scene::after{content:"";position:absolute;left:0;right:0;bottom:0;height:22%;background:linear-gradient(0deg,rgba(23,18,28,.75),rgba(23,18,28,0));pointer-events:none}',
    '.cb-monde{position:absolute;left:0;top:0;width:100%;height:100%;will-change:transform}',
    '.cb-fond{position:absolute;left:-14px;top:-14px;right:-14px;bottom:-14px;background-size:cover;background-position:center 45%}',
    '.cb-cv{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
    '.cb-cv.b{z-index:1}.cb-cv.f{z-index:3}',
    '.cb-chrono{position:absolute;left:50%;top:-2px;transform:translateX(-50%);min-width:84px;text-align:center;font-size:30px;line-height:38px;background:var(--nuit);border:2px solid var(--or2);border-top:none;border-radius:0 0 14px 14px;box-shadow:0 4px 10px rgba(0,0,0,.6);z-index:4}',
    '.cb-pers{position:absolute;bottom:3%;height:82%;transform:translateX(-50%);z-index:2}',
    '.cb-pers.a{left:27%}.cb-pers.b{left:73%}',
    '.cb-mv{position:relative;height:100%;display:flex;align-items:flex-end;justify-content:center;transform-origin:50% 100%;will-change:transform}',
    '.cb-mv.ko{filter:grayscale(1) brightness(.62);opacity:.85;transition:filter .9s,opacity .9s}',
    '.cb-sp{position:relative;display:block;height:100%}',
    '.cb-sp img{display:block;height:100%;width:auto;max-width:none}',
    '.cb-pers.b .cb-sp img{transform:scaleX(-1)}',
    '.cb-sp img.cb-sil{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;pointer-events:none}',
    '.cb-sil.w{filter:url(#cbf-w)}',
    '.cb-sp img.cb-sil.t{transition:opacity .25s}',
    '.cb-gh{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;opacity:0;pointer-events:none;transform:translateX(-50%);filter:url(#cbf-gh)}',
    '.cb-pers.b .cb-gh{transform:translateX(-50%) scaleX(-1)}',
    '.cb-ombre{position:absolute;left:4%;right:4%;bottom:-2.5%;height:8%;border-radius:50%;background:rgba(0,0,0,.55);filter:blur(4px)}',
    '.cb-vols{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:5}',
    '.cb-vol{position:absolute;white-space:nowrap;font-family:var(--f-titre);font-weight:800;font-size:28px;color:#FFF3D0;text-shadow:0 3px 0 #5E130C,0 0 14px rgba(255,90,40,.9),0 0 3px #5E130C;transform:translateX(-50%) rotate(-5deg);animation:cb-vole 1.1s ease-out forwards}',
    '.cb-vol.comp{font-size:36px}',
    '.cb-vol.crit{font-size:50px;color:#FFE08A;text-shadow:0 3px 0 #7A2A06,0 0 18px rgba(255,150,40,1),0 0 3px #5E130C;animation-name:cb-bond}',
    '.cb-vol.soin{color:#C8FFD8;text-shadow:0 3px 0 #0E4A26,0 0 14px rgba(80,230,140,.95),0 0 3px #0E4A26}',
    '.cb-vol.esq{font-size:24px;color:#F6E8C8;text-shadow:0 2px 0 #17121C,0 0 10px rgba(255,255,255,.5);font-style:italic}',
    '.cb-vol.bou{font-size:24px;color:#D8EAFF;text-shadow:0 2px 0 #14306e,0 0 12px rgba(120,180,255,.9)}',
    '.cb-vol.vide{font-size:26px;color:#F6E8C8;text-shadow:0 2px 0 #17121C,0 0 10px rgba(255,255,255,.45);font-style:italic;text-decoration:underline dashed}',
    '.cb-vol.combo{font-size:34px;color:#fff;transform:translateX(-50%) rotate(-3deg);animation-name:cb-bond}',
    '@keyframes cb-vole{0%{opacity:0;margin-top:6px;scale:.6}12%{opacity:1;scale:1.12}25%{scale:1}75%{opacity:1}100%{opacity:0;margin-top:-52px}}',
    '@keyframes cb-bond{0%{opacity:0;margin-top:10px;scale:.3}14%{opacity:1;scale:1.55}26%{scale:.9}38%{scale:1.14}50%{scale:1}78%{opacity:1}100%{opacity:0;margin-top:-62px}}',
    '@keyframes cb-vole-rm{0%{opacity:0}15%{opacity:1}75%{opacity:1}100%{opacity:0}}',
    '.cb-ban-c{position:absolute;top:44px;left:50%;z-index:6;display:flex;align-items:center;gap:6px;padding:4px 12px 4px 8px;border-radius:8px;background:linear-gradient(180deg,rgba(64,40,22,.95),rgba(30,18,12,.95));border:2px solid var(--or2);color:var(--or);font-weight:800;font-size:14px;line-height:20px;white-space:nowrap;max-width:49%;box-sizing:border-box;box-shadow:0 3px 8px rgba(0,0,0,.6);opacity:0;pointer-events:none;will-change:transform,opacity}',
    '.cb-dit{position:absolute;z-index:5;right:10px;bottom:16px;max-width:min(72%,270px);padding:9px 12px;border-radius:9px;background:linear-gradient(180deg,#F3E2B8,#DDBF85);border:2px solid #5A3606;color:#3A2108;font-size:14.5px;font-style:italic;font-weight:600;line-height:1.3;box-shadow:0 5px 12px rgba(0,0,0,.55);pointer-events:none;animation:cb-dit 4.2s linear both}',
    '.cb-dit::after{content:"";position:absolute;right:62px;top:-9px;width:14px;height:14px;background:#F3E2B8;border:solid #5A3606;border-width:2px 0 0 2px;transform:rotate(45deg)}',
    '@keyframes cb-dit{0%{opacity:0;transform:translateY(6px)}7%{opacity:1;transform:none}88%{opacity:1}100%{opacity:0}}',
    '.cb-ban-c span{min-width:0;overflow:hidden;text-overflow:ellipsis}',
    '.cb-ban-c.b{border-color:#F08A4B;color:#FFD9B8}',
    '.cb-titre-c{position:absolute;left:50%;top:40%;z-index:7;font-size:58px;white-space:nowrap;pointer-events:none;opacity:0;will-change:transform,opacity;text-shadow:0 4px 0 var(--or4),0 0 30px rgba(255,150,40,.9),0 0 4px #000}',
    '.cb-flash{position:absolute;left:0;top:0;width:100%;height:100%;z-index:6;background:radial-gradient(circle at 50% 50%,rgba(255,250,230,.95),rgba(255,230,170,.55) 60%,rgba(255,200,120,.3));opacity:0;pointer-events:none;mix-blend-mode:screen}',
    '.cb-pluie{position:absolute;left:0;top:0;width:100%;height:100%;z-index:11;pointer-events:none}',
    '@media (prefers-reduced-motion:reduce){.cb-vol,.cb-vol.crit,.cb-vol.comp,.cb-vol.combo{animation-name:cb-vole-rm!important}.cb-port.crit::after{animation:none;opacity:.9}.cb-pv .jauge>i,.cb-mana .jauge>i{transition:none}.cb-scene{transition:none}}',
    '.cb-comps{display:grid;gap:6px;padding:12px 16px 0;flex-shrink:0}',
    '.cb-comp{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;min-height:76px;padding:5px 1px 4px;min-width:0;color:#D9C59A}',
    '.cb-comp small{max-width:100%;font-size:12.5px;line-height:1.1;font-weight:700;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow-wrap:anywhere;hyphens:auto}',
    '.cb-comp b{font-size:14px;font-weight:500}',
    '.cb-comp.lance{border-color:var(--or);box-shadow:0 0 0 1px var(--or),0 0 16px rgba(255,190,70,.75),inset 0 0 16px rgba(0,0,0,.55);color:var(--or)}',
    '.cb-comp.lance b{font-weight:800}',
    '.cb-comp.pret b{color:var(--ivoire);font-weight:800}',
    '.cb-frise{margin:12px 16px 0;padding:6px 10px 5px;flex-shrink:0}',
    '.cb-frise-t{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:var(--encre2);line-height:1.2;padding-bottom:3px}',
    '.cb-frise-t i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}',
    '.cb-piste{position:relative;height:36px;margin:0 5px}',
    '.cb-piste::before{content:"";position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:#8A6A3C}',
    '.cb-mq{position:absolute;width:4px;margin-left:-2px;border-radius:2px}',
    '.cb-mq.a{top:2px;height:15px;background:#B5301F}',
    '.cb-mq.b{bottom:2px;height:15px;background:#1F3F8F}',
    '.cb-curseur{position:absolute;top:0;bottom:0;left:0;width:2px;margin-left:-1px;background:var(--encre)}',
    '.cb-curseur::before{content:"";position:absolute;left:-5px;top:-2px;border:6px solid transparent;border-top:7px solid var(--encre);border-bottom:0}',
    '.cb-axe{position:relative;height:14px;margin:0 5px;font-size:12.5px;color:var(--encre2);line-height:14px}',
    '.cb-axe span{position:absolute;top:0}',
    '.cb-journal{margin:10px 16px 0;padding:6px 12px;list-style:none;display:flex;flex-direction:column;gap:2px;font-size:14px;flex-shrink:0;height:78px;overflow:hidden}',
    '.cb-journal li{display:flex;gap:10px;color:var(--encre2);height:21px;line-height:21px}',
    '.cb-journal li b{width:34px;flex-shrink:0;font-weight:700}',
    '.cb-journal li span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cb-journal li.neuf{color:var(--encre);font-weight:700}.cb-journal li.neuf b{color:var(--rouge2)}',
    '.cb-pied{height:18px;flex-shrink:0}',
    '.cb-fin{position:absolute;inset:0;z-index:10;overflow-y:auto;display:flex;flex-direction:column;padding:14px 16px;background:rgba(12,8,16,.98);animation:ag-fondu .3s}',
    '.cb-fin-i{margin:auto 0;display:flex;flex-direction:column;gap:12px}',
    '.cb-fin h2{font-size:56px;text-align:center}',
    '.cb-fin h2.def{color:#FF8A70;text-shadow:0 3px 0 #4a0f08,0 0 26px rgba(240,80,60,.7)}',
    '.cb-fin-p{padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:17px}',
    '.cb-liste{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;max-height:52vh;overflow-y:auto;font-size:14.5px}',
    '.cb-liste li{display:flex;gap:10px;padding:2px 0;border-bottom:1px solid rgba(90,58,22,.22)}',
    '.cb-liste li b{width:38px;flex-shrink:0;color:var(--rouge2);font-weight:700}',
    '.cb-liste li.b span{color:var(--encre2)}',
    /* --- compétences --- */
    '.cp-bloc{margin:14px 16px 0;padding:10px 12px;display:flex;flex-direction:column;gap:8px;flex-shrink:0}',
    '.cp-titre{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.cp-titre h2{margin:0;font-size:22px}',
    '.cp-slots{display:grid;gap:8px;padding:12px 16px 0}',
    '.cp-slot{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;min-height:84px;min-width:0;padding:7px 2px 6px;font-size:12.5px;font-weight:700;line-height:1.1;text-align:center}',
    '.cp-slot span{max-width:100%;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word}',
    '.cp-slots.n5{gap:5px}.cp-slots.n5 .cp-slot{font-size:12.5px;padding:7px 0 6px;letter-spacing:-.1px}',
    '.cp-slot em{font-style:normal;color:#D9C59A;font-weight:700}',
    '.cp-slot.libre{border:2px dashed var(--or2);background:#2A2130;box-shadow:none;color:var(--ivoire);justify-content:center}',
    '.cp-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;background:rgba(90,58,22,.22);border-radius:12px;padding:4px;box-shadow:inset 0 2px 4px rgba(60,35,10,.45)}',
    '.cp-seg button{min-height:44px;background:none;border:none;border-radius:8px;color:var(--encre);font-weight:700;font-size:16px}',
    '.cp-seg button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);border:1px solid #5A3606;color:#3A2108;font-weight:800;box-shadow:inset 0 1px 0 #FFF8DC,0 2px 0 #3D2404}',
    '.cp-pas{width:44px;height:44px;flex-shrink:0;padding:0;font-size:26px;line-height:1;display:flex;align-items:center;justify-content:center;touch-action:manipulation;-webkit-user-select:none;user-select:none}',
    '.cp-val{width:66px;text-align:center;font-family:var(--f-titre);font-weight:800;font-size:22px;flex-shrink:0}',
    '.cp-alerte{font-size:14px;line-height:1.25;color:var(--rouge2);font-weight:700}',
    '.cp-ligne{display:flex;flex-direction:column;gap:2px;padding:4px 4px 3px;border-radius:8px}',
    '.cp-ligne.sel{background:rgba(255,212,105,.4);box-shadow:inset 0 0 0 1px rgba(169,112,15,.6)}',
    '.cp-lt{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:44px;background:none;border:none;padding:0;text-align:left;color:var(--encre);width:100%}',
    '.cp-lt b{flex:1 1 auto;min-width:0;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:6px}',
    '.cp-lt small{flex-shrink:0;font-size:12.5px;color:var(--encre2);font-weight:500}',
    '.cp-piste{position:relative;height:26px;margin:0 5px;border-radius:4px;border-right:1px solid rgba(90,58,22,.3);background:rgba(90,58,22,.1) repeating-linear-gradient(90deg,rgba(90,58,22,.34) 0,rgba(90,58,22,.34) 1px,transparent 1px,transparent 11.1111%)}',
    '.cp-rech{position:absolute;top:3px;bottom:7px;border-radius:4px;background:rgba(31,63,143,.2);border:1px solid rgba(31,63,143,.5)}',
    '.cp-etat{position:absolute;bottom:2px;height:4px;border-radius:2px;border:1px solid rgba(43,29,20,.55)}',
    '.cp-lancer{position:absolute;top:3px;bottom:7px;width:6px;margin-left:-1px;border-radius:3px;background:#B5301F;border:1px solid #5E130C}',
    '.cp-lancer.combo{background:#D9A236;border-color:#3D2404;outline:2px dashed var(--encre);outline-offset:2px}',
    '.cp-lancer.vide{background:transparent;border:2px dashed #8E2418}',
    '.cp-axe{position:relative;height:15px;margin:0 5px;font-size:12.5px;color:var(--encre2);line-height:15px}',
    '.cp-axe span{position:absolute;top:0}',
    '.cp-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;color:var(--encre2);line-height:1.2}',
    '.cp-leg span{display:inline-flex;align-items:center;gap:5px}',
    '.cp-leg i{display:inline-block;width:8px;height:14px;border-radius:3px;background:#B5301F;border:1px solid #5E130C}',
    '.cp-leg i.r{width:18px;height:10px;background:rgba(31,63,143,.2);border:1px solid rgba(31,63,143,.5)}',
    '.cp-leg i.c{background:#D9A236;border-color:#3D2404;outline:2px dashed var(--encre);outline-offset:1px;margin:0 2px}',
    '.cp-leg i.v{background:transparent;border:2px dashed #8E2418}',
    '.cp-leg i.e{width:18px;height:4px;background:#B8ADA0;border:1px solid rgba(43,29,20,.55);border-radius:2px}',
    '.cp-carte{margin:12px 16px 0;padding:10px 12px;display:flex;flex-direction:column;gap:7px;flex-shrink:0}',
    '.cp-carte.verrou{opacity:.62;filter:grayscale(.6)}',
    '.cp-carte-t{display:flex;align-items:center;gap:10px}',
    '.cp-ico{width:46px;height:46px;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:10px}',
    '.cp-nom{font-size:23px;color:var(--rouge2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cp-pill{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:6px;font-size:14px;font-weight:800;color:#1b1209;border:1px solid rgba(0,0,0,.6);white-space:nowrap}',
    '.cp-pill.cons{background:transparent!important;border:2px dashed var(--encre);color:var(--encre)}',
    '.cp-pill.cons::before{content:"";width:9px;height:9px;border-radius:50%;margin-right:5px;background:var(--c);border:1px solid rgba(0,0,0,.6)}',
    '.cp-carte p{margin:0;font-size:15px;line-height:1.3}',
    '.cp-act{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.cp-act .btn{min-height:46px;padding:4px 6px;font-size:16px}',
    '.cp-filtres{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 0;flex-shrink:0}',
    '.cp-chip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border-radius:10px;font-size:15px;font-weight:700;background:#2A2130;color:var(--ivoire);border:2px solid var(--or3,#8A6A3C)}',
    '.cp-chip i{width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.6)}',
    '.cp-chip[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);color:#3A2108;border-color:#5A3606}',
    '.cp-liens{display:flex;flex-direction:column;gap:6px;padding:7px 8px;border-radius:8px;background:rgba(90,58,22,.13);border:1px solid rgba(90,58,22,.3)}',
    '.cp-lien-l{display:flex;flex-wrap:wrap;align-items:center;gap:5px 6px;font-size:14px;line-height:1.2}',
    '.cp-lien-t{font-weight:700;color:var(--encre)}',
    '.cp-pt{display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--c);border:1.5px solid rgba(0,0,0,.65);flex-shrink:0}',
    '.cp-pt.creux{background:transparent;border:3px solid var(--c);box-shadow:0 0 0 1px rgba(0,0,0,.55)}',
    '.cp-lien{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 10px 0 6px;border-radius:22px;background:var(--ivoire);border:1px solid rgba(90,58,22,.55);font-size:14px;font-weight:700;color:var(--encre)}',
    '.cp-lien.inconnue{opacity:.65;filter:grayscale(.5)}',
    '.cp-combo{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:6px;font-size:14px;font-weight:800;color:#3A2108;background:linear-gradient(180deg,#FFF0B8,#DE9C2C);border:1px solid #5A3606;outline:2px dashed var(--encre);outline-offset:1px;margin:0 3px}',
    '.cp-combo-avec{font-size:14px;color:var(--encre2);margin-top:-2px}',
    '.cp-pill.fam{color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.7)}.cp-pill.fam.clr{color:#1b1209;text-shadow:none}',
    '.cp-slot.combo{box-shadow:0 0 0 2px var(--or),0 0 10px rgba(255,200,80,.7)}',
    '.cp-cad{position:absolute;right:-4px;bottom:-4px;width:22px;height:22px;border-radius:50%;background:#17121C;border:1px solid var(--or2);display:flex;align-items:center;justify-content:center}',
    '.cp-carte.flash{animation:cp-flash 1.2s ease-out}',
    '@keyframes cp-flash{0%,60%{box-shadow:0 0 0 4px var(--or),0 0 24px rgba(255,200,80,.9)}100%{box-shadow:none}}',
    '.cp-act .btn svg{flex-shrink:0}',
    '.cp-pre{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
    '.cp-pre button{min-height:52px;padding:4px 6px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:14.5px;font-weight:800;background:#2A2130;color:var(--ivoire);border:2px solid var(--or3,#8A6A3C);min-width:0}',
    '.cp-pre button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cp-pre button small{font-size:12.5px;font-weight:700;opacity:.85;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cp-pre button.vide{border-style:dashed;font-weight:600}',
    '.cp-pre button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);color:#3A2108;border-color:#5A3606}',
    '.cp-cond{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
    '.cp-cond-d{border:2px solid rgba(90,54,6,.5);border-radius:10px;background:rgba(90,58,22,.08)}',
    '.cp-cond-d>.cp-cond,.cp-cond-d>.cp-aide{margin-left:10px;margin-right:10px;margin-bottom:10px}',
    '.cp-cond-s{list-style:none;display:flex;align-items:center;gap:8px;min-height:52px;padding:4px 10px;cursor:pointer;color:var(--encre)}',
    '.cp-cond-s::-webkit-details-marker{display:none}',
    '.cp-cond-t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;font-size:14.5px;line-height:1.2}',
    '.cp-cond-t b{font-size:16px}',
    '.cp-cond-chev{flex-shrink:0;transition:transform .15s}',
    'details[open]>.cp-cond-s .cp-cond-chev{transform:rotate(90deg)}',
    '.cp-barre{margin:10px 16px 0;padding:10px 12px;display:flex;flex-direction:column;gap:8px;flex-shrink:0}',
    '.cp-barre-t{display:flex;flex-direction:column;gap:2px;font-size:15px;line-height:1.25}',
    '.cp-barre-t b{font-size:17px}',
    '.cp-modif{display:inline-flex;align-self:flex-start;align-items:center;border-radius:6px;padding:1px 8px;font-size:13.5px;font-weight:800;background:#8E2418;color:#fff}',
    '.cp-avert{margin:12px 16px 0;padding:10px 12px;display:flex;flex-direction:column;gap:6px;flex-shrink:0;border-left:6px solid var(--rouge2)!important}',
    '.cp-avert ul{margin:0;padding-left:18px;font-size:14.5px;line-height:1.3}',
    '.cp-cond .cp-chip{min-height:44px;padding:0 10px;font-size:14.5px}',
    '.cp-est{font-size:14px;color:var(--encre);font-weight:700;padding:5px 8px;border-radius:6px;background:rgba(90,58,22,.13)}',
    '.cp-aide{font-size:14px;color:var(--encre2);line-height:1.25}',
    '.cp-ref{display:flex;flex-wrap:wrap;gap:6px}',
    '.cp-ref .cp-chip{min-height:44px;padding:0 10px;font-size:14px}'
  ].join('\n');
  (function () { var s = document.getElementById('css-combat'); if (!s) { s = el('style', { id: 'css-combat' }); document.head.appendChild(s); } s.textContent = CSS; })();

  // ---------- utilitaires
  var ETATS = function () { return (AG.combat && AG.combat.ETATS) || {}; };
  function mmss(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60); }
  function s1(x) { return U.dec(x, 1).replace(/,0$/, '') + ' s'; }
  function s1d(x) { return U.dec(x, 1) + ' s'; }
  function nomEtat(id) { var e = ETATS()[id]; return e ? e.nom : id; }
  function coulEtat(id) { var e = ETATS()[id]; return e ? e.couleur : '#B8ADA0'; }
  function autre(c) { return c === 'a' ? 'b' : 'a'; }
  function imgPers(sprite, teinte) {
    var ombre = 'drop-shadow(0 8px 6px rgba(0,0,0,.65))';
    return el('img', { src: AG.img.corps(sprite), alt: '', draggable: 'false', style: 'filter:' + (teinte ? teinte + ' ' : '') + ombre });
  }

  // =====================================================================
  //  Moteur d'animation du combat
  //  Tout passe par transform / opacity (conteneurs et calques), quelques filtres SVG statiques
  //  et deux canvas superposés à la scène (particules, traînées, auras). Horloge : V.ft (secondes
  //  d'animation, déjà multipliées par la vitesse de lecture), gelée pendant l'arrêt sur image.
  // =====================================================================
  var INTRO = 1.3, AMORCE = 0.55, FIN_SEQ = 1.9;
  var C = { or: '#FFD469', clair: '#FFF4D6', phys: '#FFC450', mag: '#6FA2FF', magc: '#D6E6FF', feu: '#FF8A3C', givre: '#8FD8FF', vert: '#6FE39A', violet: '#B27CFF', rouge: '#FF4A3A', foudre: '#FFF08A', bleu: '#9CC3FF', poison: '#8BD65A', brume: '#C9C0D8' };
  var SIL = { w: [1, 1, 1], ice: [0.5, 0.8, 1], fire: [1, 0.5, 0.12], vio: [0.6, 0.22, 0.95], red: [1, 0.12, 0.08], gh: [0.7, 0.92, 1] };

  function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  function ei(p) { return p * p; }
  function eob(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function reduit() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  var _rgb = {};
  function rgb(h) { var r = _rgb[h]; if (!r) { var n = parseInt(h.slice(1), 16); r = _rgb[h] = [n >> 16, (n >> 8) & 255, n & 255]; } return r; }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + cl(a, 0, 1).toFixed(3) + ')'; }
  function glow(X, h) {
    var g = X.glow[h]; if (g) return g;
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, rgba(h, 0.95)); gr.addColorStop(0.5, rgba(h, 0.33)); gr.addColorStop(1, rgba(h, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); X.glow[h] = cv; return cv;
  }

  /** Ambiance du lieu : `ambiance` (src/decors.js) si elle est donnée, sinon celle du décor demandé. */
  function ambiance(o) { return AG.decors.existe(o.ambiance) ? o.ambiance : AG.decors.existe('lieu_' + o.decor) ? 'lieu_' + o.decor : 'combat'; }
  function nouveauF() {
    return { px: 0, py: 0, flashT: -9, flashD: 0.2, flashA: 0, ko: null, bs: -9, stunK: 0, rageK: 0, ghT: -9, lastPv: -1, tr: 100, trT: -9, c: {}, tinte: { t1: '', t2: '' } };
  }
  function creerX(V) {
    var X = { rm: V.rm, glow: {}, parts: [], fxs: [], tw: [], vols: [], F: { a: nouveauF(), b: nouveauF() }, lun: { a: null, b: null }, ban: { a: null, b: null },
      dome: { a: { on: false, since: -9, off: -9, rip: [] }, b: { on: false, since: -9, off: -9, rip: [] } }, since: { a: {}, b: {} }, fire: { a: 0, b: 0 }, amb: [],
      shake: null, flash: null, budget: 40, frame: 0, init: true, entre: false, titreOk: true, cr: { a: null, b: null }, monde: '' };
    var i, k, pts, j, x, y;
    X.amb = AG.decors.particules(ambiance(V.o)).map(AG.decors.creer);   // particules propres au lieu (src/decors.js)
    // fissures de l'état Brisé : tracées une fois par combattant, en unités de hauteur de personnage
    ['a', 'b'].forEach(function (k2) {
      var L = [];
      for (i = 0; i < 3; i++) {
        x = rnd(-0.1, 0.1); y = rnd(0.42, 0.7); pts = [[x, y]];
        for (j = 0; j < 4; j++) { x += rnd(-0.05, 0.05); y -= rnd(0.05, 0.09) * (i === 1 ? -1 : 1); pts.push([x, y]); }
        L.push(pts);
      }
      X.cr[k2] = L;
    });
    return X;
  }

  /** Filtres SVG « silhouette unie » : une couleur, l'alpha de l'image est conservé (pas de masque, donc pas de souci de CORS). */
  function defsSVG() {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), h = '<defs>';
    s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
    Object.keys(SIL).forEach(function (k) {
      var c = SIL[k];
      h += '<filter id="cbf-' + k + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="0 0 0 0 ' + c[0] + ' 0 0 0 0 ' + c[1] + ' 0 0 0 0 ' + c[2] + ' 0 0 0 1 0"/></filter>';
    });
    s.innerHTML = h + '</defs>'; return s;
  }

  // ---------- descriptions des événements (lecture seule, calculées une fois)
  function defComp(id) { return (id && AG.competences && AG.competences.liste[id]) || null; }
  function genreComp(def) {
    var fx = def.fx || {};
    if (fx.bouclier) return 'bouclier';
    if (fx.riposte && !fx.deg) return 'riposte';
    if (fx.deg) return 'attaque';
    if (fx.malus) return 'malus';
    if (fx.pose) return 'pose';
    if (fx.bonus) return 'bonus';
    if (fx.soin || fx.soinPv) return 'soin';
    return def.type === 'attaque' ? 'attaque' : 'bonus';
  }
  function profil(V, att, def) {
    var cls = (V.o[att] && V.o[att].cls) || 'guerrier', K = (AG.combat.CLASSES || {})[cls] || { degats: 'physique' };
    var v = { kind: null, lead: 0, att: att, tgt: autre(att), cls: cls, mag: K.degats === 'magique', def: null, sk: null, ranged: false, flight: 0, miss: false };
    if (def) {
      v.def = def; v.sk = genreComp(def);
      v.ranged = (v.sk === 'attaque' || v.sk === 'malus' || v.sk === 'pose') && (cls === 'archer' || (v.mag && cls !== 'paladin') || v.sk === 'malus' || v.sk === 'pose');
      v.lead = v.sk === 'attaque' ? (v.ranged ? 0.55 : 0.42) : v.sk === 'malus' || v.sk === 'pose' ? 0.5 : 0.38;
      v.flight = v.ranged ? 0.28 : 0;
    }
    return v;
  }
  function decrire(V, e) {
    var c = e.src, t = e.type, txt = e.txt || '', v, def;
    if (t === 'attaque') {
      v = profil(V, c, null);
      if (/^Épines/.test(txt)) { v.kind = 'epines'; return v; }
      v.kind = 'base'; v.lead = v.cls === 'archer' ? 0.3 : 0.28; v.flight = v.cls === 'archer' ? 0.16 : 0; return v;
    }
    if (t === 'competence') { v = profil(V, c, defComp(e.comp)); v.kind = v.def ? 'comp' : 'base'; if (!v.def) v.lead = 0.28; return v; }
    if (t === 'esquive') {
      v = profil(V, autre(c), defComp(e.comp)); v.kind = 'miss'; v.miss = true;
      if (!v.def) { v.lead = /le coup de/.test(txt) ? 0.25 : (v.cls === 'archer' ? 0.3 : 0.28); v.flight = v.cls === 'archer' && !/le coup de/.test(txt) ? 0.16 : 0; }
      return v;
    }
    if (t === 'mecanique') {
      v = profil(V, c, null);
      if (/abat son coup/.test(txt)) { v.kind = 'coup'; v.lead = 0.25; }
      else if ((/riposte/.test(txt) || e.renvoi) && e.deg > 0) { v.kind = 'riposte'; v.lead = 0.15; }
      else v.kind = 'meca';
      return v;
    }
    v = profil(V, c, null); v.kind = t; return v;
  }

  // ---------- poses (tweens) : chaque tween ajoute ses décalages à { x, y, r, sx, sy }
  function tween(V, k, delai, dur, f) { var X = V.X; if (X.tw.length > 28) return; X.tw.push({ k: k, t0: V.ft + delai, dur: dur, f: f }); }

  function elan(V, k, lead, retard, dist) {
    var X = V.X, dir = k === 'a' ? 1 : -1, L = X.lun[k], t0 = V.ft - retard, D = lead + 0.27, d = V.G.W * 0.17 * (dist || 1);
    if (L && V.ft > L.t0 && V.ft < L.t0 + L.lead) return false;            // déjà en plein élan : effet abrégé
    X.lun[k] = { t0: t0, lead: lead };
    tween(V, k, -retard, D, function (p, o) {
      var pc = lead / D, pw = pc * 0.7, x, r, sx, sy, u;
      if (p < pw) { u = ease(p / pw); x = -14 * u; r = -5 * u; sx = 1 - 0.03 * u; sy = 1 + 0.03 * u; }
      else if (p < pc) { u = ei((p - pw) / (pc - pw)); x = -14 + (d + 14) * u; r = -5 + 13 * u; sx = 0.97 + 0.14 * u; sy = 1.03 - 0.07 * u; }
      else { u = eo((p - pc) / (1 - pc)); x = d * (1 - u); r = 8 * (1 - u); sx = 1.11 - 0.11 * u; sy = 0.96 + 0.04 * u; }
      o.x += dir * x; o.r += dir * r; o.sx *= sx; o.sy *= sy;
    });
    return true;
  }
  function posture(V, k, lead, retard) {          // lancer un sort : recul, léger étirement, puis geste vers l'avant
    var dir = k === 'a' ? 1 : -1, D = lead + 0.25;
    tween(V, k, -retard, D, function (p, o) {
      var pc = lead / D, u;
      if (p < pc) { u = ease(p / pc); o.x -= dir * 7 * u; o.sy *= 1 + 0.045 * u; o.r -= dir * 2 * u; }
      else { u = eo((p - pc) / (1 - pc)); o.x += dir * 11 * (1 - u); o.sx *= 1 + 0.04 * (1 - u); o.sy *= 1 - 0.01 * (1 - u); o.r += dir * 3 * (1 - u); }
    });
  }
  function recul(V, k, away, amp, dur) {
    var X = V.X; if (X.hitBusy && X.hitBusy[k] > V.ft) return;
    (X.hitBusy = X.hitBusy || {})[k] = V.ft + 0.12;
    tween(V, k, 0, dur || 0.34, function (p, o) {
      var b = p < 0.18 ? eo(p / 0.18) : Math.pow(1 - (p - 0.18) / 0.82, 2), tr = Math.sin(p * 46) * (1 - p) * Math.min(4, amp * 0.3);
      o.x += away * amp * b + tr; o.r += away * amp * 0.3 * b; o.sx *= 1 - 0.005 * amp * b; o.sy *= 1 + 0.002 * amp * b;
    });
  }
  function pas(V, k, away) {                      // esquive : pas de côté vif, image fantôme laissée sur place
    V.X.F[k].ghT = V.ft;
    tween(V, k, 0, 0.4, function (p, o) {
      var b = p < 0.25 ? eo(p / 0.25) : 1 - eo((p - 0.25) / 0.75);
      o.x += away * 42 * b; o.y -= 5 * Math.sin(Math.PI * p); o.sx *= 1 - 0.05 * b; o.r += away * 4 * b;
    });
  }
  function saut(V, k, delai, haut) {
    tween(V, k, delai, 0.55, function (p, o) {
      o.y -= haut * 4 * p * (1 - p); o.sy *= 1 + 0.07 * Math.sin(Math.PI * p) - (p > 0.88 ? 0.05 * (p - 0.88) / 0.12 : 0); o.sx *= 1 - 0.03 * Math.sin(Math.PI * p);
    });
  }

  // ---------- effets dessinés (canvas)
  function part(X, o) { if (X.parts.length >= 240 || X.budget <= 0) return null; X.budget--; X.parts.push(o); return o; }
  function fxAjout(V, lay, delai, dur, f, tag) {
    var X = V.X; if (X.fxs.length >= 36) return;
    X.fxs.push({ lay: lay, t0: V.ft + delai, dur: dur, f: f, tag: tag || '' });
  }
  function nbTag(X, tag) { var n = 0; for (var i = 0; i < X.fxs.length; i++) if (X.fxs[i].tag === tag) n++; return n; }
  function corps(V, k, fy, fx) { var G = V.G, F = V.X.F[k]; return { x: G.cx[k] + F.px + (fx || 0) * G.ch, y: G.foot - fy * G.ch + F.py }; }

  function etincelles(V, x, y, n, col, vit, ang, ouv, vie) {
    var X = V.X, i, a, s;
    for (i = 0; i < n; i++) {
      a = ang + (Math.random() - 0.5) * ouv; s = vit * rnd(0.5, 1.15);
      part(X, { x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, ay: 320, age: 0, life: (vie || 0.4) * rnd(0.7, 1.2), s0: rnd(2, 3.4), s1: 0.8, col: col, type: 's', lay: 1, drag: 1.5 });
    }
  }
  function lueurs(V, x, y, n, col, rayon, vy, vie, lay, tailleMax) {
    var X = V.X, i;
    for (i = 0; i < n; i++) part(X, { x: x + rnd(-rayon, rayon), y: y + rnd(-rayon, rayon) * 0.9, vx: rnd(-14, 14), vy: vy * rnd(0.6, 1.2), ay: 0, age: 0, life: vie * rnd(0.7, 1.2), s0: rnd(4, tailleMax || 8), s1: 1.5, col: col, type: 'g', lay: lay == null ? 1 : lay, drag: 0.6, a: 0.9 });
  }
  function anneau(V, lay, x, y, r0, r1, dur, col, lw, delai, squash) {
    fxAjout(V, lay, delai || 0, dur, function (c, p) {
      var r = r0 + (r1 - r0) * eo(p);
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(col, (1 - p) * 0.9); c.lineWidth = Math.max(0.5, lw * (1 - p * 0.6));
      c.beginPath(); c.ellipse(x, y, r, r * (squash || 1), 0, 0, 6.2832); c.stroke();
    });
  }
  function disque(V, x, y, r, dur, col, delai) {
    fxAjout(V, 1, delai || 0, dur, function (c, p, X) {
      var s = r * (0.6 + 0.6 * eo(p)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - p) * 0.9;
      c.drawImage(glow(X, col), x - s, y - s, 2 * s, 2 * s); c.globalAlpha = 1;
    });
  }
  function explosion(V, x, y, col, taille, nb) {
    var G = V.G;
    disque(V, x, y, G.ch * 0.22 * taille, 0.3, col);
    anneau(V, 1, x, y, 6, G.ch * 0.26 * taille, 0.4, col, 5);
    etincelles(V, x, y, nb == null ? 14 : nb, col, 230 * taille, 0, 6.28, 0.5);
  }
  var SX = [], SY = [], SL = [], SM = [], SR = [], ST = [];
  /** Entaille en arc : la traînée suit une courbe de Bézier à travers la cible. */
  function entaille(V, att, tgt, o) {
    var X = V.X, G = V.G; if (nbTag(X, 'sl') >= 4) return;
    var dir = att === 'a' ? 1 : -1, c = corps(V, tgt, 0.55), R = G.ch * (o.big ? 0.6 : 0.44), alt = o.alt ? -1 : 1, ang = o.ang || 0;
    var Sx = c.x - dir * R * 0.6, Sy = c.y - R * 0.8 * alt, Qx = c.x + dir * R * 0.55, Qy = c.y - R * 0.5 * alt, Ex = c.x + dir * R * 0.4, Ey = c.y + R * 0.7 * alt;
    if (ang) { Sy += ang * R * 0.4; Ey -= ang * R * 0.4; }
    var W = o.big ? 14 : 9, c1 = o.c1, c2 = o.c2;
    fxAjout(V, 1, o.delai || 0, o.dur || 0.3, function (c, p) {
      var u1 = eo(Math.min(1, p / 0.5)), fade = p < 0.5 ? 1 : 1 - (p - 0.5) / 0.5, u0 = Math.max(0, u1 - 0.74), N = 18, i, u, f, w, tx, ty, l, m, hx, hy;
      for (i = 0; i <= N; i++) {
        u = u0 + (u1 - u0) * i / N; m = 1 - u;
        SX[i] = m * m * Sx + 2 * m * u * Qx + u * u * Ex; SY[i] = m * m * Sy + 2 * m * u * Qy + u * u * Ey;
      }
      c.globalCompositeOperation = 'lighter';
      for (l = 0; l < 3; l++) {                                   // trois rubans empilés : halo, corps, cœur blanc
        c.fillStyle = rgba(l < 2 ? c2 : c1, ([0.34, 0.7, 0.98][l]) * fade); c.beginPath();
        for (i = 0; i <= N; i++) {
          tx = SX[Math.min(N, i + 1)] - SX[Math.max(0, i - 1)]; ty = SY[Math.min(N, i + 1)] - SY[Math.max(0, i - 1)]; m = Math.sqrt(tx * tx + ty * ty) || 1;
          f = i / N; w = W * ([1, 0.58, 0.24][l]) * Math.pow(f, 0.85) * 0.5;
          SL[i] = SX[i] - ty / m * w; SM[i] = SY[i] + tx / m * w; SR[i] = SX[i] + ty / m * w; ST[i] = SY[i] - tx / m * w;
          if (i) c.lineTo(SL[i], SM[i]); else c.moveTo(SL[i], SM[i]);
        }
        for (i = N; i >= 0; i--) c.lineTo(SR[i], ST[i]);
        c.closePath(); c.fill();
      }
      hx = SX[N]; hy = SY[N]; c.globalAlpha = 0.9 * fade; c.drawImage(glow(V.X, c1), hx - 14, hy - 14, 28, 28); c.globalAlpha = 1;
    }, 'sl');
  }
  /** Projectile avec traîne : orbe, flèche, éclat de glace ou notes. */
  function projectile(V, de, vers, o) {
    var X = V.X; if (nbTag(X, 'pj') >= 5) return;
    var dx = vers.x - de.x, dy = vers.y - de.y, len = Math.sqrt(dx * dx + dy * dy) || 1, lob = o.kind === 'orb' || o.kind === 'note' ? -len * 0.08 : 0;
    function pos(u) { return { x: de.x + dx * u, y: de.y + dy * u + lob * 4 * u * (1 - u) }; }
    fxAjout(V, 1, o.delai, o.dur, function (c, p, X2) {
      var j, u, q, s, ang, h = pos(p), g = glow(X2, o.col), gw = glow(X2, '#FFFFFF'), q2 = pos(Math.max(0, p - 0.03));
      c.globalCompositeOperation = 'lighter';
      if (o.kind === 'arrow') {
        ang = Math.atan2(h.y - q2.y, h.x - q2.x); var bx = h.x - Math.cos(ang) * 34, by = h.y - Math.sin(ang) * 34;
        c.lineCap = 'round'; c.strokeStyle = rgba(o.col, 0.55); c.lineWidth = 7; c.beginPath(); c.moveTo(bx, by); c.lineTo(h.x, h.y); c.stroke();
        c.strokeStyle = rgba('#FFFFFF', 0.95); c.lineWidth = 2.4; c.beginPath(); c.moveTo(bx, by); c.lineTo(h.x, h.y); c.stroke();
        c.globalAlpha = 0.9; c.drawImage(g, h.x - 12, h.y - 12, 24, 24); c.globalAlpha = 1; return;
      }
      for (j = 7; j >= 0; j--) {
        u = Math.max(0, p - j * 0.035); q = pos(u); s = (o.kind === 'shard' ? 13 : 17) * (1 - j / 10);
        c.globalAlpha = 0.85 * (1 - j / 8); c.drawImage(g, q.x - s, q.y - s, 2 * s, 2 * s);
      }
      c.globalAlpha = 1; s = o.kind === 'shard' ? 9 : 11; c.drawImage(gw, h.x - s, h.y - s, 2 * s, 2 * s);
      if (o.kind === 'shard') { ang = Math.atan2(h.y - q2.y, h.x - q2.x); c.save(); c.translate(h.x, h.y); c.rotate(ang); c.fillStyle = rgba('#EAFBFF', 0.95); c.beginPath(); c.moveTo(13, 0); c.lineTo(0, -5); c.lineTo(-9, 0); c.lineTo(0, 5); c.closePath(); c.fill(); c.restore(); }
    }, 'pj');
  }
  function foudre(V, tgt, col) {
    var G = V.G, c0 = corps(V, tgt, 0.5), pts = [], i, x = c0.x + rnd(-14, 14), y = -10, ty = c0.y;
    for (i = 0; i < 9; i++) { pts.push([x, y]); y += (ty - y) / (9 - i) * rnd(0.8, 1.2); x += rnd(-22, 22) * (1 - i / 9); }
    pts.push([c0.x, ty]);
    fxAjout(V, 1, 0, 0.32, function (c, p) {
      var a = p < 0.15 ? 1 : (Math.floor(p * 18) % 2 ? 0.45 : 1) * (1 - p), k;
      c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
      c.strokeStyle = rgba(col, a * 0.55); c.lineWidth = 12; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); c.stroke();
      c.strokeStyle = rgba('#FFFFFF', a); c.lineWidth = 3.2; c.stroke();
    });
    disque(V, c0.x, c0.y, G.ch * 0.3, 0.3, col);
  }
  function colonne(V, k, col) {
    var G = V.G, c0 = corps(V, k, 0), h = G.ch * 1.25, w = G.ch * 0.15;
    fxAjout(V, 1, 0, 0.8, function (c, p, X) {
      var a = p < 0.15 ? p / 0.15 : p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55, cx = G.cx[k] + X.F[k].px, g = c.createLinearGradient(cx - w, 0, cx + w, 0), top = G.foot - h * Math.min(1, p / 0.2 + 0.05);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, 0.5 * a)); g.addColorStop(1, rgba(col, 0));
      c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(cx - w, top, 2 * w, G.foot - top);
      c.globalAlpha = a * 0.9; c.drawImage(glow(X, col), cx - w * 1.6, G.foot - w * 0.9, w * 3.2, w * 1.8); c.globalAlpha = 1;
    });
    anneau(V, 1, c0.x, G.foot - 2, 8, G.ch * 0.3, 0.6, col, 4, 0, 0.3);
    lueurs(V, c0.x, G.foot - G.ch * 0.3, 14, col, G.ch * 0.14, -90, 0.9, 1, 6);
  }
  function soinFx(V, k, ampleur) {
    var G = V.G, c0 = corps(V, k, 0.4);
    lueurs(V, c0.x, c0.y, Math.round(8 + 18 * ampleur), C.vert, G.ch * 0.16, -85, 0.95, 1, 7);
    anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.26 * (0.7 + ampleur), 0.55, C.vert, 3, 0, 0.3);
  }
  function eclatsBouclier(V, k) {
    var G = V.G, c0 = corps(V, k, 0.5), i, a;
    for (i = 0; i < 16; i++) {
      a = i / 16 * 6.283 + rnd(-0.2, 0.2);
      part(V.X, { x: c0.x + Math.cos(a) * G.ch * 0.26, y: c0.y + Math.sin(a) * G.ch * 0.5, vx: Math.cos(a) * rnd(90, 230), vy: Math.sin(a) * rnd(60, 190) - 60, ay: 520, age: 0, life: rnd(0.5, 0.85), s0: rnd(4, 8), s1: 2, col: '#BFE0FF', type: 't', rot: rnd(0, 6), vr: rnd(-12, 12), lay: 1 });
    }
    anneau(V, 1, c0.x, c0.y, G.ch * 0.2, G.ch * 0.5, 0.35, '#BFE0FF', 4, 0, 1.5);
  }
  function etoilePath(c, x, y, R, r, rot) {
    var i, a; c.beginPath();
    for (i = 0; i < 10; i++) { a = rot + i * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * (i % 2 ? r : R), y + Math.sin(a) * (i % 2 ? r : R)); }
    c.closePath();
  }

  function apres(V, delai, f) { (V.X.retards = V.X.retards || []).push({ t: V.ft + delai, f: f }); }
  function secousse(V, amp, dur) {
    var X = V.X, s = X.shake;
    if (s && s.amp * (1 - (V.ft - s.t0) / s.dur) > amp) return;
    X.shake = { t0: V.ft, dur: dur, amp: amp };
  }
  function eclairEcran(V, amp, dur) { V.X.flash = { t0: V.ft, dur: dur, amp: amp }; }
  function gelImage(V) {            // arrêt sur image : 90 ms en ×1, 60 ms en ×2 (en temps réel)
    var n = performance.now(); if (n - V.gelT < 260) return;
    V.gelT = n; V.gel = cl(90 / V.vitesse, 60, 90);
  }
  function styleProj(v) {
    var def = v.def, ic = def ? def.icone : null;
    if (def && def.id === 'foudre') return null;
    if (!def) return { kind: 'arrow', col: C.phys };
    switch (ic) {
      case 'arc': return { kind: 'arrow', col: C.phys };
      case 'flamme': return v.cls === 'archer' ? { kind: 'arrow', col: C.feu } : { kind: 'orb', col: C.feu };
      case 'givre': return { kind: 'shard', col: C.givre };
      case 'eclair': return v.cls === 'archer' ? { kind: 'arrow', col: C.foudre } : { kind: 'orb', col: C.foudre };
      case 'cible': return { kind: 'arrow', col: C.or };
      case 'poison': return { kind: 'orb', col: C.poison };
      case 'ombre': case 'sablier': return { kind: 'orb', col: C.violet };
      case 'luth': case 'cri': case 'etoile': return { kind: 'note', col: C.mag };
      default: return { kind: 'orb', col: v.mag ? C.mag : C.phys };
    }
  }
  function couleurCast(v) {
    var s = v.sk;
    if (s === 'bonus') return v.def && v.def.icone === 'ombre' ? C.violet : C.or;
    if (s === 'soin') return C.vert;
    if (s === 'bouclier') return C.bleu;
    if (s === 'malus') return C.violet;
    var st = styleProj(v); return st ? st.col : C.foudre;
  }
  function rassembler(V, k, col, lead, retard) {
    var G = V.G, c0 = corps(V, k, 0.55), i, a, r, vie = Math.max(0.15, lead * 0.9 - retard);
    for (i = 0; i < 10; i++) {
      a = rnd(0, 6.283); r = G.ch * rnd(0.2, 0.3);
      part(V.X, { x: c0.x + Math.cos(a) * r, y: c0.y + Math.sin(a) * r * 1.2, vx: -Math.cos(a) * r / vie, vy: -Math.sin(a) * r * 1.2 / vie, ay: 0, age: 0, life: vie, s0: 6, s1: 2, col: col, type: 'g', lay: 1, a: 0.9 });
    }
  }
  function lancer(V, v, retard) {
    var st = styleProj(v); if (!st) return;
    var G = V.G, n = Math.min(3, (v.def && v.def.fx && v.def.fx.coups) || 1), da = v.att === 'a' ? 1 : -1, i;
    var de = corps(V, v.att, 0.6, da * 0.12), vers = corps(V, v.tgt, 0.55);
    if (v.miss) vers = { x: vers.x + da * G.ch * 0.5, y: vers.y - 8 };
    for (i = 0; i < n; i++) projectile(V, de, vers, { kind: st.kind, col: st.col, delai: v.lead - v.flight + i * 0.1 - retard, dur: v.flight });
  }

  /** Préavis : début de l'élan avant l'événement (le coup « arrive » à l'instant e.t). */
  /** Son d'un événement : lame, enclume sur un critique, luth pour la magie et les soins. Jamais plus d'un son toutes les 90 ms. */
  function sonEvt(V, e, v, retard) {
    if (retard > 0.35 || !AG.son || !AG.son.jouer) return;
    var m = Date.now(); if (V._son && m - V._son < 90) return;
    var nom = null;
    if (v.kind === 'comp') nom = v.sk === 'soin' ? 'soin' : v.sk === 'bouclier' ? 'bouclier' : e.crit ? 'coup' : v.mag ? 'magie' : 'epee';
    else if (v.kind === 'base') nom = e.crit ? 'coup' : (v.mag ? null : 'epee');
    else if (v.kind === 'coup') nom = 'tambour';
    if (nom) { V._son = m; AG.son.jouer(nom); }
  }
  function preavis(V, i) {
    var e = V.res.evts[i], v = V.vis[i], X = V.X; if (!X || !V.d) return;
    var retard = Math.max(0, V.t - (e.t - v.lead)), c = v.att;
    sonEvt(V, e, v, retard);
    if (v.def && (v.kind === 'comp' || v.kind === 'miss')) banniere(V, c, v.def, retard);
    if (X.rm) return;
    if (!v.def) {
      if (v.kind === 'base' || v.kind === 'miss') {
        if (v.cls === 'archer' && v.flight) { posture(V, c, v.lead, retard); lancer(V, v, retard); }
        else elan(V, c, v.lead, retard, v.cls === 'mage' || v.cls === 'barde' ? 0.7 : 1);
      } else if (v.kind === 'coup' || v.kind === 'riposte') elan(V, c, v.lead, retard, v.kind === 'coup' ? 1.1 : 0.8);
      return;
    }
    var sk = v.sk;
    if (sk === 'attaque' && !v.ranged) elan(V, c, v.lead, retard, 1.15);
    else {
      posture(V, c, v.lead, retard);
      rassembler(V, c, couleurCast(v), v.lead, retard);
      if (v.ranged) lancer(V, v, retard);
    }
  }

  // ---------- effets au moment de l'événement
  function critique(V) { AG.vibrer(16); gelImage(V); secousse(V, 7, 0.35); eclairEcran(V, 0.34, 0.22); }
  function frappe(V, v, e, prevB, lourd) {
    var X = V.X, G = V.G, tgt = v.tgt, dir = v.att === 'a' ? 1 : -1, F = X.F[tgt], L = lourd || 1, crit = !!e.crit;
    var ct = corps(V, tgt, 0.55, -dir * 0.05), bou = prevB[tgt] > 0 || V.S[tgt].garde, dm = X.dome[tgt];
    if (bou) {
      if (dm.rip.length < 3) dm.rip.push({ t0: V.ft });
      F.flashT = V.ft; F.flashD = 0.12; F.flashAmp = 0.22;
      recul(V, tgt, dir, 4 * L, 0.26);
    } else {
      F.flashT = V.ft; F.flashD = crit ? 0.3 : 0.18; F.flashAmp = crit ? 0.6 : 0.42;
      recul(V, tgt, dir, (crit ? 22 : 11) * L, crit ? 0.42 : 0.34);
    }
    etincelles(V, ct.x, ct.y, crit ? 24 : 9, crit ? C.or : (v.mag ? C.magc : C.clair), crit ? 300 : 230, dir > 0 ? -0.25 : Math.PI + 0.25, 2.4, 0.4);
    disque(V, ct.x, ct.y, G.ch * (crit ? 0.2 : 0.12), 0.22, v.mag ? C.mag : C.or);
    if (crit) { anneau(V, 1, ct.x, ct.y, 8, G.ch * 0.32, 0.4, C.or, 5); critique(V); }
    if (L >= 1.6) secousse(V, 4, 0.28);
  }
  function legere(V, tgt, col, n) {           // dégâts périodiques, épines : sans recul
    var c0 = corps(V, tgt, 0.45), F = V.X.F[tgt];
    F.flashT = V.ft; F.flashD = 0.14; F.flashAmp = 0.35;
    lueurs(V, c0.x, c0.y, n || 5, col, V.G.ch * 0.13, -60, 0.5, 1, 6);
  }
  function etatFx(V, k, etat) {
    var G = V.G, c0 = corps(V, k, etat === 'marque' ? 1 : 0.5), col = coulEtat(etat);
    anneau(V, 1, c0.x, c0.y, 6, G.ch * 0.22, 0.45, col, 4, 0, etat === 'marque' ? 1 : 1);
    etincelles(V, c0.x, c0.y, 9, col, 150, 0, 6.283, 0.5);
  }
  function comboFx(V, k, etat, def) {
    var G = V.G, c0 = corps(V, k, 0.55), col = coulEtat(etat), m = def && def.fx && def.fx.conso && def.fx.conso.mult;
    explosion(V, c0.x, c0.y, col, 1.5, 26);
    anneau(V, 1, c0.x, c0.y, 10, G.ch * 0.46, 0.55, col, 6, 0.08);
    secousse(V, 4, 0.25);
    popup(V, k, 'Combo !' + (m ? ' ×' + U.dec(m, 1).replace(/,0$/, '') : ''), 'combo', col);
  }
  function stunFx(V, k) {
    var c0 = corps(V, k, 1.0);
    anneau(V, 1, c0.x, c0.y, 6, V.G.ch * 0.2, 0.4, C.foudre, 4, 0, 0.45);
    etincelles(V, c0.x, c0.y, 8, C.foudre, 170, -Math.PI / 2, 3, 0.45);
  }
  function melee(V, v, e, prevB) {
    var def = v.def, ic = def.icone, coups = (def.fx && def.fx.coups) || 1, c1 = v.mag ? C.magc : '#FFF3CC', c2 = v.mag ? C.mag : C.phys, i, ct = corps(V, v.tgt, 0.55), n, dir = v.att === 'a' ? 1 : -1;
    var X = V.X;
    if (ic === 'dague' || (ic === 'cible' && !v.ranged)) {
      n = Math.min(3, coups);
      for (i = 0; i < n; i++) entaille(V, v.att, v.tgt, { c1: c1, c2: c2, big: false, alt: i % 2, ang: i - (n - 1) / 2, delai: i * 0.08, dur: 0.24 });
      frappe(V, v, e, prevB, 1.1);
    } else if (ic === 'eclair') {
      anneau(V, 1, ct.x, ct.y, 8, V.G.ch * 0.36, 0.4, C.foudre, 6);
      explosion(V, ct.x, ct.y, C.foudre, 1.1, 12);
      frappe(V, v, e, prevB, 1.7);
    } else if (ic === 'marteau') {
      colonne(V, v.tgt, C.or); explosion(V, ct.x, ct.y, C.or, 1.3, 18);
      frappe(V, v, e, prevB, 1.7);
    } else {
      X.alt = !X.alt;
      entaille(V, v.att, v.tgt, { c1: c1, c2: c2, big: true, alt: X.alt, dur: 0.34 });
      if (ic === 'fissure') anneau(V, 1, ct.x, V.G.foot - 3, 6, V.G.ch * 0.36, 0.4, C.clair, 4, 0.05, 0.28);
      frappe(V, v, e, prevB, 1.7);
    }
  }
  function distance(V, v, e, prevB) {
    var st = styleProj(v), ct = corps(V, v.tgt, 0.55), n = Math.min(3, (v.def.fx && v.def.fx.coups) || 1), i;
    if (!st) { foudre(V, v.tgt, C.foudre); frappe(V, v, e, prevB, 1.7); return; }
    explosion(V, ct.x, ct.y, st.col, st.kind === 'arrow' ? 0.8 : 1.2, st.kind === 'arrow' ? 8 : 14);
    for (i = 1; i < n; i++) apres(V, i * 0.1, function () { if (V.X && V.d) etincelles(V, ct.x, ct.y, 6, st.col, 200, 0, 6.283, 0.35); });
    if (v.def.icone === 'eclair' && v.cls === 'archer') explosion(V, ct.x, ct.y, C.feu, 1.5, 18);
    if (st.kind === 'note') anneau(V, 1, ct.x, ct.y, 8, V.G.ch * 0.4, 0.45, st.col, 4, 0.05);
    if (e.deg > 0) frappe(V, v, e, prevB, 1.5);
  }
  function effetComp(V, v, e, prevB) {
    var def = v.def, sk = v.sk, c = v.att, x = v.tgt, G = V.G, c0, st;
    if (sk === 'attaque') { if (v.ranged) distance(V, v, e, prevB); else melee(V, v, e, prevB); }
    else if (sk === 'bonus') colonne(V, c, couleurCast(v));
    else if (sk === 'soin') { /* particules gérées par e.soin */ }
    else if (sk === 'riposte') { c0 = corps(V, c, 0.5); anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.34, 0.5, C.clair, 4, 0, 0.3); disque(V, c0.x, c0.y, G.ch * 0.28, 0.3, C.clair); }
    else if (sk === 'bouclier') { c0 = corps(V, c, 0.5); anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.34, 0.5, C.bleu, 4, 0, 0.3); disque(V, c0.x, c0.y, G.ch * 0.3, 0.3, C.bleu); }
    else if (sk === 'malus') {
      c0 = corps(V, x, 0.5); st = styleProj(v) || { col: C.violet };
      explosion(V, c0.x, c0.y, C.violet, 1.1, 10);
      lueurs(V, c0.x, c0.y, 10, '#6A3A9E', G.ch * 0.14, 40, 1.0, 1, 10);
    } else if (sk === 'pose') { c0 = corps(V, x, 0.55); st = styleProj(v) || { col: C.or }; explosion(V, c0.x, c0.y, st.col, 0.7, 6); }
    if (e.deg > 0 && sk !== 'attaque') frappe(V, v, e, prevB, 1);
  }

  // ---------- bannière du nom de compétence
  function banniere(V, k, def, retard) {
    var d = V.d, b = d && d.ban[k]; if (!b) return;
    if (b.def !== def.id) { b.def = def.id; AG.vider(b.n); b.n.appendChild(AG.competences.embleme(def.id, 24)); b.n.appendChild(el('span', { text: def.nom })); b.w = 0; }
    b.t0 = V.ft - retard; b.dur = 0.7; b.on = true;
    var W = d.W || 390, w = b.n.offsetWidth || 150, c = V.G.cx[k] + (V.X.rm ? 0 : V.X.F[k].px);
    b.n.style.left = (k === 'a' ? cl(c, w / 2 + 4, W / 2 - w / 2 - 2) : cl(c, W / 2 + w / 2 + 2, W - w / 2 - 4)).toFixed(0) + 'px';
  }
  function majBannieres(V) {
    var d = V.d, X = V.X, k, b, u, a, s, y;
    for (k in d.ban) {
      b = d.ban[k]; if (!b.on) continue;
      u = (V.ft - b.t0) / b.dur;
      if (u >= 1) { b.on = false; b.n.style.opacity = '0'; continue; }
      if (u < 0) continue;
      a = u < 0.15 ? u / 0.15 : u > 0.75 ? (1 - u) / 0.25 : 1;
      b.n.style.opacity = a.toFixed(2);
      if (X.rm) b.n.style.transform = 'translateX(-50%)';
      else { s = 0.85 + 0.15 * eo(Math.min(1, u / 0.2)); y = (1 - ease(Math.min(1, u / 0.2))) * 8 - u * 6; b.n.style.transform = 'translate(-50%,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')'; }
    }
  }

  /** Chiffres flottants : la position est choisie pour ne pas recouvrir un chiffre encore visible (essais successifs, sinon le moins gênant). */
  function popup(V, cote, texte, classe, couleur) {
    var d = V.d, X = V.X; if (!d || !X) return;
    var G = V.G, fs = classe === 'crit' ? 50 : classe === 'comp' ? 36 : classe === 'combo' ? 34 : classe === 'vide' || classe === 'esq' || classe === 'bou' ? 26 : 28;
    var ech = classe === 'crit' || classe === 'combo' ? 1.45 : classe === 'comp' ? 1.25 : 1.1, w = (texte.length * fs * 0.58 + 10) * ech, h = fs * 1.2 * ech, base = G.cx[cote] + (X.rm ? 0 : X.F[cote].px), best = null, bestS = 1e9, i, cx, top, s, j, q, ay, ox, oy;
    for (i = 0; i < 9; i++) {
      cx = cl(base + (i === 0 ? (Math.random() - 0.5) * 44 : (Math.random() - 0.5) * (44 + i * 16)), w / 2 + 6, G.W - w / 2 - 6);
      top = G.H * (classe === 'combo' ? 0.34 : 0.27) + Math.random() * G.H * 0.1 + (i > 2 ? (i - 2) * h * 0.55 * (i % 2 ? 1 : -1) : 0);
      s = 0;
      for (j = 0; j < X.vols.length; j++) {
        q = X.vols[j]; if (!q.w || V.ft - q.t0 > 1.1) continue;
        ay = q.top - 52 * Math.min(1, (V.ft - q.t0) / 1.1);
        ox = Math.min(cx + w / 2, q.cx + q.w / 2) - Math.max(cx - w / 2, q.cx - q.w / 2); oy = Math.min(top + h, ay + q.h) - Math.max(top, ay);
        if (ox > 0 && oy > 0) s += ox * oy;
      }
      if (s < bestS) { bestS = s; best = { cx: cx, top: top }; if (s === 0) break; }
    }
    cx = best.cx; top = best.top;
    var p = el('span', { class: 'cb-vol ' + (classe || ''), text: texte, style: 'left:' + cx.toFixed(0) + 'px;top:' + top.toFixed(0) + 'px;animation-duration:' + (1.2 / V.vitesse).toFixed(2) + 's' + (couleur ? ';color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.65),0 0 16px ' + couleur + ',0 0 6px ' + couleur : '') });
    d.vols.appendChild(p);
    var pw = p.offsetWidth || w, mg = pw / 2 * (classe === 'crit' || classe === 'combo' ? 1.6 : 1.15) + 6; cx = cl(cx, mg, G.W - mg); p.style.left = cx.toFixed(0) + 'px';
    X.vols.push({ n: p, fin: V.ft + 1.25, t0: V.ft, cx: cx, top: top, w: Math.max(w, pw), h: h });
    while (d.vols.childNodes.length > 12) d.vols.removeChild(d.vols.firstChild);
  }

  // ---------- suivi d'état (toujours appliqué, même en lecture silencieuse)
  function suivre(V, e, silencieux, v) {
    var c = e.src, x = autre(c), S = V.S, X = V.X, def = v && v.def, txt = e.txt || '', m, mec = V.o[c] && V.o[c].mecanique, i;
    if (e.type === 'competence') {
      if (def && def.fx) {
        if (def.fx.bonus) {
          S[c].buffs = S[c].buffs.filter(function (b) { return b.fin > e.t && b.id !== def.id; });
          S[c].buffs.push({ id: def.id, col: def.icone === 'ombre' ? C.violet : C.or, t0: e.t, fin: e.t + (def.fx.bonus.duree || 5) });
        }
        if (def.fx.malus) S[x].malus = { t0: e.t, fin: e.t + (def.fx.malus.duree || 5) };
        if (def.fx.silence) S[x].malus = { t0: e.t, fin: e.t + def.fx.silence };
        if ((def.fx.riposte || def.fx.critPret) && !def.fx.bonus) {
          S[c].buffs = S[c].buffs.filter(function (b) { return b.fin > e.t && b.id !== def.id; });
          S[c].buffs.push({ id: def.id, col: def.fx.riposte ? C.clair : C.or, t0: e.t, fin: e.t + (def.fx.riposte ? def.fx.riposte.duree : def.fx.critPret.duree) });
        }
      }
      if (e.etourdit > 0) S[x].stun = Math.max(S[x].stun, e.t + e.etourdit);
      if (e.incantee) S[c].cast = null;
    } else if (e.type === 'mecanique') {
      if (/entre en rage/.test(txt)) S[c].rage = true;
      else if (/lève son bouclier/.test(txt)) S[c].garde = true;
      else if (/baisse son bouclier|se remet en garde/.test(txt)) S[c].garde = false;
      else if (/arme un coup terrible/.test(txt)) S[c].cast = { k: 'charge', t0: e.t, dur: (mec && mec.preparation > 0) ? mec.preparation : 1.5 };
      else if (/incante/.test(txt) && e.incant > 0) S[c].cast = { k: 'soin', t0: e.t, dur: e.incant };
      else if (/prépare un soin/.test(txt)) S[c].cast = { k: 'soin', t0: e.t, dur: (mec && mec.incantation > 0) ? mec.incantation : 2.5 };
      else if (/abat son coup|brisé net|interrompu/.test(txt)) S[c].cast = null;
      else if (/impose le silence/.test(txt)) { m = /pendant ([\d,]+)/.exec(txt); S[x].malus = { t0: e.t, fin: e.t + (m ? parseFloat(m[1].replace(',', '.')) : 3) }; }
      else if (/se purifie/.test(txt)) { for (i in V.etats[c]) V.etats[c][i] = false; }
    } else if (e.type === 'soin' && /achève son soin/.test(txt)) S[c].cast = null;
    else if (e.type === 'ko') S[c].cast = null;
    if (X && e.etat && e.type !== 'fin_etat') X.since[x][e.etat] = silencieux ? -9 : V.ft;
  }

  function appliquer(V, e, silencieux, i) {
    var c = e.src, cible = autre(c), d = V.d, X = V.X, v = V.vis[i], prevB = { a: V.bouclier.a, b: V.bouclier.b }, txt = e.txt || '';
    if (e.pv) { V.pv.a = e.pv.a; V.pv.b = e.pv.b; }
    if (e.bouclier) { V.bouclier.a = e.bouclier.a; V.bouclier.b = e.bouclier.b; }
    if (e.mana) { V.mana.a = e.mana.a; V.mana.b = e.mana.b; }
    // états posés sur la cible
    if (e.type === 'fin_etat') { if (e.etat) V.etats[cible][e.etat] = false; }
    else {
      if (e.consomme) V.etats[cible][e.consomme] = false;
      if (e.etat) V.etats[cible][e.etat] = true;
    }
    suivre(V, e, silencieux, v);
    if (txt) { V.journal.push(e); if (V.journal.length > 400) V.journal.shift(); }
    if (silencieux || !d || !X) return;
    var frap = e.deg > 0, fx = !X.rm, retard = V.t - e.t, G = V.G, c0, amp;
    // ---- effets dessinés
    if (fx) {
      switch (v.kind) {
        case 'base':
          if (v.cls === 'archer') { c0 = corps(V, v.tgt, 0.55); explosion(V, c0.x, c0.y, C.phys, 0.6, 6); frappe(V, v, e, prevB, 1); }
          else {
            X.alt = !X.alt;
            entaille(V, v.att, v.tgt, { c1: v.mag ? C.magc : '#FFF3CC', c2: v.mag ? C.mag : C.phys, big: false, alt: X.alt, dur: 0.28 });
            frappe(V, v, e, prevB, 1);
          }
          break;
        case 'comp': effetComp(V, v, e, prevB); break;
        case 'miss':
          pas(V, c, c === 'a' ? -1 : 1);
          if (!v.def || !v.ranged) { X.alt = !X.alt; entaille(V, v.att, c, { c1: v.mag ? C.magc : '#FFF3CC', c2: v.mag ? C.mag : C.phys, big: !!v.def, alt: X.alt, dur: 0.28 }); }
          break;
        case 'coup':
          X.alt = !X.alt; entaille(V, c, cible, { c1: '#FFD2B0', c2: C.rouge, big: true, alt: X.alt, dur: 0.36 });
          anneau(V, 1, corps(V, c, 0).x, G.foot - 3, 8, G.ch * 0.4, 0.4, C.rouge, 5, 0, 0.28);
          frappe(V, v, e, prevB, 2);
          break;
        case 'riposte':
          X.alt = !X.alt; entaille(V, c, cible, { c1: '#FFF3CC', c2: C.phys, big: false, alt: X.alt, dur: 0.26 }); frappe(V, v, e, prevB, 1);
          break;
        case 'epines': legere(V, cible, '#E0707A', 6); break;
        case 'etat': if (frap) legere(V, cible, C.feu, 6); break;
        case 'meca': mecaFx(V, e, c, cible); break;
        case 'soin':
          amp = e.soin ? cl(e.soin / (V.res[c].pvMax || 1) * 4, 0, 1) : 0.3;
          soinFx(V, c, amp);
          if (/achève son soin/.test(txt)) { c0 = corps(V, c, 1.0); anneau(V, 1, c0.x, c0.y, 6, G.ch * 0.3, 0.4, C.vert, 4, 0, 0.4); }
          if (/Second souffle/.test(txt)) { c0 = corps(V, c, 0.5); explosion(V, c0.x, c0.y, C.or, 1.2, 14); }
          break;
        case 'bouclier':
          if (/se brise/.test(txt)) eclatsBouclier(V, c);
          else if (/commence avec/.test(txt)) { c0 = corps(V, c, 0.5); anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.3, 0.5, C.bleu, 4, 0, 0.3); }
          break;
      }
      if ((v.kind === 'comp' || v.kind === 'base') && e.soin > 0 && v.sk !== 'soin') soinFx(V, c, 0.15);
      if (v.kind === 'comp' && v.sk === 'soin' && e.soin > 0) soinFx(V, c, cl(e.soin / (V.res[c].pvMax || 1) * 4, 0.3, 1));
      if (e.etat && e.type !== 'fin_etat') etatFx(V, cible, e.etat);
      if (e.consomme) comboFx(V, cible, e.consomme, v.def);
      else if (v.kind === 'comp' && v.def && v.def.consomme) popup(V, cible, 'À vide', 'vide');
      if (e.etourdit > 0) stunFx(V, cible);
      mecanismesFx(V, e, v, c, cible);
    } else {
      if (e.consomme) popup(V, cible, 'Combo !', 'combo', coulEtat(e.consomme));
    }
    // ---- chiffres et son
    if (frap) {
      popup(V, cible, '−' + U.fmt(e.deg), (e.crit ? 'crit' : e.type === 'competence' ? 'comp' : ''));
      var n = performance.now();
      if (n - V.dernierSon > 140) { V.dernierSon = n; AG.son.jouer('coup'); }
    }
    if (e.type === 'esquive') popup(V, c, 'Esquive', 'esq');
    if (e.soin > 0) popup(V, c, '+' + U.fmt(e.soin), 'soin');
    if (e.type === 'competence' && !frap && txt && /bouclier de/.test(txt)) popup(V, c, 'Bouclier', 'bou');
    if (e.type === 'mecanique' && /entre en rage/.test(txt)) popup(V, c, 'Rage !', 'combo', C.rouge);
  }

  /** Effets des mécanismes ajoutés avec les compétences 7 à 12 : prolongation, cumul, fenêtre, vol de mana, silence, purification, sacrifice, riposte préparée. */
  function mecanismesFx(V, e, v, c, cible) {
    var G = V.G, c0, c1, col;
    if (e.type === 'competence') {
      if (e.prolonge) { c1 = corps(V, cible, 0.55); col = coulEtat(e.prolonge); anneau(V, 1, c1.x, c1.y, 10, G.ch * 0.4, 0.5, col, 5, 0, 1); lueurs(V, c1.x, c1.y, 8, col, G.ch * 0.15, -50, 0.8, 1, 8); popup(V, cible, 'Prolongé', 'combo', col); }
      if (e.pile > 0) popup(V, c, 'Cumul ×' + e.pile, 'combo', C.or);
      if (e.fenetre) { c1 = corps(V, cible, 0.9); anneau(V, 1, c1.x, c1.y, 8, G.ch * 0.34, 0.45, C.foudre, 5, 0, 1); popup(V, c, 'Fenêtre !', 'combo', C.foudre); }
      if (e.vole > 0) {
        c0 = corps(V, c, 0.6); c1 = corps(V, cible, 0.6);
        projectile(V, c1, c0, { kind: 'orb', col: C.mag, delai: 0, dur: 0.35 });
        lueurs(V, c1.x, c1.y, 8, C.mag, G.ch * 0.12, -40, 0.6, 1, 7); popup(V, c, '+' + e.vole + ' mana', 'bou');
      }
      if (e.silence > 0) { c1 = corps(V, cible, 0.6); anneau(V, 1, c1.x, c1.y, 8, G.ch * 0.42, 0.55, C.violet, 5); disque(V, c1.x, c1.y, G.ch * 0.26, 0.4, C.violet); popup(V, cible, 'Silence', 'combo', C.violet); }
      if (e.purge != null) { c0 = corps(V, c, 0.5); anneau(V, 1, c0.x, c0.y, 8, G.ch * 0.42, 0.5, C.clair, 4); lueurs(V, c0.x, c0.y, 12, C.clair, G.ch * 0.15, -70, 0.8, 1, 6); if (e.purge > 0) popup(V, c, 'Purifié', 'bou'); }
      if (e.sacrifice > 0) { legere(V, c, C.rouge, 8); popup(V, c, '−' + U.fmt(e.sacrifice), 'esq'); }
      if (e.incantee) { c1 = corps(V, cible, 0.55); anneau(V, 1, c1.x, G.foot - 3, 6, G.ch * 0.4, 0.45, C.clair, 4, 0, 0.28); secousse(V, 3, 0.25); }
    } else if (e.type === 'mecanique') {
      if (e.amplifie) { c1 = corps(V, cible, 0.6); explosion(V, c1.x, c1.y, C.or, 1.6, 24); anneau(V, 1, c1.x, c1.y, 10, G.ch * 0.5, 0.5, C.or, 6, 0.05); popup(V, c, 'Critique ×' + U.dec(e.amplifie, 1).replace(/,0$/, ''), 'combo', C.or); }
      if (e.renvoi) { c0 = corps(V, c, 0.6); anneau(V, 1, c0.x, c0.y, 8, G.ch * 0.4, 0.4, C.clair, 5); popup(V, c, 'Renvoyé !', 'combo', C.clair); }
    }
  }
  function mecaFx(V, e, c, cible) {
    var G = V.G, txt = e.txt || '', c0 = corps(V, c, 0.5), c1, dc, cc;
    if (/incante/.test(txt) && e.incant > 0) {
      dc = defComp(e.comp); cc = dc ? (dc.icone === 'flamme' ? C.feu : dc.icone === 'givre' ? C.givre : dc.icone === 'coeur' ? C.vert : C.mag) : C.mag;
      rassembler(V, c, cc, Math.min(1.2, e.incant * 0.6), 0); anneau(V, 0, c0.x, G.foot - 2, 6, G.ch * 0.34, Math.max(0.6, e.incant * 0.9), cc, 3, 0, 0.28);
      if (dc) banniere(V, c, dc, 0);
      return;
    }
    if (/entre en rage/.test(txt)) { explosion(V, c0.x, c0.y, C.rouge, 1.5, 22); anneau(V, 1, c0.x, G.foot - 2, 8, G.ch * 0.5, 0.6, C.rouge, 6, 0, 0.3); secousse(V, 5, 0.4); }
    else if (/arme un coup terrible/.test(txt)) { anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.36, 0.5, C.rouge, 4, 0, 0.28); }
    else if (/brisé net/.test(txt)) { casseur(V, c, C.rouge, true); }
    else if (/interrompu/.test(txt)) { casseur(V, c, C.vert, false); }
    else if (/lève son bouclier/.test(txt)) { anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.34, 0.5, C.bleu, 4, 0, 0.3); }
    else if (/baisse sa garde/.test(txt)) { anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.3, 0.45, C.feu, 3, 0, 0.3); }
    else if (/impose le silence/.test(txt)) { c1 = corps(V, cible, 0.6); anneau(V, 1, c1.x, c1.y, 8, G.ch * 0.42, 0.55, C.violet, 5); disque(V, c1.x, c1.y, G.ch * 0.3, 0.4, C.violet); }
    else if (/se purifie/.test(txt)) { anneau(V, 1, c0.x, c0.y, 8, G.ch * 0.42, 0.5, C.clair, 4); lueurs(V, c0.x, c0.y, 12, C.clair, G.ch * 0.15, -70, 0.8, 1, 6); }
    else if (/fureur/.test(txt)) { anneau(V, 1, c0.x, G.foot - 2, 6, G.ch * 0.3, 0.45, C.rouge, 3, 0, 0.3); }
  }
  function casseur(V, k, col, cercle) {
    var G = V.G, c0 = cercle ? corps(V, k, 0) : corps(V, k, 1.08), i, a;
    for (i = 0; i < 14; i++) {
      a = rnd(0, 6.283);
      part(V.X, { x: c0.x + rnd(-30, 30) * (cercle ? 1.4 : 1), y: c0.y + (cercle ? rnd(-6, 6) : rnd(-4, 4)), vx: Math.cos(a) * rnd(60, 190), vy: -rnd(40, 170), ay: 480, age: 0, life: rnd(0.5, 0.9), s0: rnd(4, 8), s1: 2, col: col, type: 't', rot: rnd(0, 6), vr: rnd(-12, 12), lay: 1 });
    }
    anneau(V, 1, c0.x, c0.y, 6, G.ch * 0.3, 0.35, '#FFFFFF', 3, 0, cercle ? 0.3 : 1);
  }

  // ---------- fin de combat
  function debutFin(V) {
    if (V.finFx) return; V.finFx = true;
    var X = V.X, d = V.d, G = V.G, gagnant = V.res.vainqueur, perdant = autre(gagnant), c0;
    if (!d || !X) return;
    X.F[perdant].ko = V.ft;
    if (d.scene) d.scene.classList.toggle('def', gagnant === 'b');
    if (X.rm) return;
    saut(V, gagnant, 0.4, G.ch * 0.16); saut(V, gagnant, 1.05, G.ch * 0.1);
    c0 = corps(V, gagnant, 0.5);
    if (gagnant === 'a') lueurs(V, c0.x, G.foot - G.ch * 0.2, 26, C.or, G.ch * 0.2, -150, 1.2, 1, 8);
    apres(V, 0.75, function () { var p = corps(V, perdant, 0); if (V.X && V.d) { lueurs(V, p.x, G.foot - 6, 8, '#B8AFA0', G.ch * 0.3, -25, 0.8, 1, 10); } });
  }
  function pluie(V) {
    var d = V.d; if (!d || !V.X || V.X.rm || V.res.vainqueur !== 'a' || d.pluie) return;
    var cv = el('canvas', { class: 'cb-pluie', 'aria-hidden': 'true' }), W = d.corps.clientWidth || 390, H = d.corps.clientHeight || 700, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    d.corps.appendChild(cv); d.pluie = cv;
    var c = cv.getContext('2d'), ps = [], i, t0 = performance.now(), last = t0, teintes = ['#FFD469', '#FFF0B8', '#F0B43C', '#FFE08A'];
    for (i = 0; i < 70; i++) ps.push({ x: rnd(0, W), y: rnd(-H * 0.7, -10), vy: rnd(130, 280), vx: rnd(-24, 24), s: rnd(3, 7), rot: rnd(0, 6), vr: rnd(-6, 6), ph: rnd(0, 6), q: i % 3 === 0, col: teintes[i % 4] });
    function f(now) {
      V.rafP = 0; if (!V.d || V.d.pluie !== cv) return;
      var dt = Math.min(0.05, (now - last) / 1000), vivant = 0, k, p; last = now;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      for (k = 0; k < ps.length; k++) {
        p = ps[k]; p.y += p.vy * dt; p.x += (p.vx + Math.sin(now / 300 + p.ph) * 22) * dt; p.rot += p.vr * dt;
        if (p.y > H + 12) continue;
        vivant++; if (p.y < -8) continue;
        c.fillStyle = p.col; c.globalAlpha = 0.9;
        if (p.q) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); c.restore(); }
        else { etoilePath(c, p.x, p.y, p.s, p.s * 0.45, p.rot); c.fill(); }
      }
      c.globalAlpha = 1;
      if (vivant && now - t0 < 4200) V.rafP = requestAnimationFrame(f);
      else if (cv.parentNode) { cv.parentNode.removeChild(cv); V.d.pluie = null; }
    }
    V.rafP = requestAnimationFrame(f);
  }

  // =====================================================================
  //  Image par image
  // =====================================================================
  function mesurer(V) {
    var d = V.d, W = d.scene.clientWidth || 390, H = d.scene.clientHeight || 300, ch = H * 0.82;
    V.G = { W: W, H: H, ch: ch, foot: H * 0.97, cx: { a: W * 0.27, b: W * 0.73 } };
    if (d.cB) {
      var dpr = Math.min(window.devicePixelRatio || 1, V.q || 1.5), pw = Math.round(W * dpr), ph = Math.round(H * dpr);
      d.dpr = dpr;
      if (d.cB.width !== pw || d.cB.height !== ph) { d.cB.width = d.cF.width = pw; d.cB.height = d.cF.height = ph; }
    }
  }

  function poussiere(V, k) {
    var c0 = corps(V, k, 0), G = V.G;
    lueurs(V, c0.x, G.foot - 4, 8, '#BFB29A', G.ch * 0.2, -26, 0.7, 1, 11);
  }

  function pose(V, k, dt, statique) {
    var X = V.X, d = V.d, F = X.F[k], ft = V.ft, S = V.S[k], G = V.G, dir = k === 'a' ? 1 : -1, o = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }, i, q, p, u, e, D, st, sc, fa, lift, E, a1, a2, t1, t2, w, tr;
    var br = Math.sin(ft * 6.2832 / 3.4 + (k === 'a' ? 0 : Math.PI));
    o.sy *= 1 + 0.014 * br; o.sx *= 1 - 0.005 * br;
    if (V.intro < V.introMax) {
      u = cl((V.intro - 0.05) / 0.7, 0, 1);
      o.x -= dir * Math.pow(1 - u, 3) * G.W * 0.62; o.y -= 7 * Math.abs(Math.sin(u * 7 * Math.PI)) * (1 - u);
      if (u >= 1 && !F.arrive) { F.arrive = true; poussiere(V, k); }
    } else F.arrive = true;
    for (i = X.tw.length - 1; i >= 0; i--) {
      q = X.tw[i]; if (q.k !== k) continue;
      p = (ft - q.t0) / q.dur;
      if (p >= 1) { X.tw.splice(i, 1); continue; }
      if (p > 0) q.f(p, o);
    }
    st = S.stun > V.t ? 1 : 0; F.stunK += (st - F.stunK) * (statique ? 1 : Math.min(1, dt * 10));
    if (F.stunK > 0.01) { o.r -= dir * 9 * F.stunK + Math.sin(ft * 5) * 1.5 * F.stunK; o.y += 3 * F.stunK; o.x -= dir * 5 * F.stunK; }
    F.rageK += ((S.rage ? 1 : 0) - F.rageK) * (statique ? 1 : Math.min(1, dt * 3));
    if (F.rageK > 0.01) { o.sx *= 1 + 0.07 * F.rageK; o.sy *= 1 + 0.07 * F.rageK; }
    F.koP = 0;
    if (F.ko != null) {
      D = 1.05; p = cl((ft - F.ko) / D, 0, 1); F.koP = p;
      if (!F.koOn) { F.koOn = true; d.mv[k].style.transformOrigin = '50% 55%'; d.mv[k].classList.add('ko'); }
      if (p < 0.3) { w = p / 0.3; o.x += Math.sin(w * Math.PI * 3) * 7; o.r += Math.sin(w * Math.PI * 3) * 4 - dir * 4 * w; }
      else {
        u = (p - 0.3) / 0.7; e = u * u; sc = 1 - 0.28 * e;
        E = 0.62 * G.ch * 0.72; w = Math.max(0, E + 14 - (k === 'a' ? G.cx.a : G.W - G.cx.b));
        o.r += -dir * (4 + 80 * e); o.sx *= sc; o.sy *= sc; o.y += G.ch * 0.27 * e; o.x += dir * w * e;
        if (u > 0.88) o.y -= 4 * Math.sin((u - 0.88) / 0.12 * Math.PI);
      }
    }
    tr = 'translate3d(' + o.x.toFixed(1) + 'px,' + o.y.toFixed(1) + 'px,0) rotate(' + o.r.toFixed(2) + 'deg) scale(' + o.sx.toFixed(4) + ',' + o.sy.toFixed(4) + ')';
    if (F.c.tr !== tr) { F.c.tr = tr; d.mv[k].style.transform = tr; }
    F.px = o.x; F.py = o.y;
    // ombre portée : reste au sol, se resserre quand le personnage décolle
    lift = Math.max(0, -o.y) / G.ch; sc = (1 - lift * 1.1) * (1 + 0.55 * F.koP);
    tr = 'translateX(' + o.x.toFixed(1) + 'px) scaleX(' + sc.toFixed(3) + ')';
    if (F.c.om !== tr) { F.c.om = tr; d.ombre[k].style.transform = tr; }
    // clignotement blanc, teintes d'état, image fantôme
    fa = F.flashT >= 0 ? Math.pow(cl(1 - (ft - F.flashT) / F.flashD, 0, 1), 1.5) * F.flashAmp : 0;
    fa = Math.round(fa * 50) / 50; if (F.c.fl !== fa) { F.c.fl = fa; d.sil[k].w.style.opacity = fa; }
    E = V.etats[k]; t1 = null; a1 = 0; t2 = null; a2 = 0;
    if (E.gele) { t1 = 'ice'; a1 = 0.26; } else if (E.enflamme) { t1 = 'fire'; a1 = 0.16 + 0.1 * Math.sin(ft * 13); }
    if (S.rage) { t2 = 'red'; a2 = 0.15 + 0.1 * Math.sin(ft * 5); } else if (S.malus && S.malus.fin > V.t) { t2 = 'vio'; a2 = 0.3; }
    if (F.tinte.t1 !== t1) { F.tinte.t1 = t1; if (t1) d.sil[k].t1.style.filter = 'url(#cbf-' + t1 + ')'; }
    if (F.tinte.t2 !== t2) { F.tinte.t2 = t2; if (t2) d.sil[k].t2.style.filter = 'url(#cbf-' + t2 + ')'; }
    a1 = t1 ? Math.round(a1 * 50) / 50 : 0; a2 = t2 ? Math.round(a2 * 50) / 50 : 0;
    if (F.c.a1 !== a1) { F.c.a1 = a1; d.sil[k].t1.style.opacity = a1; }
    if (F.c.a2 !== a2) { F.c.a2 = a2; d.sil[k].t2.style.opacity = a2; }
    p = (ft - F.ghT) / 0.4; a1 = p >= 0 && p < 1 ? Math.round((1 - p) * 0.55 * 50) / 50 : 0;
    if (F.c.gh !== a1) { F.c.gh = a1; d.gh[k].style.opacity = a1; }
  }

  function barres(V, dt, statique) {
    var d = V.d, X = V.X, ft = V.ft, k, F, pct, bs, sh, ts, s;
    for (k in X.F) {
      F = X.F[k]; pct = cl(V.pv[k] / (V.res[k].pvMax || 1), 0, 1) * 100;
      if (F.lastPv < 0) { F.lastPv = pct; F.tr = pct; }
      if (pct < F.lastPv - 0.05) { F.trT = ft; F.bs = ft + 0.28; }
      F.lastPv = pct;
      if (pct > F.tr) F.tr = pct;
      else if (statique) F.tr = pct;
      else if (ft - F.trT > 0.35) { F.tr += (pct - F.tr) * Math.min(1, dt * 4.5); if (F.tr - pct < 0.15) F.tr = pct; }
      s = 'scaleX(' + (F.tr / 100).toFixed(3) + ')';
      if (F.c.tr2 !== s) { F.c.tr2 = s; d.trace[k].style.transform = s; }
      bs = F.bs - ft; sh = bs > 0 && !statique ? Math.sin(ft * 95) * 3 * (bs / 0.28) : 0;
      ts = sh ? 'translateX(' + sh.toFixed(1) + 'px)' : '';
      if (F.c.sh !== ts) { F.c.sh = ts; d.pvw[k].style.transform = ts; }
    }
  }

  function majAmbiance(V, dt) { var l = V.X.amb, i; for (i = 0; i < l.length; i++) AG.decors.avancer(l[i], dt, V.ft); }

  function dessDome(c, V, k) {
    var X = V.X, G = V.G, dm = X.dome[k], ft = V.ft, F = X.F[k], a, s, u, rx, ry, g, cx, cy, i, r, p, ang = k === 'a' ? 0 : Math.PI;
    if (dm.on) { u = cl((ft - dm.since) / 0.28, 0, 1); a = u; s = 0.82 + 0.18 * eob(u); }
    else { if (ft - dm.off > 0.25) { dm.rip.length = 0; return; } a = 1 - (ft - dm.off) / 0.25; s = 1; }
    cx = G.cx[k] + F.px; cy = G.foot - 0.5 * G.ch + F.py; rx = 0.28 * G.ch * s; ry = 0.52 * G.ch * s;
    c.save(); c.globalCompositeOperation = 'source-over'; c.translate(cx, cy); c.scale(1, ry / rx);
    g = c.createRadialGradient(0, -rx * 0.25, rx * 0.1, 0, 0, rx);
    g.addColorStop(0, 'rgba(130,185,255,' + (0.05 * a).toFixed(3) + ')'); g.addColorStop(0.75, 'rgba(110,170,255,' + (0.17 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(160,210,255,' + (0.42 * a).toFixed(3) + ')');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.2832); c.fill();
    c.strokeStyle = rgba('#AAD7FF', 0.85 * a); c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = rgba('#FFFFFF', 0.5 * a); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, rx * 0.88, -2.5, -1.7); c.stroke();
    c.globalCompositeOperation = 'lighter';
    for (i = dm.rip.length - 1; i >= 0; i--) {
      r = dm.rip[i]; p = (ft - r.t0) / 0.4;
      if (p >= 1) { dm.rip.splice(i, 1); continue; }
      if (p < 0) continue;
      c.strokeStyle = rgba('#FFFFFF', (1 - p) * 0.95); c.lineWidth = 6 * (1 - p) + 1;
      c.beginPath(); c.arc(0, 0, rx * (1 + 0.05 * p), ang - 0.7 - 0.5 * p, ang + 0.7 + 0.5 * p); c.stroke();
      g = c.createRadialGradient(Math.cos(ang) * rx, Math.sin(ang) * rx, 0, Math.cos(ang) * rx, Math.sin(ang) * rx, rx * 0.7);
      g.addColorStop(0, 'rgba(190,225,255,' + ((1 - p) * 0.55).toFixed(3) + ')'); g.addColorStop(1, 'rgba(190,225,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.2832); c.fill();
    }
    c.restore();
  }

  function dessinerArriere(c, V) {
    var X = V.X, G = V.G, ft = V.ft, i, a, k, F, S, b, g, cx, w, h, al, cast, p, j, ang;
    X.lueur = X.lueur || function (h) { return glow(X, h); };
    for (i = 0; i < X.amb.length; i++) AG.decors.dessiner(c, X.amb[i], G.W, G.H, ft, X.lueur);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1;
    for (k in X.F) {
      F = X.F[k]; S = V.S[k]; cx = G.cx[k] + F.px;
      for (i = 0; i < S.buffs.length; i++) {
        b = S.buffs[i]; if (b.fin <= V.t || b.t0 > V.t + 0.01) continue;
        al = Math.min(1, (V.t - b.t0) / 0.3, (b.fin - V.t) / 0.3) * (0.32 + 0.1 * Math.sin(ft * 4));
        w = G.ch * 0.85; h = G.ch * 1.3; c.globalAlpha = Math.max(0, al); c.drawImage(glow(X, b.col), cx - w / 2, G.foot - G.ch * 0.55 - h / 2, w, h);
      }
      if (F.rageK > 0.02) { w = G.ch * 0.95; h = G.ch * 1.35; c.globalAlpha = F.rageK * (0.4 + 0.25 * Math.sin(ft * 7)); c.drawImage(glow(X, C.rouge), cx - w / 2, G.foot - G.ch * 0.55 - h / 2, w, h); }
      if (V.etats[k].gele) { c.globalAlpha = 0.5; c.drawImage(glow(X, C.givre), cx - G.ch * 0.3, G.foot - G.ch * 0.05, G.ch * 0.6, G.ch * 0.1); }
      c.globalAlpha = 1;
      cast = S.cast;
      if (cast && cast.k === 'charge') {                       // cercle d'incantation au sol qui se remplit
        p = cl((V.t - cast.t0) / cast.dur, 0, 1); var rx = G.ch * 0.3, ry = G.ch * 0.085, cy = G.foot - 2;
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = rgba(C.rouge, 0.1 + 0.28 * p); c.beginPath(); c.ellipse(cx, cy, rx * p, ry * p, 0, 0, 6.2832); c.fill();
        c.strokeStyle = rgba('#4A0A06', 0.7); c.lineWidth = 7; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = rgba('#FF7A5A', 0.55); c.lineWidth = 2.5; c.stroke();
        c.strokeStyle = rgba('#FFE0B0', 0.95); c.lineWidth = 5; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + 6.2832 * p); c.stroke();
        c.strokeStyle = rgba('#FF9A70', 0.8); c.lineWidth = 2;
        for (j = 0; j < 8; j++) { ang = ft * 1.4 + j * Math.PI / 4; c.beginPath(); c.moveTo(cx + Math.cos(ang) * rx * 0.72, cy + Math.sin(ang) * ry * 0.72); c.lineTo(cx + Math.cos(ang) * rx * 0.9, cy + Math.sin(ang) * ry * 0.9); c.stroke(); }
        c.globalCompositeOperation = 'lighter';
      }
    }
    c.globalCompositeOperation = 'source-over';
  }

  function dessinerAvant(c, V) {
    var X = V.X, G = V.G, ft = V.ft, k, F, S, E, cx, topY, i, j, p, w, al, a, x, y, L, pts, dir;
    for (k in X.F) {
      F = X.F[k]; S = V.S[k]; E = V.etats[k]; cx = G.cx[k] + F.px; topY = G.foot - G.ch + F.py;
      if (F.ko != null && F.koP > 0.3) continue;
      // voile sombre du malus
      if (S.malus && S.malus.fin > V.t) {
        al = Math.min(1, (V.t - S.malus.t0) / 0.3, (S.malus.fin - V.t) / 0.4) * (0.3 + 0.08 * Math.sin(ft * 3));
        var g = c.createRadialGradient(cx, G.foot - G.ch * 0.5 + F.py, G.ch * 0.05, cx, G.foot - G.ch * 0.5 + F.py, G.ch * 0.42);
        g.addColorStop(0, 'rgba(60,20,100,' + (al * 0.7).toFixed(3) + ')'); g.addColorStop(1, 'rgba(40,10,70,0)');
        c.fillStyle = g; c.fillRect(cx - G.ch * 0.45, G.foot - G.ch * 0.95 + F.py, G.ch * 0.9, G.ch * 0.9);
      }
      if (E.gele) {                                              // cristaux de givre au sol
        p = Math.min(1, (ft - (X.since[k].gele || 0)) / 0.3); c.fillStyle = rgba('#BFEAFF', 0.8 * p); c.strokeStyle = rgba('#FFFFFF', 0.9 * p); c.lineWidth = 1;
        for (j = 0; j < 6; j++) { x = cx + (j - 2.5) * G.ch * 0.075; L = G.ch * (0.06 + 0.05 * ((j * 7) % 3)) * p; c.beginPath(); c.moveTo(x - 6, G.foot - 3); c.lineTo(x, G.foot - 3 - L); c.lineTo(x + 6, G.foot - 3); c.closePath(); c.fill(); c.stroke(); }
      }
      if (E.brise) {                                             // fissures sur le torse
        p = Math.min(1, (ft - (X.since[k].brise || 0)) / 0.25); pts = X.cr[k];
        c.lineJoin = 'round'; c.lineCap = 'round';
        for (i = 0; i < pts.length; i++) {
          c.beginPath(); for (j = 0; j < pts[i].length; j++) { x = cx + pts[i][j][0] * G.ch; y = G.foot - pts[i][j][1] * G.ch + F.py; if (j) c.lineTo(x, y); else c.moveTo(x, y); }
          c.strokeStyle = rgba('#15100A', 0.8 * p); c.lineWidth = 4; c.stroke(); c.strokeStyle = rgba('#EDE6D8', 0.95 * p); c.lineWidth = 1.6; c.stroke();
        }
      }
      if (E.marque) {                                            // cible dorée au-dessus de la tête
        p = Math.min(1, (ft - (X.since[k].marque || 0)) / 0.25); w = 13 + 6 * (1 - eo(p)); y = topY - 8 + 2 * Math.sin(ft * 3);
        c.strokeStyle = rgba(coulEtat('marque'), 0.95 * p); c.lineWidth = 2.5; c.beginPath(); c.arc(cx, y, w, 0, 6.2832); c.stroke(); c.beginPath(); c.arc(cx, y, w * 0.45, 0, 6.2832); c.stroke();
        for (j = 0; j < 4; j++) { a = ft * 1.6 + j * Math.PI / 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * (w - 5), y + Math.sin(a) * (w - 5)); c.lineTo(cx + Math.cos(a) * (w + 6), y + Math.sin(a) * (w + 6)); c.stroke(); }
      }
      if (S.stun > V.t && !(F.ko != null)) {                     // étoiles qui tournent
        y = topY + 4; c.fillStyle = rgba('#FFE680', 0.95); c.strokeStyle = rgba('#8A5A0F', 0.9); c.lineWidth = 1;
        for (j = 0; j < 3; j++) { a = ft * 4 + j * 2.0944; x = cx + Math.cos(a) * 34; etoilePath(c, x, y + Math.sin(a) * 9, 7 + 2 * Math.sin(a), 3, ft * 3 + j); c.fill(); c.stroke(); }
      }
      if (S.cast && S.cast.k === 'soin') {                        // barre d'incantation au-dessus de la tête
        p = cl((V.t - S.cast.t0) / S.cast.dur, 0, 1); w = 84; y = Math.max(34, topY - 14);
        c.fillStyle = 'rgba(10,8,14,.85)'; c.fillRect(cx - w / 2 - 2, y - 2, w + 4, 13);
        c.fillStyle = rgba(C.vert, 0.95); c.fillRect(cx - w / 2, y, w * p, 9);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(cx - w / 2, y, w * p, 3);
        c.strokeStyle = rgba('#F6E8C8', 0.9); c.lineWidth = 1.5; c.strokeRect(cx - w / 2 - 2, y - 2, w + 4, 13);
      }
    }
    c.globalCompositeOperation = 'lighter';
    for (i = 0; i < X.fxs.length; i++) {
      L = X.fxs[i]; if (L.lay !== 1) continue;
      p = (ft - L.t0) / L.dur; if (p < 0 || p >= 1) continue;
      c.save(); L.f(c, p, X); c.restore(); c.globalCompositeOperation = 'lighter';
    }
    dessDome(c, V, 'a'); dessDome(c, V, 'b');
    c.globalCompositeOperation = 'lighter';
    for (i = 0; i < X.parts.length; i++) {
      L = X.parts[i]; p = L.age / L.life; w = L.s0 + (L.s1 - L.s0) * p; al = (L.a == null ? 1 : L.a) * (1 - p);
      if (L.type === 'g') { c.globalAlpha = al; c.drawImage(glow(X, L.col), L.x - w, L.y - w, 2 * w, 2 * w); }
      else if (L.type === 's') { c.globalAlpha = 1; c.strokeStyle = rgba(L.col, al); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(L.x, L.y); c.lineTo(L.x - L.vx * 0.045, L.y - L.vy * 0.045); c.stroke(); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    for (i = 0; i < X.parts.length; i++) {
      L = X.parts[i]; if (L.type !== 't') continue;
      p = L.age / L.life; w = L.s0 + (L.s1 - L.s0) * p; c.globalAlpha = 1 - p * p; c.fillStyle = rgba(L.col, 1);
      c.save(); c.translate(L.x, L.y); c.rotate(L.rot); c.beginPath(); c.moveTo(w, 0); c.lineTo(-w * 0.6, -w * 0.7); c.lineTo(-w * 0.4, w * 0.8); c.closePath(); c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  }

  function dessiner(V) {
    var d = V.d, X = V.X; if (!d || !X || X.rm || !d.xB) return;
    var G = V.G, dpr = d.dpr || 1;
    d.xB.setTransform(dpr, 0, 0, dpr, 0, 0); d.xB.clearRect(0, 0, G.W, G.H);
    d.xF.setTransform(dpr, 0, 0, dpr, 0, 0); d.xF.clearRect(0, 0, G.W, G.H);
    dessinerArriere(d.xB, V);
    dessinerAvant(d.xF, V);
  }

  function animer(V, dt, statique) {
    var d = V.d, X = V.X, ft = V.ft, i, q, k, F, u, s, t, G;
    if (!d || !X) return;
    X.budget = 40;
    // chiffres expirés
    for (i = X.vols.length - 1; i >= 0; i--) { q = X.vols[i]; if (ft >= q.fin || statique) { if (q.n.parentNode) q.n.parentNode.removeChild(q.n); X.vols.splice(i, 1); } }
    majBannieres(V);
    if (statique) { d.ban.a.on = d.ban.b.on = false; d.ban.a.n.style.opacity = d.ban.b.n.style.opacity = '0'; }
    if (X.rm) {
      for (k in X.F) { if (X.F[k].ko != null && !X.F[k].koOn) { X.F[k].koOn = true; d.mv[k].classList.add('ko'); } }
      return;
    }
    if ((X.frame++ % 30) === 0) { G = d.scene.clientWidth; if (G !== V.G.W || d.scene.clientHeight !== V.G.H) mesurer(V); }
    if (X.init) {                                               // première image : tout ce qui est déjà en place apparaît sans transition
      X.init = false;
      for (k in X.dome) { if (V.bouclier[k] > 0 || V.S[k].garde) { X.dome[k].on = true; X.dome[k].since = -9; } }
    }
    // dômes
    for (k in X.dome) {
      var on = V.bouclier[k] > 0 || V.S[k].garde, dm = X.dome[k];
      if (on && !dm.on) { dm.on = true; dm.since = ft; }
      else if (!on && dm.on) { dm.on = false; dm.off = ft; }
    }
    // retards programmés
    if (X.retards && X.retards.length) for (i = X.retards.length - 1; i >= 0; i--) { q = X.retards[i]; if (ft >= q.t || statique) { X.retards.splice(i, 1); if (!statique) q.f(); } }
    // émetteurs continus : flammes, étincelles d'aura
    if (!statique) {
      for (k in X.F) {
        F = X.F[k]; G = V.G;
        if (V.etats[k].enflamme && F.ko == null) {
          X.fire[k] += dt * 22;
          while (X.fire[k] >= 1) {
            X.fire[k] -= 1;
            part(X, { x: G.cx[k] + F.px + rnd(-0.12, 0.12) * G.ch, y: G.foot - rnd(0.08, 0.6) * G.ch + F.py, vx: rnd(-8, 8), vy: rnd(-90, -50), ay: -20, age: 0, life: rnd(0.5, 0.9), s0: rnd(9, 15), s1: 2, col: Math.random() < 0.4 ? '#FFD060' : C.feu, type: 'g', lay: 1, a: 0.85 });
          }
        }
        if (V.S[k].buffs.length && F.ko == null && Math.random() < dt * 4) part(X, { x: G.cx[k] + F.px + rnd(-0.14, 0.14) * G.ch, y: G.foot - rnd(0.05, 0.3) * G.ch, vx: 0, vy: -50, ay: 0, age: 0, life: 0.9, s0: 5, s1: 1.5, col: V.S[k].buffs[0].col, type: 'g', lay: 1, a: 0.85 });
        if (F.rageK > 0.5 && Math.random() < dt * 5) part(X, { x: G.cx[k] + F.px + rnd(-0.14, 0.14) * G.ch, y: G.foot - rnd(0.05, 0.4) * G.ch, vx: 0, vy: -70, ay: 0, age: 0, life: 0.7, s0: 5, s1: 1.5, col: C.rouge, type: 'g', lay: 1, a: 0.8 });
        if (V.etats[k].gele && Math.random() < dt * 3) part(X, { x: G.cx[k] + F.px + rnd(-0.15, 0.15) * G.ch, y: G.foot - rnd(0.1, 0.8) * G.ch, vx: 0, vy: -12, ay: 0, age: 0, life: 0.7, s0: 4, s1: 1, col: '#FFFFFF', type: 'g', lay: 1, a: 0.9 });
      }
    }
    for (k in X.F) pose(V, k, dt, statique);
    barres(V, dt, statique);
    // titre « Combat ! » : claque puis s'efface
    if (d.titre) {
      if (V.intro < V.introMax) {
        if (!statique) {
          u = V.intro / INTRO;
          s = cl((u - 0.3) / 0.1, 0, 1);
          t = (u > 0.78 ? 1 - (u - 0.78) / 0.22 : 1) * Math.min(1, s * 1.6);
          d.titre.style.opacity = t.toFixed(2);
          d.titre.style.transform = 'translate(-50%,-50%) rotate(-4deg) scale(' + ((1 + 1.5 * (1 - eob(s))) * (u > 0.78 ? 1 + 0.2 * (u - 0.78) / 0.22 : 1)).toFixed(3) + ')';
          if (u >= 0.4 && !X.clap) { X.clap = true; secousse(V, 6, 0.32); }
        }
      } else if (X.titreOk) { X.titreOk = false; d.titre.style.opacity = '0'; }
    }
    // secousse de la scène, éclair plein écran
    if (X.shake) {
      u = (ft - X.shake.t0) / X.shake.dur;
      if (u >= 1) { X.shake = null; if (X.monde) { X.monde = ''; d.monde.style.transform = ''; } }
      else { s = X.shake.amp * (1 - u) * (1 - u); t = 'translate(' + (Math.sin(ft * 83) * s).toFixed(1) + 'px,' + (Math.cos(ft * 71) * s * 0.7).toFixed(1) + 'px)'; X.monde = t; d.monde.style.transform = t; }
    }
    if (X.flash) {
      u = (ft - X.flash.t0) / X.flash.dur;
      if (u >= 1) { X.flash = null; d.flash.style.opacity = '0'; } else d.flash.style.opacity = (X.flash.amp * (1 - u) * (1 - u)).toFixed(3);
    }
    // particules et effets : mise à jour puis dessin
    if (!statique) {
      majAmbiance(V, dt);
      var P = X.parts, p;
      i = 0;
      while (i < P.length) {
        p = P[i]; p.age += dt;
        if (p.age >= p.life) { P[i] = P[P.length - 1]; P.pop(); continue; }
        if (p.drag) { u = Math.max(0, 1 - p.drag * dt); p.vx *= u; p.vy *= u; }
        p.vy += (p.ay || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt;
        i++;
      }
      for (i = X.fxs.length - 1; i >= 0; i--) if (ft - X.fxs[i].t0 >= X.fxs[i].dur) { X.fxs[i] = X.fxs[X.fxs.length - 1]; X.fxs.pop(); }
    }
    dessiner(V);
  }

  // =====================================================================
  //  Visionneuse de combat
  // =====================================================================
  var actuelle = null;

  AG.combatUI = {
    jouer: function (o) {
      var graine = o.graine != null ? o.graine : U.graine();
      var res = o.resultat || AG.combat.simuler(o.a, o.b, graine);
      var V = {
        o: o, res: res, graine: graine, t: 0, vitesse: AG.etat && AG.etat.reglages && AG.etat.reglages.vitesse === 2 ? 2 : 1, idx: 0, fini: false, actif: false, fin: null, finAppelee: false,
        raf: 0, rafP: 0, dernier: 0, etats: { a: {}, b: {} }, pv: { a: pvDebut(res.a), b: pvDebut(res.b) }, bouclier: { a: 0, b: 0 },
        mana: { a: 0, b: 0 }, journal: [], d: null, dernierSon: 0, cache: {}, X: null, G: null, S: null, ft: 0, gel: 0, gelT: 0,
        intro: 0, introMax: 0, pre: 0, finFx: false, rm: false, q: 1.5
      };
      // lancers du joueur (pour la rangée des compétences) et frise
      V.lancers = {};
      res.evts.forEach(function (e) { if (e.src === 'a' && e.type === 'competence' && e.comp) (V.lancers[e.comp] = V.lancers[e.comp] || []).push(e.t); });
      // description visuelle de chaque événement, et ordre des préavis (élan avant l'impact)
      V.vis = res.evts.map(function (e) { return decrire(V, e); });
      V.ordre = []; V.vis.forEach(function (v, i) { if (v.lead > 0) V.ordre.push(i); });
      V.ordre.sort(function (a, b) { return (res.evts[a].t - V.vis[a].lead) - (res.evts[b].t - V.vis[b].lead); });
      var ecr = AG.ecranCourant && AG.ecranCourant();
      V.usage = ecr === 'tour' || ecr === 'profondeurs' ? 'tour' : (ecr === 'arene' || ecr === 'guilde' || ecr === 'amis') ? 'attaque' : null;
      // Le résultat est connu dès la simulation : les gains sont appliqués ici, une seule fois, avant l'écran (quitter en cours de route, recharger ou « Revoir » ne changent rien).
      V.finAppelee = true;
      try { V.fin = o.surFin ? o.surFin(res, graine) : null; } catch (err) { console.error(err); V.fin = null; }
      reinit(V);
      AG.aller('combat', { v: V });
      return V;
    }
  };

  function pvDebut(r) { return r.pvDebut != null ? r.pvDebut : r.pvMax; }   // la vie de départ peut être entamée (Profondeurs)
  function nouveauS() { return { buffs: [], malus: null, stun: -1, rage: false, garde: false, cast: null }; }
  function reinit(V) {
    V.rm = reduit();
    V.t = V.rm ? 0 : -AMORCE; V.idx = 0; V.pre = 0; V.fini = false; V.finFx = false; V.ft = 0; V.gel = 0; V.gelT = 0;
    V.intro = 0; V.introMax = V.rm ? 0 : INTRO;
    V.etats = { a: {}, b: {} }; V.journal = []; V.cache = {}; V.S = { a: nouveauS(), b: nouveauS() };
    V.pv = { a: pvDebut(V.res.a), b: pvDebut(V.res.b) }; V.bouclier = { a: 0, b: 0 };
    var mm = (AG.combat.R && AG.combat.R.MANA_DEPART) || 0.5;
    V.mana = { a: V.res.a.manaMax * mm, b: V.res.b.manaMax * mm };
    V.X = creerX(V);
  }

  function avancerPre(V, jusqua) {
    var ev = V.res.evts, i;
    while (V.pre < V.ordre.length) {
      i = V.ordre[V.pre];
      if (ev[i].t - V.vis[i].lead > jusqua) break;
      V.pre++; preavis(V, i);
    }
  }
  function avancer(V, jusqua, silencieux) {
    var ev = V.res.evts;
    while (V.idx < ev.length && ev[V.idx].t <= jusqua) { appliquer(V, ev[V.idx], silencieux, V.idx); V.idx++; }
  }

  function peindre(V) {
    var d = V.d; if (!d) return;
    var c = V.cache, t = Math.min(Math.max(V.t, 0), V.res.duree);
    function txt(cle, noeud, v) { if (c[cle] !== v) { c[cle] = v; noeud.textContent = v; } }
    function larg(cle, noeud, v) { var s = v.toFixed(1) + '%'; if (c[cle] !== s) { c[cle] = s; noeud.style.width = s; } }
    txt('chrono', d.chrono, mmss(t));
    ['a', 'b'].forEach(function (k) {
      var max = V.res[k].pvMax, mmax = V.res[k].manaMax;
      larg('pv' + k, d.pv[k], U.borner(V.pv[k] / max, 0, 1) * 100);
      var bou = V.bouclier[k] > 0 ? ' +' + U.fmt(V.bouclier[k]) : '';
      txt('pvt' + k, d.pvt[k], U.fmt(V.pv[k]) + ' / ' + U.fmt(max) + bou);
      larg('mn' + k, d.mn[k], mmax > 0 ? U.borner(V.mana[k] / mmax, 0, 1) * 100 : 0);
      var bas = V.pv[k] > 0 && V.pv[k] < 0.25 * max;
      if (c['lo' + k] !== bas) { c['lo' + k] = bas; d.port[k].classList.toggle('crit', bas); }
      var cles = Object.keys(V.etats[k]).filter(function (x) { return V.etats[k][x]; }).join(',');
      if (c['et' + k] !== cles) {
        c['et' + k] = cles; AG.vider(d.etats[k]);
        cles.split(',').filter(Boolean).forEach(function (x) { d.etats[k].appendChild(el('span', { class: 'cb-etat', style: 'background:' + coulEtat(x), text: nomEtat(x) })); });
      }
    });
    // rangée des compétences
    d.comps.forEach(function (cc) {
      var l = V.lancers[cc.id] || [], dernier = -99, suiv = null, i;
      for (i = 0; i < l.length; i++) { if (l[i] <= V.t) dernier = l[i]; else { suiv = l[i]; break; } }
      var etat = V.t - dernier <= 1.2 ? 'lance' : suiv != null ? 'dans ' + Math.max(1, Math.ceil(suiv - V.t - 0.001)) + ' s' : 'pret';
      if (c['cp' + cc.id] !== etat) {
        c['cp' + cc.id] = etat;
        cc.noeud.classList.toggle('lance', etat === 'lance'); cc.noeud.classList.toggle('pret', etat === 'pret');
        cc.etat.textContent = etat === 'lance' ? 'lancé' : etat === 'pret' ? 'prêt' : etat;
      }
    });
    var g = (t / (V.res.duree > 0 ? Math.max(90, V.res.duree) : 90)) * 100;
    var gl = g.toFixed(2) + '%'; if (c.cur !== gl) { c.cur = gl; d.curseur.style.left = gl; }
    // journal : les trois derniers
    if (c.jn !== V.idx) {
      c.jn = V.idx;
      var der = V.journal.slice(-3).reverse();
      d.lignes.forEach(function (li, i) {
        var e = der[i];
        li.classList.toggle('neuf', i === 0);
        li.firstChild.textContent = e ? mmss(e.t) : ''; li.lastChild.textContent = e ? e.txt : '';
      });
    }
  }

  function arreterBoucle(V) {
    if (V.raf) { cancelAnimationFrame(V.raf); V.raf = 0; }
    if (V.rafP) { cancelAnimationFrame(V.rafP); V.rafP = 0; }
    if (V.d && V.d.pluie) { if (V.d.pluie.parentNode) V.d.pluie.parentNode.removeChild(V.d.pluie); V.d.pluie = null; }
  }

  function boucle(V) {
    function pas(now) {
      V.raf = 0;
      if (!V.actif || V.fini) return;
      var reel = Math.min(0.1, Math.max(0, (now - V.dernier) / 1000)), dt, X = V.X;
      V.dernier = now;
      if (V.gel > 0) {                                            // arrêt sur image : rien n'avance, on redessine seulement
        V.gel = Math.max(0, V.gel - reel * 1000);
        V.raf = requestAnimationFrame(pas); return;
      }
      dt = reel * V.vitesse; V.ft += dt;
      if (V.intro < V.introMax) V.intro += dt;
      else {
        V.t += dt;
        avancerPre(V, V.t);
        avancer(V, Math.min(V.t, V.res.duree), false);
        if (V.t >= V.res.duree) debutFin(V);
      }
      animer(V, dt, false);
      peindre(V);
      if (V.t >= V.res.duree + (V.rm ? 0.9 : FIN_SEQ)) { terminer(V, false); return; }
      V.raf = requestAnimationFrame(pas);
    }
    arreterBoucle(V); V.dernier = performance.now(); V.raf = requestAnimationFrame(pas);
  }

  /** État final propre : le vaincu à terre, plus aucun effet en cours. */
  function poseFinale(V) {
    var d = V.d, X = V.X; if (!d || !X) return;
    var gagnant = V.res.vainqueur, perdant = autre(gagnant), k;
    X.tw = []; X.fxs = []; X.parts = []; X.retards = []; X.shake = null; X.flash = null; X.titreOk = false;
    if (d.monde) d.monde.style.transform = ''; if (d.flash) d.flash.style.opacity = '0'; if (d.titre) d.titre.style.opacity = '0';
    AG.vider(d.vols); X.vols = [];
    X.F[perdant].ko = -99; V.finFx = true;
    d.scene.classList.toggle('def', gagnant === 'b');
    V.intro = V.introMax;
    for (k in X.F) X.F[k].arrive = true;
    animer(V, 0, true);
  }

  function terminer(V, passe) {
    if (V.fini) return;
    arreterBoucle(V);
    avancer(V, 1e9, true);
    V.t = V.res.duree; V.fini = true;
    // dernier coup visible même si on passe
    if (V.d) { V.cache.jn = -1; poseFinale(V); peindre(V); }
    if (!V.finAppelee) {
      V.finAppelee = true;
      try { V.fin = V.o.surFin ? V.o.surFin(V.res, V.graine) : null; } catch (err) { console.error(err); V.fin = null; }
    }
    AG.musique.jouer(null);   // la fanfare de fin s'entend seule
    if (V.d) { montrerFin(V, !passe); majHaut(V); }
    AG.son.jouer(V.res.vainqueur === 'a' ? 'niveau' : 'fin');
  }

  function majHaut(V) {
    var d = V.d; if (!d) return;
    d.vit.setAttribute('aria-pressed', V.vitesse === 2 ? 'true' : 'false');
    d.passer.disabled = V.fini;
  }

  function journalComplet(V) {
    var liste = el('ul', { class: 'cb-liste' }, V.res.evts.filter(function (e) { return e.txt; }).map(function (e) {
      return el('li', { class: e.src }, el('b', { text: mmss(e.t) }), el('span', { text: e.txt }));
    }));
    ui.modale({ titre: 'Journal complet', corps: liste, actions: [{ texte: 'Fermer', style: 'fer' }] });
  }

  /** Indicateur de chance du combat (critiques et esquives par rapport à l'attendu). */
  function ligneChance(V) {
    if (!AG.analyse || !AG.analyse.chance || !V.o.a || !V.o.b) return null;
    var ch = AG.analyse.chance(V.res); if (!ch) return null;
    var court = 'Chance : tes critiques ' + ch.toi.crits + ' sur ' + ch.toi.coups + ' coups (attendus : ' + Math.round(ch.toi.att) + '), les siens ' + ch.lui.crits + ' sur ' + ch.lui.coups + ' (attendus : ' + Math.round(ch.lui.att) + ') : ' + (ch.verdict === 'favorable' ? 'ce combat t\'a été favorable.' : ch.verdict === 'defavorable' ? 'ce combat t\'a été défavorable.' : 'dans la moyenne.');
    return el('div', { class: 'cb-chance', style: 'margin-top:6px;font-size:14.5px;line-height:1.25' }, el('span', { class: 'doux', text: court }));
  }
  /** Estimation du duel sur 20 combats, à la demande (rangée sous « Plus »). */
  function boutonEstimer(V) {
    if (!AG.analyse || !AG.analyse.estimer || !V.o.a || !V.o.b) return null;
    var zone = el('span', { class: 'doux', style: 'display:block;font-size:14.5px', text: '' });
    var b = ui.bouton('Estimer ce duel sur 20 combats', { style: 'fer', petit: true, large: true, surClic: function () {
      zone.textContent = 'Calcul en cours…';
      setTimeout(function () { zone.textContent = AG.analyse.phraseEstimation(AG.analyse.estimer(V.o.a, V.o.b, 100)); b.style.display = 'none'; }, 30);
    } });
    return el('div', { class: 'col', style: 'gap:6px' }, b, zone);
  }
  /** Trie les actions de fin : l'action principale (la première en or), le retour (la dernière en fer) ; tout le reste se range sous « Plus ». */
  function classerActions(actions) {
    var principal = null, retour = null, i, autres = [];
    for (i = 0; i < actions.length && !principal; i++) if (actions[i].style !== 'fer') principal = actions[i];
    if (!principal) principal = actions[0] || null;
    for (i = actions.length - 1; i >= 0 && !retour; i--) if (actions[i] !== principal && (actions[i].style === 'fer' || /retour|continuer/i.test(actions[i].texte || ''))) retour = actions[i];
    actions.forEach(function (a) { if (a !== principal && a !== retour) autres.push(a); });
    return { principal: principal, retour: retour, autres: autres };
  }

  function montrerFin(V, avecPluie) {
    var d = V.d, res = V.res, gagne = res.vainqueur === 'a';
    if (d.fin.parentNode) d.fin.parentNode.removeChild(d.fin);
    AG.vider(d.fin);
    var fin = V.fin || {}, actions = fin.actions || [];
    var duree = res.fin === 'temps' ? 'Temps écoulé (' + Math.round(AG.combat.DUREE_MAX || 90) + ' s) : l\'avantage va à qui garde le plus de vie.' : 'Combat terminé en ' + s1d(res.duree) + '.';
    function bouton(a, forceFer) { return ui.bouton(a.texte, { style: forceFer ? 'fer' : (a.style || 'or'), large: true, surClic: a.surClic || function () {} }); }
    var cl = classerActions(actions), analyser = (AG.analyse && AG.analyse.ouvrir && V.o.a && V.o.b) ? ui.bouton('Analyser le combat', { style: 'fer', large: true, icone: 'competences', surClic: function () { AG.analyse.ouvrir({ resultat: V.res, a: V.o.a, b: V.o.b, titre: V.o.titre || 'Combat', vue: V.o, usage: V.usage }); } }) : null;
    // au plus trois actions visibles : l'action principale, « Analyser », « Retour » ; le reste sous « Plus »
    var rangees = [];
    if (cl.principal) rangees.push(bouton(cl.principal)); else rangees.push(ui.bouton('Continuer', { large: true, surClic: function () { AG.retour(); } }));
    if (analyser) rangees.push(analyser);
    if (cl.retour) rangees.push(bouton(cl.retour, true));
    var plus = cl.autres.map(function (a) { return bouton(a, true); });
    plus.push(ui.bouton('Revoir le combat', { style: 'fer', large: true, surClic: function () { revoir(V); } }), ui.bouton('Journal complet', { style: 'fer', large: true, surClic: function () { journalComplet(V); } }));
    var est = boutonEstimer(V); if (est) plus.push(est);
    var boite = el('div', { class: 'cb-fin-i' },
      el('h2', { class: 'titre' + (gagne ? '' : ' def'), text: gagne ? 'Victoire' : 'Défaite' }),
      el('div', { class: 'parch cb-fin-p' }, el('span', { style: 'font-weight:700', text: duree }), fin.lignes || null, ligneChance(V)),
      rangees,
      ui.plus('Plus', plus, { classe: 'cb-plus' }));
    if (!V._sonFin) { V._sonFin = true; if (AG.son && AG.son.jouer) AG.son.jouer(gagne ? 'victoire' : 'defaite'); }
    d.fin.appendChild(boite);
    d.corps.appendChild(d.fin);
    if (avecPluie) pluie(V);
  }

  /** Remet la scène à neuf (rejouer) : classes, transformations, calques. */
  function remiseScene(V) {
    var d = V.d, k;
    if (!d) return;
    arreterBoucle(V);
    d.scene.classList.remove('def');
    for (k in d.mv) {
      d.mv[k].classList.remove('ko'); d.mv[k].style.transformOrigin = ''; d.mv[k].style.transform = '';
      d.ombre[k].style.transform = ''; d.gh[k].style.opacity = '0';
      d.sil[k].w.style.opacity = '0'; d.sil[k].t1.style.opacity = '0'; d.sil[k].t2.style.opacity = '0';
      d.pvw[k].style.transform = ''; d.trace[k].style.transform = 'scaleX(1)';
      d.ban[k].on = false; d.ban[k].n.style.opacity = '0'; d.ban[k].def = null;
    }
    if (d.monde) d.monde.style.transform = '';
    if (d.flash) d.flash.style.opacity = '0';
    if (d.titre) d.titre.style.opacity = '0';
    if (d.xB) { d.xB.clearRect(0, 0, d.cB.width, d.cB.height); d.xF.clearRect(0, 0, d.cF.width, d.cF.height); }
    AG.vider(d.vols);
  }

  function revoir(V) {
    var d = V.d; if (!d) return;
    reinit(V); AG.musique.jouer(V.o.musique || 'combat');
    if (d.fin.parentNode) d.fin.parentNode.removeChild(d.fin);
    remiseScene(V);
    mesurer(V);
    d.lignes.forEach(function (li) { li.firstChild.textContent = ''; li.lastChild.textContent = ''; });
    peindre(V); majHaut(V); boucle(V);
  }

  function construireBandeau(V, c, nom, sprite) {
    var pv = el('i', { style: 'width:100%' }), pvt = el('span'), mn = el('i', { style: 'width:100%' }), etats = el('div', { class: 'cb-etats' });
    var trace = V.rm ? null : el('b', { class: 'cb-trace' }), jauge = el('div', { class: 'jauge ' + (c === 'a' ? 'verte' : 'rouge') }, trace, pv);
    var pvw = el('div', { class: 'cb-pv' }, jauge, pvt), port = el('span', { class: 'cb-port' }, ui.portrait(sprite, 44, { alt: nom }));
    var noeud = el('div', { class: 'cb-ban ' + c },
      port,
      el('div', { class: 'cb-txt' },
        el('span', { class: 'cb-nom', text: nom }),
        pvw,
        el('div', { class: 'cb-mana', title: 'Mana : sert à lancer des compétences, se régénère en continu' }, el('span', { class: 'cb-ml', text: 'Mana' }), el('div', { class: 'jauge bleue', role: 'img', 'aria-label': 'Mana' }, mn)),
        etats));
    return { noeud: noeud, pv: pv, pvt: pvt, mn: mn, etats: etats, trace: trace || el('b'), pvw: pvw, port: port };
  }

  function monter(V, racine) {
    var o = V.o, res = V.res;
    if (actuelle && actuelle !== V) arreterBoucle(actuelle);
    actuelle = V; V.actif = true;
    if (!V.fini) AG.musique.jouer(V.o.musique || 'combat');
    arreterBoucle(V);
    var rm = reduit();
    V.rm = rm;
    var d = V.d = { pv: {}, pvt: {}, mn: {}, etats: {}, pers: {}, mv: {}, sil: {}, ombre: {}, gh: {}, trace: {}, pvw: {}, port: {}, ban: {}, comps: [], lignes: [], dpr: 1 };
    var ba = construireBandeau(V, 'a', o.a.nom, o.spriteA), bb = construireBandeau(V, 'b', o.b.nom, o.spriteB);
    ['a', 'b'].forEach(function (k) { var x = k === 'a' ? ba : bb; d.pv[k] = x.pv; d.pvt[k] = x.pvt; d.mn[k] = x.mn; d.etats[k] = x.etats; d.trace[k] = x.trace; d.pvw[k] = x.pvw; d.port[k] = x.port; });
    d.vit = el('button', { type: 'button', class: 'fer', 'aria-label': 'Vitesse de lecture : fois deux', 'aria-pressed': 'false', on: { click: function () { AG.son.init(); AG.son.jouer('clic'); V.vitesse = V.vitesse === 2 ? 1 : 2; if (AG.etat && AG.etat.reglages) { AG.etat.reglages.vitesse = V.vitesse; AG.sauver(); } majHaut(V); } } }, el('span', { text: '×2' }));
    d.passer = el('button', { type: 'button', class: 'fer', on: { click: function () { AG.son.jouer('clic'); terminer(V, true); } } }, el('span', { text: 'Passer' }));
    d.chrono = el('span', { class: 'cb-chrono titre', text: '0:00' });
    d.vols = el('div', { class: 'cb-vols', 'aria-hidden': 'true' });
    d.flash = el('div', { class: 'cb-flash', 'aria-hidden': 'true' });
    d.titre = el('span', { class: 'cb-titre-c titre', text: 'Combat !', 'aria-hidden': 'true' });
    function pers(k, sprite, teinte) {
      var img = imgPers(sprite, teinte), url = AG.img.corps(sprite);
      function sil(cl2) { return el('img', { class: 'cb-sil ' + cl2, src: url, alt: '', draggable: 'false' }); }
      var s = { w: sil('w'), t1: sil('t'), t2: sil('t') };
      var gh = el('img', { class: 'cb-gh', src: url, alt: '', draggable: 'false' });
      var ombre = el('span', { class: 'cb-ombre' });
      var mv = el('div', { class: 'cb-mv' }, el('div', { class: 'cb-sp' }, img, s.t1, s.t2, s.w));
      d.mv[k] = mv; d.sil[k] = s; d.ombre[k] = ombre; d.gh[k] = gh;
      d.pers[k] = el('div', { class: 'cb-pers ' + k }, ombre, gh, mv);
      return d.pers[k];
    }
    ['a', 'b'].forEach(function (k) { d.ban[k] = { n: el('div', { class: 'cb-ban-c ' + k, 'aria-hidden': 'true' }), on: false, def: null, t0: 0, dur: 0.7 }; });
    if (!rm) { d.cB = el('canvas', { class: 'cb-cv b', 'aria-hidden': 'true' }); d.cF = el('canvas', { class: 'cb-cv f', 'aria-hidden': 'true' }); d.xB = d.cB.getContext('2d'); d.xF = d.cF.getContext('2d'); }
    d.fond = AG.decors.calques(ambiance(o), 'cb-fond');
    d.monde = el('div', { class: 'cb-monde' }, d.fond, d.cB || null, pers('a', o.spriteA, null), pers('b', o.spriteB, o.teinteB || null), d.cF || null);
    var rep = o.replique && !V.fini && V.t <= -AMORCE + 1e-6 ? el('div', { class: 'cb-dit', text: o.replique, on: { animationend: function () { if (rep.parentNode) rep.parentNode.removeChild(rep); } } }) : null;   // réplique du boss, au premier affichage seulement
    d.scene = el('div', { class: 'cb-scene', role: 'img', 'aria-label': o.a.nom + ' affronte ' + o.b.nom + (o.replique ? '. ' + o.replique : '') },
      d.monde, rep, d.flash, d.chrono, d.vols, d.ban.a.n, d.ban.b.n, d.titre, rm ? null : defsSVG());
    // compétences équipées du joueur
    var equipees = (o.a.competences || []).filter(function (x) { return AG.competences.liste[x.id]; }).slice(0, 5);
    var rang = el('div', { class: 'cb-comps', style: 'grid-template-columns:repeat(' + Math.max(1, equipees.length) + ',minmax(0,1fr))' });
    equipees.forEach(function (x) {
      var def = AG.competences.liste[x.id], etat = el('b', { text: '' });
      var n = el('div', { class: 'bois cb-comp', role: 'button', tabindex: '0', 'aria-label': def.nom + ' : ' + resume(x), on: { click: function () { AG.son.jouer('clic'); ui.toast(def.nom + ' : ' + resume(x)); } } }, AG.competences.embleme(def.id, 30), el('small', { text: def.nom }), etat);
      d.comps.push({ id: x.id, noeud: n, etat: etat }); rang.appendChild(n);
    });
    // frise de 90 s
    var total = Math.max(90, res.duree);
    var piste = el('div', { class: 'cb-piste' });
    res.evts.forEach(function (e) {
      if (e.type === 'competence' && e.comp) piste.appendChild(el('span', { class: 'cb-mq ' + e.src, style: 'left:' + (e.t / total * 100).toFixed(2) + '%' }));
    });
    d.curseur = el('span', { class: 'cb-curseur' }); piste.appendChild(d.curseur);
    var axe = el('div', { class: 'cb-axe' }, [0, 30, 60, 90].map(function (s) {
      return el('span', { text: s === 90 ? '90 s' : String(s), style: s === 0 ? 'left:0' : s === 90 ? 'right:0' : 'left:' + (s / total * 100) + '%;transform:translateX(-50%)' });
    }));
    var frise = el('div', { class: 'parch cb-frise', role: 'img', 'aria-label': 'Frise du combat : compétences lancées par chaque camp sur 90 secondes' },
      el('div', { class: 'cb-frise-t' }, el('span', { text: 'Lancers' }), el('span', {}, el('i', { style: 'background:#B5301F' }), 'Toi  ', el('i', { style: 'background:#1F3F8F;margin-left:6px' }), 'Adversaire')), piste, axe);
    d.lignes = [0, 1, 2].map(function () { return el('li', {}, el('b'), el('span')); });
    var journal = el('ul', { class: 'parch cb-journal', 'aria-live': 'off' }, d.lignes);
    d.fin = el('div', { class: 'cb-fin' });
    d.corps = el('div', { class: 'cb-corps' }, d.scene, equipees.length ? rang : null, frise, journal, el('div', { class: 'cb-pied' }));
    racine.appendChild(el('div', { class: 'cb' },
      el('header', { class: 'cb-haut' }, el('h1', { class: 'titre', text: o.titre || 'Combat' }), d.vit, d.passer),
      el('div', { class: 'cb-bandeaux' }, ba.noeud, bb.noeud),
      d.corps));
    // resynchronise (premier rendu ou rafraîchissement) : états rejoués en silence, sans doublon de calque
    var t = V.t, fini = V.fini, demarre = V.t > -AMORCE + 1e-6 || (rm && V.t > 0);
    reinit(V); V.fini = fini;
    mesurer(V);
    if (demarre || fini) { V.t = fini ? V.res.duree : t; V.intro = V.introMax; }
    avancer(V, fini ? 1e9 : V.t, true);
    while (V.pre < V.ordre.length && (fini || V.res.evts[V.ordre[V.pre]].t - V.vis[V.ordre[V.pre]].lead <= V.t)) V.pre++;
    if (fini) { poseFinale(V); }
    else if (V.t >= V.res.duree) { V.finFx = false; debutFin(V); }
    animer(V, 0, true);
    peindre(V); majHaut(V);
    if (fini) montrerFin(V, false); else boucle(V);
  }

  AG.ecran('combat', {
    nav: null,
    rendre: function (racine, prm) {
      var V = prm.v;
      if (!V) { racine.appendChild(el('div', { class: 'marge', style: 'padding-top:60px' }, ui.bouton('Retour', { large: true, surClic: function () { AG.retour(); } }))); return; }
      monter(V, racine);
    },
    quitter: function () { if (actuelle) { actuelle.actif = false; arreterBoucle(actuelle); actuelle.d = null; actuelle.X = null; actuelle.G = null; actuelle = null; } }
  });

  // =====================================================================
  //  Écran des compétences
  // =====================================================================

  /** Adversaire d'essai pour la frise : le mannequin, calé sur le niveau du joueur (même recharge que face à un égal). */
  /** Adversaires de référence de l'écran : mannequin, étage suivant de la tour, puis les autres classes à caractéristiques égales. */
  function refsComp(p) {
    var L = [{ id: 'mannequin', nom: 'Mannequin', b: null }];
    if (AG.comparer && AG.comparer.adversaires) AG.comparer.adversaires(p).forEach(function (x) { if (x.id === 'etage' || x.id.indexOf('cl_') === 0) L.push(x); });
    return L;
  }
  var cacheVal = {};
  var NB_GRAINES = 12;   // combats simulés pour les valeurs estimées et la frise (au lieu d'une seule graine)
  /** Arrondit x à la précision que permet l'incertitude relative `rel` : 3 chiffres significatifs si l'erreur est faible, 1 si elle est grande. */
  function arrondiPrec(x, rel) {
    var a = Math.abs(x); if (a < 1) return 0;
    var chiffres = rel > 0.25 ? 1 : rel > 0.08 ? 2 : 3, mag = Math.pow(10, Math.floor(Math.log(a) / Math.LN10) - (chiffres - 1));
    return Math.round(a / mag) * mag;
  }
  /** Estimateur par lancer sur plusieurs combats : somme des écarts / somme des lancers, avec son erreur type (méthode du quotient). */
  function quotient(d, n) {
    var K = d.length, D = 0, N = 0, k;
    for (k = 0; k < K; k++) { D += d[k]; N += n[k]; }
    if (N <= 0) return { est: 0, se: 0 };
    var est = D / N, ss = 0, nb = N / K;
    for (k = 0; k < K; k++) { var r = d[k] - est * n[k]; ss += r * r; }
    return { est: est, se: Math.sqrt(ss / Math.max(1, K - 1) / K) / nb };
  }
  /** Valeur estimée d'une compétence contre l'adversaire de référence, moyenne de NB_GRAINES combats appariés (avec et sans la compétence) :
      dégâts en plus, vie en plus et soin par lancer, par point de mana ; chaque nombre porte son incertitude (`rel`, erreur relative). */
  function valeurComp(p, def, ref) {
    var niv = R.nivComp(p, def.id), cb = R.combattant(p, { usage: 'aucun' }), cle = [def.id, niv, ref.id, p.cls, AG.STATS.map(function (k) { return cb.stats[k]; }).join(','), p.tour.max, cb.effets.length, NB_GRAINES].join('|');
    if (cacheVal[cle]) return cacheVal[cle];
    var adv = ref.b || sparring(cb), poseur = null, X = AG.competences.liste, k;
    if (def.consomme) for (k in X) if (X[k].cls === def.cls && X[k].pose === def.consomme) { poseur = X[k]; break; }
    function jouer(ids, g) {
      var a = Object.assign({}, cb, { competences: ids.map(function (id, i) { return { id: id, niv: id === def.id ? niv : R.nivComp(p, id), mode: 'auto', prio: i + 1 }; }) });
      var r = AG.combat.simuler(a, adv, g, { sansJournal: false }), n = 0, soin = 0, combo = 0;
      r.evts.forEach(function (e) { if (e.src === 'a' && e.type === 'competence' && e.comp === def.id) { n++; soin += e.soin || 0; if (e.consomme) combo++; } });
      return { deg: r.a.degats, pv: r.a.pvFin, n: n, soin: soin, combo: combo };
    }
    var dd = [], dp = [], ds = [], nn = [], cc = [], g;
    for (k = 0; k < NB_GRAINES; k++) {
      g = 777 + k * 7919;
      var sans = jouer(poseur ? [poseur.id] : [], g), avec = jouer(poseur ? [poseur.id, def.id] : [def.id], g);
      dd.push(avec.deg - sans.deg); dp.push(avec.pv - sans.pv); ds.push(avec.soin); nn.push(avec.n); cc.push(avec.combo);
    }
    var qd = quotient(dd, nn), qp = quotient(dp, nn), qs = quotient(ds, nn), nTot = nn.reduce(function (a, b) { return a + b; }, 0), cTot = cc.reduce(function (a, b) { return a + b; }, 0);
    var v = { n: nTot / NB_GRAINES, deg: qd.est, soin: qs.est, pv: qp.est, relDeg: Math.abs(qd.est) > 0 ? qd.se / Math.abs(qd.est) : 1, relSoin: qs.est > 0 ? qs.se / qs.est : 1, relPv: Math.abs(qp.est) > 0 ? qp.se / Math.abs(qp.est) : 1,
      avecPoseur: !!poseur && def.consomme, combo: nTot ? cTot / nTot : 0 };
    v.parMana = def.mana > 0 ? v.deg / def.mana : 0;
    cacheVal[cle] = v; return v;
  }
  function texteValeur(def, v, ref) {
    var bits = [], u = U.fmt;
    if (v.n === 0) return 'Jamais lancée dans l\'essai (mana ou priorité) : valeur non mesurée.';
    if (Math.abs(v.deg) >= 1) bits.push('environ ' + (v.deg > 0 ? '' : '−') + u(arrondiPrec(v.deg, v.relDeg)) + ' dégâts de plus par lancer, ' + U.dec(arrondiPrec(Math.abs(v.parMana) * 10, v.relDeg) / 10, 1) + ' par point de mana');
    if (v.soin >= 1) bits.push('environ ' + u(arrondiPrec(v.soin, v.relSoin)) + ' points de vie rendus par lancer');
    else if (v.pv >= 1 && Math.abs(v.deg) < 1) bits.push('environ ' + u(arrondiPrec(v.pv, v.relPv)) + ' points de vie de plus par lancer');
    if (!bits.length) bits.push('effet faible ou indirect contre cet adversaire');
    return bits.join(' ; ') + (def.consomme ? (v.combo >= 0.5 ? ' (avec ' + nomEtat(def.consomme) + ')' : ' (à vide)') : '');
  }

  function sparring(cbt) {
    var m = AG.tour.mannequin(), tot = 0, n = 0, k;
    for (k in cbt.stats) { tot += cbt.stats[k]; n++; }
    var moy = Math.max(1, tot / Math.max(1, n));
    AG.STATS.forEach(function (s) { m.stats[s] = moy; });
    m.mods = { pv: 80, degats: 1 };
    return m;
  }
  /** Prévisions : NB_GRAINES combats simulés contre l'adversaire de référence. `par` = lancers du combat le plus représentatif (pour dessiner la frise) ;
      `moy[id]` = {moy, min, max, avec (combats où elle part au moins une fois)} ; `duree` = durée moyenne ; `gagnes` = victoires du joueur. */
  function previsions(p, defense, ref) {
    var cbt = R.combattant(p, { defense: defense, usage: 'aucun' }), rech = AG.combat.derive(cbt).recharge, adv = ref && ref.b ? ref.b : sparring(cbt), runs = [], i, k;
    for (i = 0; i < NB_GRAINES; i++) {
      var res = AG.combat.simuler(cbt, adv, 4242 + i * 7919), par = {};
      res.evts.forEach(function (e) { if (e.src === 'a' && e.type === 'competence' && e.comp) (par[e.comp] = par[e.comp] || []).push(e); });
      runs.push({ par: par, duree: res.duree, gagne: res.vainqueur === 'a' });
    }
    var moy = {}, ids = {};
    cbt.competences.forEach(function (c) { ids[c.id] = 1; });
    Object.keys(ids).forEach(function (id) {
      var nb = runs.map(function (r) { return (r.par[id] || []).length; }), tot = nb.reduce(function (a, b) { return a + b; }, 0);
      moy[id] = { moy: tot / runs.length, min: Math.min.apply(null, nb), max: Math.max.apply(null, nb), avec: nb.filter(function (n) { return n > 0; }).length };
    });
    var meilleur = 0, ecart = 1e9;
    runs.forEach(function (r, k2) { var e = 0; Object.keys(ids).forEach(function (id) { e += Math.abs((r.par[id] || []).length - moy[id].moy); }); if (e < ecart) { ecart = e; meilleur = k2; } });
    return { rech: rech, par: runs[meilleur].par, duree: runs.reduce(function (a, r) { return a + r.duree; }, 0) / runs.length, moy: moy, n: runs.length, gagnes: runs.filter(function (r) { return r.gagne; }).length };
  }
  /** Lancers possibles pendant un combat de `duree` secondes pour une compétence de recharge effective `rechEff`. */
  function possibles(duree, rechEff) { return Math.floor(Math.max(0, duree) / Math.max(0.5, rechEff)) + 1; }
  /** « Souvent / parfois / rarement lancée » : part des recharges réellement utilisées. */
  function frequence(m, poss) {
    if (!m || m.moy <= 0) return 'Jamais lancée';
    var r = m.moy / Math.max(1, poss);
    return r >= 0.75 ? 'Souvent lancée' : r >= 0.4 ? 'Parfois lancée' : 'Rarement lancée';
  }
  /** Un réglage manifestement mauvais ? { raisons: [..], p (victoires estimées), pDefaut } ou null. Critères : une compétence lancée moins d'une fois sur deux recharges
      possibles, un consommateur sans poseur, du mana jamais dépensé. L'estimation de victoires (40 combats) se fait contre l'étage suivant. */
  function diagnostic(p, cfg, prev, refsL) {
    if (!cfg || !cfg.length) return null;
    var raisons = [], X = AG.competences.liste, dep = 0, duree = prev.duree || 0;
    cfg.forEach(function (x) {
      var d = X[x.id], m = prev.moy && prev.moy[x.id]; if (!d || !m) return;
      dep += m.moy * d.mana;
      var auto = x.mode !== 'timer' && d.fx && d.fx.auto && d.fx.auto.pvSous;   // soin déclenché sous un seuil de vie : rare par nature
      var poss = possibles(duree, d.recharge * prev.rech);
      if (!auto && duree >= 8 && poss >= 2 && m.moy < poss / 2) raisons.push(d.nom + ' n\'est lancée qu\'environ ' + (Math.round(m.moy * 2) / 2 + '').replace('.', ',') + ' fois sur ' + poss + ' possibles.');
      if (d.consomme && x.mode !== 'timer' && !(x.cond && (x.cond.t === 'vide' || x.cond.t === 'etat')) && !cfg.some(function (y) { return X[y.id] && X[y.id].pose === d.consomme; })) raisons.push(d.nom + ' consomme ' + nomEtat(d.consomme) + ', mais aucune compétence équipée ne le pose.');
    });
    if (dep <= 0 && duree >= 8) raisons = ['Aucun mana n\'est dépensé : tes compétences ne partent jamais.'];
    if (!raisons.length) return null;
    var adv = null; refsL.forEach(function (r) { if (!adv && r.id === 'etage' && r.b) adv = r; });
    var out = { raisons: raisons.slice(0, 3), adv: adv };
    if (adv && AG.analyse && AG.analyse.estimer) {
      try {
        var mien = R.combattant(p, { usage: 'aucun' }), defaut = Object.assign({}, mien, { competences: AG.competences.configParDefaut(p.cls, R.emplacements(p)).filter(function (x) { return R.connues(p).some(function (k) { return k.id === x.id; }); }).map(function (x) { return { id: x.id, niv: R.nivComp(p, x.id), mode: x.mode, prio: x.prio, debut: x.debut, intervalle: x.intervalle }; }) });
        out.p = AG.analyse.estimer(mien, adv.b, 40).p; out.pDefaut = AG.analyse.estimer(defaut, adv.b, 40).p;
      } catch (e) { console.error(e); }
    }
    return out;
  }
  AG.combatUI.diagnostic = diagnostic; AG.combatUI.previsions = previsions;

  function renum(cfg) {
    cfg.filter(function (x) { return x.mode !== 'timer'; })
      .sort(function (a, b) { return (a.prio || 99) - (b.prio || 99) || cfg.indexOf(a) - cfg.indexOf(b); })
      .forEach(function (x, i) { x.prio = i + 1; });
  }
  function autos(cfg) {
    return cfg.filter(function (x) { return x.mode !== 'timer'; }).sort(function (a, b) { return (a.prio || 99) - (b.prio || 99); });
  }
  function resume(x) { return x.mode === 'timer' ? 'Timer ' + s1(x.debut) + ', tous les ' + s1(x.intervalle) : 'Auto, priorité ' + x.prio; }

  function pasBouton(texte, aria, fn) {
    var b = el('button', { type: 'button', class: 'fer cp-pas', 'aria-label': aria, text: texte }), tm = 0, iv = 0, vu = false;
    function stop() { clearTimeout(tm); clearInterval(iv); tm = iv = 0; }
    b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); vu = true; AG.son.init(); fn(); stop(); tm = setTimeout(function () { iv = setInterval(fn, 110); }, 450); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, stop); });
    b.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    b.addEventListener('click', function () { if (vu) { vu = false; return; } fn(); });
    return b;
  }

  function friseCompetences(p, cfg, prev, sel, choisir, refNom) {
    var boite = el('section', { class: 'parch cp-bloc', 'aria-label': 'Frise du combat sur 90 secondes' });
    boite.appendChild(el('div', { class: 'cp-titre' }, el('h2', { class: 'gotique', text: 'Frise du combat' }), el('span', { class: 'doux', style: 'font-size:14px', text: '0 à 90 s' })));
    var axe = el('div', { class: 'cp-axe' });
    for (var s = 0; s <= 90; s += 10) axe.appendChild(el('span', { text: String(s), style: s === 0 ? 'left:0' : s === 90 ? 'right:0' : 'left:' + (s / 90 * 100) + '%;transform:translateX(-50%)' }));
    boite.appendChild(axe);
    if (!cfg.length) boite.appendChild(el('p', { class: 'doux', style: 'margin:0;font-size:15px', text: 'Aucune compétence équipée : ton personnage n\'utilise que ses attaques de base.' }));
    cfg.forEach(function (x) {
      var def = AG.competences.liste[x.id]; if (!def) return;
      var casts = prev.par[x.id] || [], rechEff = def.recharge * prev.rech, alertes = [], mm = prev.moy && prev.moy[x.id] || { moy: casts.length, min: casts.length, max: casts.length, avec: casts.length }, poss = possibles(prev.duree, rechEff);
      var piste = el('div', { class: 'cp-piste' });
      casts.forEach(function (e) {
        piste.appendChild(el('span', { class: 'cp-rech', style: 'left:' + (e.t / 90 * 100).toFixed(2) + '%;width:' + Math.min(100 - e.t / 90 * 100, rechEff / 90 * 100).toFixed(2) + '%' }));
      });
      casts.forEach(function (e) {
        if (e.etat && e.duree) piste.appendChild(el('span', { class: 'cp-etat', style: 'left:' + (e.t / 90 * 100).toFixed(2) + '%;width:' + Math.min(100 - e.t / 90 * 100, e.duree / 90 * 100).toFixed(2) + '%;background:' + coulEtat(e.etat), title: nomEtat(e.etat) }));
      });
      var vides = 0;
      casts.forEach(function (e) {
        var cl = 'cp-lancer';
        if (def.consomme) { if (e.consomme) cl += ' combo'; else { cl += ' vide'; vides++; } }
        piste.appendChild(el('span', { class: cl, style: 'left:' + (e.t / 90 * 100).toFixed(2) + '%' }));
      });
      if (x.mode === 'timer' && x.intervalle < rechEff - 0.05) alertes.push('Intervalle plus court que la recharge (' + s1(rechEff) + ') : chaque lancer attend la fin de la recharge.');
      if (def.consomme && vides) alertes.push(vides + (vides > 1 ? ' lancers partent' : ' lancer part') + ' sans ' + nomEtat(def.consomme) + ' à consommer.');
      var soinAuto = x.mode !== 'timer' && def.fx && def.fx.auto && def.fx.auto.pvSous;
      if (soinAuto) alertes.push('En auto, part seulement sous ' + Math.round(def.fx.auto.pvSous * 100) + ' % de vie : rien à prévoir ici.');
      else if (mm.moy <= 0) alertes.push(prev.duree < 20 ? 'Le combat ne dure que ' + s1(prev.duree) + ' en moyenne : pas le temps de la lancer.' : 'Jamais lancée sur ' + prev.n + ' combats simulés (mana insuffisant ou priorité trop basse ?).');
      else if (x.mode === 'timer' && !alertes.length) {
        var retard = 0;
        casts.forEach(function (e) {
          var plan = x.debut, k;
          if (e.t > x.debut) { k = Math.floor((e.t - x.debut) / Math.max(0.5, x.intervalle) + 1e-6); plan = x.debut + k * Math.max(0.5, x.intervalle); }
          retard = Math.max(retard, e.t - plan);
        });
        if (retard > 1.2) alertes.push('Retardée jusqu\'à ' + s1(retard) + ' par le mana ou une autre compétence.');
      }
      var ligne = el('div', { class: 'cp-ligne' + (x.id === sel ? ' sel' : '') },
        el('button', { type: 'button', class: 'cp-lt', 'aria-label': def.nom + ', ' + resume(x) + ', ' + casts.length + ' lancers', on: { click: function () { AG.son.jouer('clic'); choisir(x.id); } } },
          el('b', {}, AG.competences.embleme(def.id, 22), el('span', { style: 'min-width:0;overflow:hidden;text-overflow:ellipsis', text: def.nom })),
          el('small', { text: resume(x) })),
        piste,
        el('div', { class: 'ligne entre', style: 'font-size:12.5px;color:var(--encre2)' }, el('span', { text: frequence(mm, poss) + ' · environ ' + (Math.round(mm.moy * 2) / 2 + '').replace('.', ',') + (mm.moy > 1.25 ? ' lancers' : ' lancer') + ' par combat' }), def.pose ? el('span', { text: 'pose ' + nomEtat(def.pose) }) : def.consomme ? el('span', { text: 'consomme ' + nomEtat(def.consomme) }) : null),
        alertes.map(function (a) { return el('div', { class: 'cp-alerte', text: a }); }));
      boite.appendChild(ligne);
    });
    boite.appendChild(el('div', { class: 'cp-leg' },
      el('span', {}, el('i'), 'Lancer'), el('span', {}, el('i', { class: 'r' }), 'Recharge'),
      el('span', {}, el('i', { class: 'c' }), 'Combo réussi'), el('span', {}, el('i', { class: 'v' }), 'À vide'),
      el('span', {}, el('i', { class: 'e' }), 'État posé')));
    boite.appendChild(el('div', { style: 'font-size:14px;color:var(--encre2);line-height:1.25', text: 'Moyenne de ' + prev.n + ' combats simulés contre ' + (refNom || 'un adversaire') + (refNom === 'Mannequin' ? ' (il n\'attaque pas et ne se défend pas)' : '') + ', combat de ' + s1(prev.duree) + ' en moyenne. La frise montre le combat le plus proche de cette moyenne ; les nombres sont des moyennes.' }));
    return boite;
  }


  // ---------- liens entre compétences (état posé, lu, prolongé) et combos
  function partenairesEquipes(cfg, id) {
    var L = AG.competences.liens(id), ids = {}; if (!L || !cfg) return [];
    L.lecteurs.concat(L.poseurs).forEach(function (x) { ids[x] = 1; });
    return cfg.filter(function (x) { return ids[x.id] && x.id !== id; }).map(function (x) { return x.id; });
  }
  function aller(id) {
    var n = document.getElementById('cp-c-' + id); if (!n) return;
    AG.son.jouer('clic'); n.scrollIntoView({ behavior: 'smooth', block: 'center' });
    n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash');
  }
  function puce(id, connuesIds) {
    var d = AG.competences.liste[id], inc = !connuesIds[id];
    return el('button', { type: 'button', class: 'cp-lien' + (inc ? ' inconnue' : ''), 'aria-label': d.nom + (inc ? ' (pas encore débloquée)' : ''), on: { click: function () { aller(id); } } },
      AG.competences.embleme(id, 26), el('span', { text: d.nom }));
  }
  function ptEtat(etat, plein) { return el('i', { class: 'cp-pt' + (plein ? '' : ' creux'), style: '--c:' + coulEtat(etat) }); }
  function liensBloc(def, connuesIds) {
    var L = AG.competences.liens(def.id), lignes = [], X = AG.competences.liste;
    function ligne(pt, texte, suite, ids) {
      var r = el('div', { class: 'cp-lien-l' }, pt, el('span', { class: 'cp-lien-t', text: texte }));
      if (ids.length) { r.appendChild(el('span', { class: 'cp-fleche', 'aria-hidden': 'true', text: suite })); ids.forEach(function (i) { r.appendChild(puce(i, connuesIds)); }); }
      return r;
    }
    if (L.pose) {
      var verbes = { consomme: [], selon: [], prolonge: [] };
      L.lecteurs.forEach(function (i) { var x = X[i]; (x.consomme === L.pose ? verbes.consomme : x.selon === L.pose ? verbes.selon : verbes.prolonge).push(i); });
      var base = 'Pose ' + nomEtat(L.pose) + (L.duree ? ' (' + s1(L.duree) + ')' : '');
      if (!L.lecteurs.length) lignes.push(ligne(ptEtat(L.pose, true), base, '', []));
      else {
        if (verbes.consomme.length) lignes.push(ligne(ptEtat(L.pose, true), base + ' → consommé par', '', verbes.consomme));
        if (verbes.selon.length) lignes.push(ligne(ptEtat(L.pose, true), (verbes.consomme.length ? 'Sert aussi à' : base + ' → exploité par'), '', verbes.selon));
        if (verbes.prolonge.length) lignes.push(ligne(ptEtat(L.pose, true), (verbes.consomme.length || verbes.selon.length ? 'Peut être prolongé par' : base + ' → prolongé par'), '', verbes.prolonge));
      }
    }
    if (L.consomme) lignes.push(ligne(ptEtat(L.consomme, false), 'Consomme ' + nomEtat(L.consomme) + (L.poseurs.length ? ' ← posé par' : ' (aucune autre compétence ne le pose)'), '', L.poseurs));
    if (L.selon) lignes.push(ligne(ptEtat(L.selon, false), 'Change selon ' + nomEtat(L.selon) + ', sans le consommer' + (L.poseurs.length ? ' ← posé par' : ''), '', L.poseurs));
    if (L.prolonge) lignes.push(ligne(ptEtat(L.prolonge[0], false), 'Prolonge ' + L.prolonge.map(nomEtat).join(' et ') + (L.poseurs.length ? ' ← posé par' : ''), '', L.poseurs));
    return lignes.length ? el('div', { class: 'cp-liens' }, lignes) : null;
  }
  function manaBloc(p, cfg, prev, defense) {
    var cbt = R.combattant(p, { defense: defense }), f = AG.combat.derive(cbt), duree = prev.duree || 90, tot = 0;
    cfg.forEach(function (x) { var d = AG.competences.liste[x.id]; if (d) tot += d.mana * (prev.moy && prev.moy[x.id] ? prev.moy[x.id].moy : (prev.par[x.id] || []).length); });
    var dep = tot / duree * 30, reg = f.regenMana * 30, ratio = reg > 0 ? dep / reg : 0;
    var msg = ratio > 1.05 ? 'Tu dépenses plus que tu ne régénères : des lancers seront retardés par le mana.' : ratio < 0.55 ? 'Du mana dort : tu peux équiper des compétences plus gourmandes.' : 'Dépense et régénération sont bien équilibrées.';
    return el('section', { class: 'parch cp-bloc', 'aria-label': 'Mana par tranche de 30 secondes' },
      el('div', { class: 'cp-titre' }, el('h2', { class: 'gotique', text: 'Mana' }), el('span', { class: 'doux', style: 'font-size:14px', text: 'par tranche de 30 s' })),
      el('div', { class: 'ligne entre', style: 'font-size:15px' }, el('span', {}, el('b', { text: U.fmt(Math.round(dep)) }), ' dépensés'), el('span', {}, el('b', { text: U.fmt(Math.round(reg)) }), ' régénérés')),
      ui.jauge(Math.min(1, ratio) * 100, 100, ratio > 1.05 ? 'rouge' : ratio > 0.85 ? 'doree' : 'bleue'),
      el('span', { class: 'doux', style: 'font-size:14px', text: msg }));
  }
  function filtres(loc, rafraichir) {
    var F = AG.competences.FAMILLES, ids = ['toutes'].concat(Object.keys(F));
    return el('div', { class: 'cp-filtres', role: 'group', 'aria-label': 'Filtrer par famille' }, ids.map(function (id) {
      return el('button', { type: 'button', class: 'cp-chip', 'aria-pressed': (loc.filtre || 'toutes') === id ? 'true' : 'false', on: { click: function () { AG.son.jouer('clic'); loc.filtre = id; rafraichir(); } } },
        id === 'toutes' ? null : el('i', { style: 'background:' + F[id].clair }), el('span', { text: id === 'toutes' ? 'Toutes' : F[id].nom }));
    }));
  }

  function carteComp(p, def, cfg, plein, rechMul, actions, connuesIds, ref) {
    var niv = R.nivComp(p, def.id), cout = AG.competences.coutAmelioration(def.id, niv), equipee = !!cfg && cfg.some(function (x) { return x.id === def.id; });
    var pills = [];
    if (def.pose) pills.push(el('span', { class: 'cp-pill', style: 'background:' + coulEtat(def.pose), text: 'Pose ' + nomEtat(def.pose) }));
    if (def.consomme) pills.push(el('span', { class: 'cp-pill cons', style: '--c:' + coulEtat(def.consomme), text: 'Consomme ' + nomEtat(def.consomme) }));
    var btnUp;
    if (cout == null) btnUp = ui.bouton('Niveau max', { style: 'fer', desactive: true });
    else {
      btnUp = ui.bouton(null, { style: 'or', desactive: AG.etat.or < cout, surClic: function () {
        if (R.ameliorerComp(p, def.id)) { AG.son.jouer('niveau'); ui.toast(def.nom + ' passe au niveau ' + (niv + 1) + '.'); AG.rafraichir(); }
        else ui.toast('Il te manque ' + U.fmt(cout - AG.etat.or) + ' pièces d\'or.');
      } });
      btnUp.appendChild(el('span', { text: 'Améliorer' })); btnUp.appendChild(ui.prix(cout));
    }
    var btns = [];
    if (cfg) {
      btns.push(ui.bouton(equipee ? 'Retirer' : 'Équiper', { style: 'fer', desactive: !equipee && plein, surClic: function () { actions.basculer(def.id); } }));
    }
    var part = equipee ? partenairesEquipes(cfg, def.id) : [];
    return el('article', { class: 'parch cp-carte' + (equipee ? ' choisi' : ''), id: 'cp-c-' + def.id },
      el('div', { class: 'cp-carte-t' },
        el('span', { class: 'cp-ico', style: 'background:none' }, AG.competences.embleme(def.id, 46)),
        el('div', { class: 'grandir col', style: 'gap:1px;min-width:0' },
          el('div', { class: 'ligne entre', style: 'align-items:baseline;gap:6px' }, el('span', { class: 'gotique cp-nom', text: def.nom }), el('b', { style: 'white-space:nowrap;font-size:14.5px', text: 'Niv. ' + niv + ' / ' + def.nivMax })),
          el('span', { style: 'font-size:14px', class: 'doux', text: 'Mana ' + def.mana + ' · Recharge ' + s1(def.recharge * rechMul) + (equipee ? ' · équipée' : '') }))),
      el('div', { class: 'ligne', style: 'gap:6px;flex-wrap:wrap' }, pills, el('span', { class: 'cp-pill fam' + (def.famille === 'bonus' || def.famille === 'defense' ? ' clr' : ''), style: 'background:' + AG.competences.FAMILLES[def.famille].clair, text: AG.competences.FAMILLES[def.famille].nom }),
        part.length ? el('span', { class: 'cp-combo', text: 'Combo' }) : null),
      part.length ? el('span', { class: 'cp-combo-avec', text: 'Équipée avec ' + part.map(function (i) { return AG.competences.liste[i].nom; }).join(', ') + '.' }) : null,
      el('p', { text: AG.competences.description(def.id, niv) }),
      liensBloc(def, connuesIds),
      ref ? el('div', { class: 'cp-est', text: 'Valeur estimée : ' + texteValeur(def, valeurComp(p, def, ref), ref) }) : null,
      el('div', { class: cfg ? 'cp-act' : 'col' }, btns, btnUp),
      cfg && !equipee && plein ? el('span', { class: 'doux', style: 'font-size:14px;margin-top:-3px', text: 'Emplacements pleins : retire une compétence d\'abord.' }) : null);
  }

  function carteVerrou(def) {
    return el('article', { class: 'bois cp-carte verrou' },
      el('div', { class: 'cp-carte-t' },
        el('span', { class: 'cp-ico', style: 'position:relative' }, AG.competences.embleme(def.id, 46), el('span', { class: 'cp-cad' }, ui.icone('cadenas', 18, '#F6E8C8'))),
        el('div', { class: 'grandir col', style: 'gap:1px;min-width:0' },
          el('span', { class: 'gotique', style: 'font-size:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', text: def.nom }),
          el('span', { style: 'font-size:14.5px;font-weight:700;color:var(--or)', text: 'Boss de l\'étage ' + 10 * (def.ordre - 3) }))));
  }

  var NOMS_COND = [['etat:marque', 'Il est Marqué'], ['etat:gele', 'Il est Gelé'], ['etat:brise', 'Il est Brisé'], ['etat:enflamme', 'Il est Enflammé'],
    ['pv:0.3', 'Ma vie sous 30 %'], ['pv:0.5', 'Ma vie sous 50 %'], ['pv:0.7', 'Ma vie sous 70 %'], ['advpv:0.25', 'Sa vie sous 25 %'], ['advpv:0.4', 'Sa vie sous 40 %'], ['incante:', 'Il incante'], ['etourdi:', 'Il est étourdi']];
  function cleCond(c) { return c ? c.t + ':' + (c.v == null ? '' : c.v) : ''; }
  /** Condition de lancer d'une compétence en automatique (facultative). */
  function blocCondition(xs, def, cfg, appliquer) {
    var cur = cleCond(xs.cond), boite = el('details', { class: 'cp-cond-d', open: xs.cond ? true : null }), liste = el('div', { class: 'cp-cond' });
    function chip(cle, texte, cond) {
      return el('button', { type: 'button', class: 'cp-chip', 'aria-pressed': cur === cle ? 'true' : 'false', text: texte, on: { click: function () { AG.son.jouer('clic'); if (cond) xs.cond = cond; else delete xs.cond; appliquer(); } } });
    }
    liste.appendChild(chip('', 'Aucune', null));
    NOMS_COND.forEach(function (x) { var i = x[0].indexOf(':'), t = x[0].slice(0, i), v = x[0].slice(i + 1); liste.appendChild(chip(x[0], x[1], { t: t, v: v === '' ? null : (t === 'etat' ? v : Number(v)) })); });
    cfg.filter(function (y) { return y.id !== xs.id; }).forEach(function (y) { liste.appendChild(chip('apres:' + y.id, 'Après ' + AG.competences.liste[y.id].nom, { t: 'apres', v: y.id })); });
    if (def.consomme) liste.appendChild(chip('vide:', 'Même sans ' + nomEtat(def.consomme), { t: 'vide', v: null }));
    var txt = AG.analyse && AG.analyse.texteCond ? AG.analyse.texteCond(xs.cond) : null;
    var chev = ui.icone('fleche', 20); chev.setAttribute('class', 'cp-cond-chev');
    boite.appendChild(el('summary', { class: 'cp-cond-s' }, el('span', { class: 'cp-cond-t' }, el('b', { text: 'Condition de lancer' }), el('span', { text: (txt ? txt : 'aucune') + (xs.cond ? '' : ' · touche pour en ajouter une') })), chev));
    boite.appendChild(liste);
    boite.appendChild(el('span', { class: 'cp-aide', style: 'display:block;margin-top:6px' }, ui.texteT ? ui.texteT(def.consomme
      ? 'Sans condition, elle attend l\'état {combo|à consommer} tant qu\'une compétence qui le pose est équipée et prête dans les ' + (AG.combat.R.ATTENTE_POSEUR || 4) + ' s. Elle ne part jamais à vide si un poseur arrive.'
      : 'Sans condition, elle part dès qu\'elle est prête (selon sa {priorité}). La condition ne vaut qu\'en mode automatique.') : 'La condition ne vaut qu\'en mode automatique.'));
    return boite;
  }
  /** État du réglage chargé : { actif, nom, modifie (différent de la version enregistrée), usages (désignations qui utilisent la version enregistrée) }. */
  function etatPreset(p) {
    var L = R.presets(p), a = p.comps.actif;
    if (a < 0 || !L[a] || !L[a].liste) return { actif: -1, modifie: false, usages: [] };
    var cur = JSON.stringify(R.copieListe(R.validerComps(p, p.comps.equipees))), sav = JSON.stringify(R.copieListe(L[a].liste));
    return { actif: a, nom: L[a].nom, modifie: cur !== sav, usages: Object.keys(R.USAGES).filter(function (u) { return p.comps.usage[u] === a; }) };
  }
  var NOM_USAGE = { tour: 'la tour', attaque: 'l\'arène (attaque)', defense: 'la défense' };
  /** Enregistre le réglage en cours dans l'emplacement i (nom facultatif). */
  function enregistrer(p, i, nom) { R.rangerPreset(p, i, nom); AG.son.jouer('ok'); }
  /** « Enregistrer sous… » : un nom et un emplacement parmi les six (confirmation avant d'écraser un autre réglage). */
  function enregistrerSous(p, rafraichir) {
    var L = R.presets(p), a = p.comps.actif, premier = -1;
    L.forEach(function (x, i) { if (premier < 0 && !x.liste) premier = i; });
    var champ = el('input', { type: 'text', maxlength: '18', value: a >= 0 ? L[a].nom : (premier >= 0 ? L[premier].nom : 'Mon réglage'), 'aria-label': 'Nom du réglage', style: 'width:100%;min-height:44px;font-size:17px;padding:0 10px;border-radius:8px;border:2px solid var(--or3);background:var(--ivoire);color:var(--encre)' });
    var m, grille = el('div', { class: 'col', style: 'gap:6px' }, L.map(function (x, i) {
      function faire() { var n = String(champ.value || '').trim().slice(0, 18) || x.nom; enregistrer(p, i, n); m.fermer(); ui.toast('Enregistré dans l\'emplacement ' + (i + 1) + ' : « ' + n + ' ».'); rafraichir(); }
      return ui.bouton((i + 1) + ' · ' + (x.liste ? x.nom + (i === a ? ' (chargé)' : ' (écraser)') : 'Emplacement libre'), { style: x.liste ? 'fer' : 'or', petit: true, large: true,
        surClic: function () { if (x.liste && i !== a) ui.confirmer('Écraser « ' + x.nom + ' » par ton réglage en cours ?', faire, { titre: 'Écraser', oui: 'Écraser' }); else faire(); } });
    }));
    m = ui.modale({ titre: 'Enregistrer sous…', corps: [el('label', { style: 'font-weight:700', text: 'Nom du réglage' }), champ, el('span', { class: 'doux', style: 'font-size:14px', text: 'Choisis l\'emplacement où le ranger.' }), grille], actions: [{ texte: 'Annuler', style: 'fer' }] });
  }
  /** Barre compacte du réglage chargé : son nom, « modifié, non enregistré », et les boutons Enregistrer / Enregistrer sous. */
  function barrePreset(p, rafraichir) {
    var e = etatPreset(p), L = R.presets(p);
    var etat = e.actif < 0 ? 'Aucun réglage enregistré chargé' : e.modifie ? [el('b', { text: e.nom }), ' · ', el('span', { class: 'cp-modif', text: 'modifié, non enregistré' })] : [el('b', { text: e.nom }), ' · enregistré'];
    var note = e.actif >= 0 && e.modifie && e.usages.length ? 'Pour ' + e.usages.map(function (u) { return NOM_USAGE[u]; }).join(' et ') + ', la version enregistrée reste utilisée tant que tu n\'enregistres pas.' : null;
    return el('section', { class: 'parch cp-barre', 'aria-label': 'Réglage chargé' },
      el('div', { class: 'cp-barre-t' }, el('span', null, T_('préréglage', 'Réglage'), ' : ', etat), note ? el('span', { class: 'doux', style: 'font-size:14px', text: note }) : null),
      el('div', { class: 'grille2' },
        ui.bouton('Enregistrer', { style: e.actif >= 0 && e.modifie ? 'or' : 'fer', petit: true, desactive: e.actif < 0 || !e.modifie, surClic: function () { enregistrer(p, e.actif); ui.toast('« ' + e.nom + ' » enregistré.'); rafraichir(); } }),
        ui.bouton('Enregistrer sous…', { style: 'fer', petit: true, surClic: function () { enregistrerSous(p, rafraichir); } })));
  }
  function T_(mot, lib) { return ui.terme ? ui.terme(mot, lib) : el('span', { text: lib || mot }); }
  /** Réglages nommés (section repliée « Mes réglages ») : un toucher charge un réglage (avec confirmation si le réglage en cours a des modifications non enregistrées). */
  function blocPresets(p, rafraichir) {
    var L = R.presets(p), actif = p.comps.actif, corps = el('div', { class: 'col', style: 'gap:8px' }), grille = el('div', { class: 'cp-pre' });
    function marques(i) {
      var m = []; Object.keys(R.USAGES).forEach(function (u) { if (p.comps.usage[u] === i && L[i].liste) m.push(u === 'tour' ? 'Tour' : u === 'attaque' ? 'Attaque' : 'Défense'); });
      return m.join(' · ');
    }
    function charger(i) { R.chargerPreset(p, i); loc.sel = null; ui.toast('« ' + L[i].nom + ' » chargé.'); rafraichir(); }
    L.forEach(function (s, i) {
      var vide = !s.liste, m = marques(i);
      grille.appendChild(el('button', { type: 'button', class: vide ? 'vide' : '', 'aria-pressed': i === actif ? 'true' : 'false', 'aria-label': s.nom + (vide ? ', vide : touche pour y ranger ton réglage' : '') + (m ? ', ' + m : ''),
        on: { click: function () {
          AG.son.jouer('clic');
          if (vide) { R.rangerPreset(p, i); ui.toast('Ton réglage est rangé dans « ' + s.nom + ' ».'); rafraichir(); return; }
          var e = etatPreset(p);
          if (e.actif >= 0 && e.modifie) {
            // modifications en cours : on ne les écrase pas sans demander
            ui.modale({ titre: 'Modifications non enregistrées', colonne: true,
              corps: '« ' + e.nom + ' » a des modifications que tu n\'as pas enregistrées. Charger « ' + s.nom + ' » les ferait disparaître.',
              actions: [{ texte: 'Enregistrer, puis charger', surClic: function () { enregistrer(p, e.actif); charger(i); } }, { texte: 'Charger sans enregistrer', style: 'fer', surClic: function () { charger(i); } }, { texte: 'Annuler', style: 'fer' }] });
            return;
          }
          charger(i);
        } } }, el('span', { text: vide ? 'Vide' : s.nom }), el('small', { text: vide ? s.nom : (m || (s.liste.length + ' compét.')) })));
    });
    corps.appendChild(grille);
    corps.appendChild(el('span', { class: 'cp-aide', text: 'Touche un réglage pour le charger ; touche « Vide » pour y ranger ton réglage actuel. Tes modifications ne sont rangées que si tu touches « Enregistrer ».' }));
    if (actif >= 0) {
      corps.appendChild(el('div', { class: 'cp-ref', role: 'group', 'aria-label': 'Usage du réglage chargé' }, Object.keys(R.USAGES).map(function (u) {
        var on = p.comps.usage[u] === actif;
        return el('button', { type: 'button', class: 'cp-chip', 'aria-pressed': on ? 'true' : 'false', text: u === 'tour' ? 'Pour la tour' : u === 'attaque' ? 'Pour l\'arène (attaque)' : 'Pour la défense', on: { click: function () { AG.son.jouer('clic'); R.designer(p, u, on ? -1 : actif); rafraichir(); } } });
      })));
      corps.appendChild(el('div', { class: 'grille2' },
        ui.bouton('Renommer', { style: 'fer', surClic: function () {
          var champ = el('input', { type: 'text', maxlength: '18', value: L[actif].nom, 'aria-label': 'Nom du réglage', style: 'width:100%;min-height:44px;font-size:17px;padding:0 10px;border-radius:8px;border:2px solid var(--or3);background:var(--ivoire);color:var(--encre)' });
          ui.modale({ titre: 'Renommer', corps: champ, actions: [{ texte: 'Annuler', style: 'fer' }, { texte: 'Valider', surClic: function () { var n = String(champ.value || '').trim().slice(0, 18); if (n) { L[actif].nom = n; AG.sauver(); rafraichir(); } } }] });
        } }),
        ui.bouton('Vider', { style: 'fer', surClic: function () { ui.confirmer('Vider « ' + L[actif].nom + ' » ? Ton réglage en cours ne change pas.', function () { var i = actif; L[i].liste = null; Object.keys(R.USAGES).forEach(function (u) { if (p.comps.usage[u] === i) R.designer(p, u, -1); }); p.comps.actif = -1; AG.sauver(); rafraichir(); }, { titre: 'Vider', oui: 'Vider' }); } })));
    }
    var e = etatPreset(p), nbR = L.filter(function (x) { return x.liste; }).length;
    return ui.section('reglages', 'Mes réglages', corps, { resume: nbR + (nbR > 1 ? ' réglages rangés' : ' réglage rangé') + ' sur ' + L.length + (e.actif >= 0 ? ' · « ' + e.nom + ' » chargé' + (e.modifie ? ', modifié' : '') : '') });
  }

  var loc = null, garderLoc = false;
  AG.ecran('competences', {
    nav: null,
    quitter: function () { if (garderLoc) garderLoc = false; else loc = null; },
    rendre: function (v, prm) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      if (!loc) loc = { reglage: prm && prm.reglage === 'defense' ? 'defense' : 'attaque', sel: null };
      var defense = loc.reglage === 'defense', existe = !defense || !!p.comps.defense;
      var N = R.emplacements(p);
      var cfg = existe ? R.validerComps(p, defense ? p.comps.defense : p.comps.equipees) : null;
      if (cfg) cfg.forEach(function (x) { if (!(x.debut >= 0)) x.debut = 0; if (!(x.intervalle >= 0)) x.intervalle = 0; if (!(x.prio > 0)) x.prio = 99; if (!x.mode) x.mode = 'auto'; });
      if (cfg) renum(cfg);
      if (!cfg || !cfg.some(function (x) { return x.id === loc.sel; })) loc.sel = cfg && cfg.length ? cfg[0].id : null;
      var connues = R.connues(p), plein = !!cfg && cfg.length >= N;
      var refsL = refsComp(p); if (!(loc.ref >= 0 && loc.ref < refsL.length)) loc.ref = 0;
      var refCourante = refsL[loc.ref];
      var prev = cfg ? previsions(p, defense, refCourante.b ? refCourante : null) : { rech: AG.combat.derive(R.combattant(p, { usage: 'aucun' })).recharge, par: {}, moy: {}, duree: 90, n: 0 };
      var refs = {};
      function ecrire(liste) { if (liste) { if (defense) p.comps.defense = liste; else p.comps.equipees = liste; } AG.sauver(); }   // le réglage chargé n'est plus écrasé : « Enregistrer » est explicite
      function rafraichir() { AG.rafraichir(); }

      AG.ajouter(v, ui.entete('Compétences', { retour: true, droite: ui.bourse() }));
      v.appendChild(el('div', { style: 'margin:12px 16px 0;flex-shrink:0' }, ui.onglets([{ id: 'attaque', texte: 'Attaque' }, { id: 'defense', texte: 'Défense en arène' }], defense ? 'defense' : 'attaque', function (id) { loc.reglage = id; loc.sel = null; rafraichir(); })));
      v.appendChild(el('p', { class: 'doux', style: 'margin:8px 16px 0;font-size:14.5px;flex-shrink:0', text: defense
        ? (existe ? 'Ce réglage se bat à ta place quand un autre joueur t\'attaque en arène.' : 'Pour l\'instant, ta défense en arène suit ton réglage d\'attaque.')
        : 'Ce réglage sert dans la tour, au mannequin et quand tu attaques en arène.' }));

      if (!existe) {
        v.appendChild(el('section', { class: 'parch cp-bloc' },
          el('span', { style: 'font-size:15.5px', text: 'Tu peux lui donner un réglage à part : autres compétences, autres timers, pensés pour résister plutôt que pour attaquer.' }),
          ui.bouton('Créer un réglage de défense', { large: true, surClic: function () { p.comps.defense = U.copie(R.validerComps(p, p.comps.equipees)); AG.sauver(); rafraichir(); } })));
      } else {
        // --- emplacements : les compétences équipées d'abord
        v.appendChild(el('div', { class: 'cp-titre', style: 'padding:14px 16px 0;flex-shrink:0' }, el('h2', { class: 'titre t3', text: 'Équipées' }), el('span', { class: 'doux', style: 'font-size:15px', text: cfg.length + ' sur ' + N + ' emplacements' })));
        var slots = el('div', { class: 'cp-slots' + (N >= 5 ? ' n5' : ''), style: 'grid-template-columns:repeat(' + N + ',minmax(0,1fr));padding-top:8px;flex-shrink:0' });
        for (var i = 0; i < N; i++) {
          var x = cfg[i];
          if (!x) { slots.appendChild(el('button', { type: 'button', class: 'cp-slot libre', 'aria-label': 'Emplacement libre', on: { click: function () { AG.son.jouer('clic'); ui.toast('Choisis une compétence dans la liste plus bas.'); if (refs.liste) refs.liste.scrollIntoView({ behavior: 'smooth', block: 'start' }); } } }, ui.icone('plus', 22, '#E3D0A6'), el('span', { text: 'Libre' }))); continue; }
          (function (x) {
            var def = AG.competences.liste[x.id];
            var lib = el('em', { text: x.mode === 'timer' ? 'Timer' : 'Auto ' + x.prio + (x.cond ? ' *' : '') });
            slots.appendChild(el('button', { type: 'button', class: 'bois cp-slot' + (x.id === loc.sel ? ' choisi' : '') + (partenairesEquipes(cfg, x.id).length ? ' combo' : ''), 'aria-pressed': x.id === loc.sel ? 'true' : 'false', on: { click: function () { AG.son.jouer('clic'); loc.sel = x.id; rafraichir(); } } },
              AG.competences.embleme(def.id, 34), el('span', { text: def.nom }), lib));
          })(x);
        }
        v.appendChild(slots);
        // réglage chargé (compact) et avertissement si le réglage est manifestement mauvais
        refs.barreBox = el('div', { style: 'display:flex;flex-direction:column;flex-shrink:0' });
        refs.avertBox = el('div', { style: 'display:flex;flex-direction:column;flex-shrink:0' });
        refs.majBarre = function (pr) {
          AG.vider(refs.barreBox); AG.vider(refs.avertBox);
          if (!defense) refs.barreBox.appendChild(barrePreset(p, rafraichir));
          var dg = diagnostic(p, cfg, pr, refsL);
          if (dg) refs.avertBox.appendChild(el('section', { class: 'parch cp-avert', role: 'note', 'aria-label': 'Avertissement sur ce réglage' },
            el('b', { class: 'gotique', style: 'font-size:20px;color:var(--rouge2)', text: 'Ce réglage risque de mal se battre' }),
            el('ul', null, dg.raisons.map(function (t) { return el('li', { text: t }); })),
            dg.p != null && dg.adv ? el('span', { style: 'font-size:14.5px;font-weight:700' }, 'Estimation rapide : environ ' + Math.round(dg.p * 100) + ' % de victoires contre « ' + dg.adv.nom + ' » (sur 40 combats)' + (dg.pDefaut != null && dg.pDefaut > dg.p + 0.1 ? ' ; le réglage de départ de la classe en gagnerait environ ' + Math.round(dg.pDefaut * 100) + ' %.' : '.')) : null));
        };
        refs.majBarre(prev);
        v.appendChild(refs.barreBox); v.appendChild(refs.avertBox);

        // --- réglage de la compétence choisie
        var xs = cfg.filter(function (x) { return x.id === loc.sel; })[0];
        if (xs) {
          var def = AG.competences.liste[xs.id], rechEff = def.recharge * prev.rech;
          var ed = el('section', { class: 'parch cp-bloc', 'aria-label': 'Réglage de ' + def.nom });
          ed.appendChild(el('div', { class: 'col', style: 'gap:2px' }, el('h2', { class: 'gotique', style: 'margin:0;font-size:25px;color:var(--rouge2)', text: def.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: 'Recharge ' + s1(rechEff) + ' · mana ' + def.mana }),
            partenairesEquipes(cfg, def.id).length ? el('span', { class: 'ligne', style: 'gap:6px;flex-wrap:wrap;font-size:14px' }, el('span', { class: 'cp-combo', text: 'Combo' }), el('span', { text: 'avec ' + partenairesEquipes(cfg, def.id).map(function (i) { return AG.competences.liste[i].nom; }).join(', ') })) : null));
          ed.appendChild(el('div', { class: 'cp-seg' },
            el('button', { type: 'button', text: 'Automatique', 'aria-pressed': xs.mode !== 'timer' ? 'true' : 'false', on: { click: function () {
              if (xs.mode !== 'timer') return; xs.mode = 'auto'; xs.prio = 99; renum(cfg); ecrire(cfg); rafraichir(); } } }),
            el('button', { type: 'button', text: 'Timer', 'aria-pressed': xs.mode === 'timer' ? 'true' : 'false', on: { click: function () {
              if (xs.mode === 'timer') return; xs.mode = 'timer'; if (!(xs.intervalle > 0)) { xs.debut = 2; xs.intervalle = Math.ceil(rechEff / 0.5) * 0.5; } renum(cfg); ecrire(cfg); rafraichir(); } } })));
          if (xs.mode !== 'timer') {
            var a = autos(cfg), rang = a.indexOf(xs);
            function bouger(dir) { var j = rang + dir, y = a[j]; if (!y) return; var tmp = xs.prio; xs.prio = y.prio; y.prio = tmp; renum(cfg); ecrire(cfg); rafraichir(); }
            var haut = ui.bouton(null, { style: 'fer', petit: true, desactive: rang <= 0, classe: 'cp-pas', surClic: function () { bouger(-1); } }), bas = ui.bouton(null, { style: 'fer', petit: true, desactive: rang >= a.length - 1, classe: 'cp-pas', surClic: function () { bouger(1); } });
            var ih = ui.icone('retour', 22); ih.style.transform = 'rotate(90deg)'; var ib = ui.icone('retour', 22); ib.style.transform = 'rotate(-90deg)';
            haut.appendChild(ih); bas.appendChild(ib); haut.setAttribute('aria-label', 'Monter dans la priorité'); bas.setAttribute('aria-label', 'Descendre dans la priorité');
            ed.appendChild(el('div', { class: 'ligne' }, el('span', { class: 'grandir', style: 'font-size:16px;font-weight:500', text: 'Priorité ' + xs.prio + ' sur ' + a.length }), haut, bas));
            ed.appendChild(el('span', { class: 'doux', style: 'font-size:14px', text: 'Part dès qu\'elle est rechargée et que le mana suffit. La priorité 1 passe avant les autres.' }));
            ed.appendChild(blocCondition(xs, def, cfg, function () { renum(cfg); ecrire(cfg); rafraichir(); }));
          } else {
            var alerte = el('div', { class: 'cp-alerte' });
            var vD = el('span', { class: 'cp-val', text: s1d(xs.debut) }), vI = el('span', { class: 'cp-val', text: s1d(xs.intervalle) });
            var majAlerte = function () { alerte.textContent = xs.intervalle < rechEff - 0.05 ? 'Plus court que la recharge (' + s1(rechEff) + ') : le lancer partira à la fin de la recharge.' : ''; };
            var maj = function () { vD.textContent = s1d(xs.debut); vI.textContent = s1d(xs.intervalle); majAlerte(); ecrire(); refs.majFrise(); };
            var changer = function (champ, delta, min, max) { return function () { var n = Math.round((xs[champ] + delta) * 2) / 2; n = U.borner(n, min, max); if (n === xs[champ]) return; xs[champ] = n; maj(); }; };
            ed.appendChild(el('div', { class: 'ligne', style: 'gap:8px' }, el('span', { class: 'grandir', style: 'font-size:16px;font-weight:500', text: 'Premier lancer' }), pasBouton('−', 'Avancer le premier lancer', changer('debut', -0.5, 0, 60)), vD, pasBouton('+', 'Retarder le premier lancer', changer('debut', 0.5, 0, 60))));
            ed.appendChild(el('div', { class: 'ligne', style: 'gap:8px' }, el('span', { class: 'grandir', style: 'font-size:16px;font-weight:500', text: 'Puis toutes les' }), pasBouton('−', 'Raccourcir l\'intervalle', changer('intervalle', -0.5, 0.5, 60)), vI, pasBouton('+', 'Allonger l\'intervalle', changer('intervalle', 0.5, 0.5, 60))));
            ed.appendChild(alerte); majAlerte();
            ed.appendChild(el('span', { class: 'cp-aide', text: 'Astuce : maintiens − ou + appuyé pour aller plus vite. Les timers passent avant les compétences automatiques.' }));
          }
          v.appendChild(ed);
        }

        // --- frise
        var chx = el('div', { class: 'col', style: 'gap:8px' }, el('h3', { class: 'gotique', style: 'margin:0;font-size:21px', text: 'Contre qui ?' }),
          el('div', { class: 'cp-ref', role: 'group', 'aria-label': 'Adversaire de référence' }, refsL.map(function (r, i) {
            return el('button', { type: 'button', class: 'cp-chip', 'aria-pressed': i === loc.ref ? 'true' : 'false', text: r.court || r.nom, on: { click: function () { AG.son.jouer('clic'); loc.ref = i; rafraichir(); } } });
          })),
          el('span', { class: 'cp-aide', text: 'La frise et la valeur de chaque compétence sont calculées contre cet adversaire (' + refCourante.nom + ').' }));
        refs.friseBox = el('div', { style: 'display:flex;flex-direction:column;flex-shrink:0' });
        refs.majFrise = function () {
          var pr = previsions(p, defense, refCourante.b ? refCourante : null), nv = friseCompetences(p, cfg, pr, loc.sel, function (id) { loc.sel = id; rafraichir(); }, refCourante.nom);
          if (refs.majBarre) refs.majBarre(pr);
          nv.style.margin = '0'; var anc = refs.friseBox.firstChild; if (anc) refs.friseBox.replaceChild(nv, anc); else refs.friseBox.appendChild(nv);
          if (refs.manaBox) { var nm = manaBloc(p, cfg, pr, defense); nm.style.margin = '0'; refs.manaBox.replaceChild(nm, refs.manaBox.firstChild); }
        };
        refs.friseBox.style.margin = '0';
        refs.friseBox.appendChild(friseCompetences(p, cfg, prev, loc.sel, function (id) { loc.sel = id; rafraichir(); }, refCourante.nom)); refs.friseBox.firstChild.style.margin = '0';
        refs.manaBox = el('div', { style: 'margin:0;flex-shrink:0' }, manaBloc(p, cfg, prev, defense)); refs.manaBox.firstChild.style.margin = '0';
        v.appendChild(el('div', { style: 'margin:14px 16px 0;flex-shrink:0' }, ui.section('previsions', 'Prévisions et mana', [chx, refs.friseBox, refs.manaBox], { ouvert: true, resume: 'Frise des lancers contre ' + refCourante.nom })));
        if (!defense) v.appendChild(el('div', { style: 'margin:14px 16px 0;flex-shrink:0' }, blocPresets(p, rafraichir)));

        v.appendChild(el('div', { style: 'padding:14px 16px 0;flex-shrink:0' }, ui.bouton('Essayer sur le mannequin', { large: true, icone: 'mannequin', surClic: ui.garde(function () { essaiMannequin(p, defense); }) })));
        if (!defense && AG.comparer) v.appendChild(el('div', { style: 'padding:10px 16px 0;flex-shrink:0' }, ui.bouton('Comparer deux réglages', { style: 'fer', large: true, surClic: function () { garderLoc = true; AG.comparer.ouvrir(); } })));
        if (defense) v.appendChild(el('div', { class: 'grille2', style: 'padding:12px 16px 0;flex-shrink:0' },
          ui.bouton('Copier l\'attaque', { style: 'fer', surClic: function () { ui.confirmer('Remplacer ton réglage de défense par une copie de ton réglage d\'attaque ?', function () { p.comps.defense = U.copie(R.validerComps(p, p.comps.equipees)); AG.sauver(); rafraichir(); }, { titre: 'Copier l\'attaque', oui: 'Copier' }); } }),
          ui.bouton('Supprimer', { style: 'fer', surClic: function () { ui.confirmer('Supprimer le réglage de défense ? La défense suivra de nouveau ton attaque.', function () { p.comps.defense = null; AG.sauver(); rafraichir(); }, { titre: 'Supprimer', oui: 'Supprimer' }); } })));
      }

      // --- liste des compétences
      var rechMul = prev.rech;
      var tete = el('div', { class: 'cp-titre', style: 'padding:18px 16px 0;flex-shrink:0' }, el('h2', { class: 'titre t2', text: 'Tes compétences' }), el('span', { class: 'doux', style: 'font-size:15px', text: connues.length + ' sur ' + AG.competences.deClasse(p.cls).length }));
      refs.liste = tete; v.appendChild(tete);
      v.appendChild(el('span', { class: 'doux', style: 'padding:2px 16px 0;font-size:14px;flex-shrink:0', text: 'Valeurs estimées : moyenne de ' + NB_GRAINES + ' combats contre ' + (refCourante && refCourante.nom || 'l\'adversaire choisi') + '.' }));
      var actions = { basculer: function (id) {
        var liste = R.validerComps(p, defense ? p.comps.defense : p.comps.equipees);
        var k = -1; liste.forEach(function (x, j) { if (x.id === id) k = j; });
        if (k >= 0) { liste.splice(k, 1); if (loc.sel === id) loc.sel = null; }
        else { if (liste.length >= N) return; liste.push({ id: id, mode: 'auto', prio: 99, debut: 0, intervalle: 0 }); loc.sel = id; }
        renum(liste); ecrire(liste); rafraichir();
      } };
      var connuesIds = {}; connues.forEach(function (d) { connuesIds[d.id] = 1; });
      v.appendChild(filtres(loc, rafraichir));
      var fam = loc.filtre || 'toutes', ok = function (d) { return fam === 'toutes' || d.famille === fam; }, nb = 0;
      var cc = connues.filter(ok), vv = AG.competences.deClasse(p.cls).filter(function (d) { return !connuesIds[d.id] && ok(d); });
      nb = cc.length + vv.length;
      AG.ajouter(v, ui.paginer('comps|' + (loc.reglage || '') + '|' + fam, cc, function (d) { return carteComp(p, d, cfg, plein, rechMul, actions, connuesIds, refCourante); }, 4));
      if (vv.length) v.appendChild(el('div', { style: 'margin:14px 16px 0;flex-shrink:0' }, ui.section('verrous', 'Compétences à débloquer', vv.map(carteVerrou), { matiere: 'bois', resume: vv.length + (vv.length > 1 ? ' compétences, obtenues sur les boss de la tour' : ' compétence, obtenue sur un boss de la tour') })));
      if (!nb) v.appendChild(el('p', { class: 'doux', style: 'margin:14px 16px 0', text: 'Aucune compétence de cette famille dans ta classe.' }));
      v.appendChild(el('div', { style: 'height:22px;flex-shrink:0' }));
    }
  });

  function essaiMannequin(p, defense) {
    garderLoc = true;
    AG.combatUI.jouer({
      titre: 'Mannequin', a: R.combattant(p, { defense: defense }), b: AG.tour.mannequin(),
      spriteA: AG.sprite(p), spriteB: 'e_mannequin', decor: 'entrainement',
      surFin: function (res) {
        var deg = res.a.degats, dps = deg / Math.max(1, res.duree);
        return { lignes: [ui.ligne('Dégâts infligés', U.fmt(deg)), ui.ligne('Dégâts par seconde', U.dec(dps, 1)), el('span', { class: 'doux', style: 'font-size:14px', text: 'Essai libre : ni énergie dépensée, ni récompense.' })] };
      }
    });
  }
})();
