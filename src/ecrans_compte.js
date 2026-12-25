/* Aguerri — compte du joueur sur le serveur du jeu (inscription, connexion, mot de passe, suppression).
   Ces écrans n'apparaissent que si le jeu est servi par son propre serveur (AG.store.mode === 'serveur') ; dans l'artefact, le compte est celui de Claude. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, S = AG.store;

  function champ(o) {
    return el('label', { class: 'col', style: 'gap:4px' }, el('b', { style: 'font-size:15px', text: o.libelle }),
      el('input', { id: o.id, name: o.nom || o.id, type: o.type || 'text', maxlength: o.max || 60, autocomplete: o.auto || 'off', autocapitalize: 'none', spellcheck: 'false', value: o.valeur || '',
        placeholder: o.indice || '', style: 'min-width:0;width:100%;height:48px;padding:0 12px;font-size:18px;font-weight:700;border-radius:8px;border:2px solid var(--or3);background:var(--ivoire);color:var(--encre)' }),
      o.aide ? el('span', { class: 'doux', style: 'font-size:14px', text: o.aide }) : null);
  }
  function val(id) { var n = document.getElementById(id); return n ? n.value : ''; }
  function entrerDansLeJeu() {
    if (AG.social && AG.social.surConnexion) { try { AG.social.surConnexion(); } catch (e) {} }
    AG.aller(AG.etat.persos.length ? 'chambre' : 'bienvenue', null, { racine: true });
  }
  /** Après une inscription ou une connexion réussie : quelle partie garde-t-on ? */
  function apresEntree(res, creation) {
    var locale = AG.etat && AG.etat.persos.length ? AG.etat : null, enLigne = AG.normaliser(res.etat);
    if (enLigne && enLigne.persos.length) {
      var charger = function () { AG.etat = enLigne; S.ecrireLocal(); ui.toast('Partie de ton compte chargée.'); entrerDansLeJeu(); };
      if (locale && locale.graine !== enLigne.graine) {
        var a = enLigne.persos[0], b = locale.persos[0];
        ui.modale({ titre: 'Deux parties', fermable: false, colonne: true,
          corps: 'Ce compte a déjà une partie (' + a.nom + ', rang ' + AG.RANGS[a.rang] + '). La partie jouée sans compte sur cet appareil (' + b.nom + ', rang ' + AG.RANGS[b.rang] + ') sera effacée.',
          actions: [{ texte: 'Charger la partie du compte', surClic: charger },
            { texte: 'Annuler et rester sans compte', style: 'fer', surClic: function () { S.quitterCompte().then(function () { AG.rafraichir(); }); } }] });
      } else charger();
      return;
    }
    if (!AG.etat) AG.etat = AG.nouvelEtat();
    if (locale) { AG.sauver(); S.planifier(100); ui.toast(creation ? 'Compte créé : ta partie y est rattachée.' : 'Ta partie est rattachée à ton compte.'); }
    else ui.toast(creation ? 'Compte créé.' : 'Connecté.');
    entrerDansLeJeu();
  }

  AG.ecran('compte', {
    rendre: function (v, prm) {
      var creation = prm.mode ? prm.mode === 'creation' : S.inscriptions, occupe = false;
      if (!S.inscriptions) creation = false;
      if (S.mode !== 'serveur') { v.appendChild(ui.entete('Compte', { retour: true })); v.appendChild(el('p', { class: 'doux', style: 'margin:16px', text: 'Les comptes ne sont pas disponibles ici.' })); return; }
      var dejaEnJeu = !!(AG.etat && AG.etat.persos.length), erreur = el('p', { id: 'cp-erreur', role: 'alert', style: 'margin:0;color:#8E1F16;font-weight:700;min-height:20px', text: prm.erreur || '' });
      function envoyer(ev) {
        if (ev) ev.preventDefault();
        if (occupe) return;
        var pseudo = val('cp-pseudo').trim(), mdp = val('cp-mdp'), email = creation ? val('cp-email').trim() : '';
        prm.pseudo = pseudo; prm.email = email;
        if (pseudo.length < 3) { erreur.textContent = 'Le pseudo fait au moins 3 caractères.'; return; }
        if (mdp.length < 8) { erreur.textContent = 'Le mot de passe fait au moins 8 caractères.'; return; }
        occupe = true; erreur.textContent = ''; bouton.disabled = true; bouton.textContent = 'Un instant…';
        S.entrerCompte(creation, pseudo, mdp, email).then(function (res) {
          occupe = false;
          if (!res.ok) { bouton.disabled = false; bouton.textContent = creation ? 'Créer mon compte' : 'Me connecter'; erreur.textContent = res.message; return; }
          AG.son.jouer('ok'); apresEntree(res, creation);
        });
      }
      var bouton = el('button', { type: 'submit', class: 'btn or large', text: creation ? 'Créer mon compte' : 'Me connecter' });
      var formulaire = el('form', { class: 'parch col', style: 'margin:12px 16px 0;padding:14px;gap:12px', autocomplete: 'on', on: { submit: envoyer } },
        el('h2', { class: 'gotique', style: 'font-size:26px;margin:0', text: creation ? 'Créer un compte' : 'Se connecter' }),
        el('span', { class: 'doux', text: creation ? 'Un compte garde ta partie en ligne : tu la retrouves sur ton téléphone comme sur ton ordinateur, et tu peux affronter les autres joueurs.' : 'Retrouve ta partie sur cet appareil.' }),
        champ({ id: 'cp-pseudo', nom: 'username', libelle: 'Pseudo', max: 20, auto: 'username', valeur: prm.pseudo || '', aide: creation ? '3 à 20 caractères. Les autres joueurs le verront.' : '' }),
        champ({ id: 'cp-mdp', nom: 'password', libelle: 'Mot de passe', type: 'password', max: 200, auto: creation ? 'new-password' : 'current-password', aide: creation ? 'Au moins 8 caractères.' : '' }),
        creation ? champ({ id: 'cp-email', nom: 'email', libelle: 'E-mail (facultatif)', type: 'email', max: 120, auto: 'email', valeur: prm.email || '', aide: 'Si tu oublies ton mot de passe, il servira à prouver que le compte est à toi.' }) : null,
        erreur, bouton);
      v.appendChild(el('div', { style: 'flex:1;display:flex;flex-direction:column;background:#0d0a10 url(' + AG.img.decor('arene') + ') center top/cover' },
        el('div', { style: 'flex:1;display:flex;flex-direction:column;background:linear-gradient(0deg,#17121C 62%,rgba(23,18,28,.55));padding-bottom:18px' },
          dejaEnJeu ? ui.entete('Compte', { retour: true }) : el('h1', { class: 'titre', style: 'font-size:60px;margin:26px 20px 0', text: 'Aguerri' }),
          formulaire,
          el('div', { class: 'col', style: 'margin:12px 16px 0;gap:10px' },
            S.inscriptions ? ui.bouton(creation ? 'J\'ai déjà un compte' : 'Créer un compte', { style: 'fer', classe: 'h44', surClic: function () { prm.mode = creation ? 'connexion' : 'creation'; prm.pseudo = val('cp-pseudo'); prm.erreur = ''; AG.rafraichir(); } })
              : el('span', { class: 'doux', text: 'Les inscriptions sont fermées pour l\'instant.' }),
            dejaEnJeu ? null : ui.bouton('Jouer sans compte', { style: 'fer', classe: 'h44', surClic: function () { if (!AG.etat) AG.etat = AG.nouvelEtat(); AG.aller('bienvenue', null, { racine: true }); } }),
            dejaEnJeu ? null : el('span', { class: 'doux', style: 'font-size:14px', text: 'Sans compte, la partie reste sur cet appareil et tu ne rencontres que des adversaires simulés. Tu pourras créer un compte plus tard, sans rien perdre.' })))));
    }
  });

  /** Bloc « Compte » des réglages (null hors du serveur du jeu). */
  AG.blocCompte = function () {
    if (S.mode !== 'serveur') return null;
    if (S.nuage !== 'actif' || !S.compte) {
      return el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:12px 14px' }, el('b', { text: 'Compte' }),
        el('span', { class: 'doux', text: 'Tu joues sans compte : ta partie reste sur cet appareil.' }),
        ui.bouton('Créer un compte ou me connecter', { petit: true, classe: 'h44', surClic: function () { AG.aller('compte'); } }));
    }
    function quitter() {
      // la copie de l'appareil n'est effacée que si le serveur a bien reçu la partie
      S.confirmer().then(function (recu) {
        if (!recu) { ui.toast('Pas de réseau : ta partie n\'est pas encore sur ton compte. Réessaie une fois en ligne.'); return; }
        S.quitterCompte().then(function () { S.effacerLocal(); AG.etat = AG.nouvelEtat(); ui.toast('Déconnecté. Ta partie reste sur ton compte.'); AG.aller('compte', { mode: 'connexion' }, { racine: true }); });
      });
    }
    function motDePasse() {
      var corps = el('form', { class: 'col', style: 'gap:10px', on: { submit: function (ev) { ev.preventDefault(); } } },
        champ({ id: 'cp-ancien', nom: 'password', libelle: 'Mot de passe actuel', type: 'password', max: 200, auto: 'current-password' }),
        champ({ id: 'cp-nouveau', nom: 'new-password', libelle: 'Nouveau mot de passe', type: 'password', max: 200, auto: 'new-password', aide: 'Au moins 8 caractères.' }),
        el('p', { id: 'cp-err2', role: 'alert', style: 'margin:0;color:#8E1F16;font-weight:700;min-height:20px' }));
      ui.modale({ titre: 'Mot de passe', corps: corps, actions: [{ texte: 'Annuler', style: 'fer' }, { texte: 'Changer', garder: true, surClic: function (ctrl) {
        var a = val('cp-ancien'), n = val('cp-nouveau'), e = document.getElementById('cp-err2');
        if (n.length < 8) { e.textContent = 'Le nouveau mot de passe fait au moins 8 caractères.'; return; }
        S.changerMotDePasse(a, n).then(function (r) { if (r.ok) { ctrl.fermer(); ui.toast('Mot de passe changé.'); } else e.textContent = r.message; });
      } }] });
    }
    function supprimer() {
      var corps = el('form', { class: 'col', style: 'gap:10px', on: { submit: function (ev) { ev.preventDefault(); } } },
        el('span', { text: 'Ton compte, ta partie et tout ce que tu as publié (arène, enchères) seront effacés du serveur. C\'est définitif.' }),
        champ({ id: 'cp-suppr', nom: 'password', libelle: 'Ton mot de passe, pour confirmer', type: 'password', max: 200, auto: 'current-password' }),
        el('p', { id: 'cp-err3', role: 'alert', style: 'margin:0;color:#8E1F16;font-weight:700;min-height:20px' }));
      ui.modale({ titre: 'Supprimer le compte', corps: corps, actions: [{ texte: 'Annuler', style: 'fer' }, { texte: 'Supprimer', garder: true, surClic: function (ctrl) {
        S.effacerCompte(val('cp-suppr')).then(function (r) {
          if (!r.ok) { document.getElementById('cp-err3').textContent = r.message; return; }
          ctrl.fermer(); S.effacerLocal(); AG.etat = AG.nouvelEtat(); ui.toast('Compte supprimé.'); AG.aller('compte', null, { racine: true });
        });
      } }] });
    }
    return el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:12px 14px' },
      el('div', { class: 'ligne entre' }, el('b', { text: 'Compte' }), el('span', { class: 'etiquette', style: 'background:#1C6A3E;color:#fff', text: S.compte.pseudo })),
      el('span', { class: 'doux', text: 'Ta partie est enregistrée sur ton compte : connecte-toi avec le même pseudo sur un autre appareil pour la retrouver.' }),
      el('div', { class: 'grille2' },
        ui.bouton('Me déconnecter', { style: 'fer', petit: true, classe: 'h44', surClic: quitter }),
        ui.bouton('Mot de passe', { style: 'fer', petit: true, classe: 'h44', surClic: motDePasse })),
      ui.bouton('Supprimer mon compte', { style: 'fer', petit: true, classe: 'h44', surClic: supprimer }));
  };

  // session expirée en cours de jeu : on le dit une fois, la partie continue sur l'appareil
  S.surDeconnexion = function () { ui.toast('Session expirée : reconnecte-toi dans les réglages pour sauvegarder en ligne.'); };
})();
