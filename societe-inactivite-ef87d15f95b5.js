/* ABD 360 Management : 5 minutes sans interaction, espace Société seulement. */
(() => {
  const limit = 5 * 60 * 1000;
  let last = Date.now(), pending = false;
  const check = () => {
    if (pending || S.role !== 'dirigeant' || !S.user || Date.now() - last < limit) return;
    pending = true;
    ++contextVersion;
    clearCompanyLogo();
    S.user = S.membre = S.agent = S.societe = S.role = null;
    document.getElementById('app-menu')?.close();
    $app.textContent = 'Session expirée. Reconnexion requise.';
    void endSession();
  };
  const endSession = async () => {
      try {
        const {error} = await sb.auth.signOut({scope:'local'});
        if (error) throw error;
        location.hash = '#/login';
      } catch {
        $app.textContent = 'Session expirée. Impossible de confirmer la déconnexion. Réessayez.';
        const retry = document.createElement('button');
        retry.textContent = 'Réessayer la déconnexion';
        retry.onclick = () => { retry.disabled = true; void endSession(); };
        $app.appendChild(retry);
        return;
      }
      pending = false;
  };
  const activity = () => { check(); last = Date.now(); };
  for (const event of ['pointerdown', 'touchstart', 'keydown', 'scroll'])
    window.addEventListener(event, activity, {passive:true, capture:true});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  window.addEventListener('pageshow', check);
  window.addEventListener('focus', check);
  setInterval(check, 15000);
})();
