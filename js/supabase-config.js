/* ==========================================================================
   IMPULSO DEV | CONFIGURACAO MULTI-LOJA DO SUPABASE
   Troque apenas URL, ANON_KEY e o SLUG padrao de cada vitrine/cliente
   ========================================================================== */

window.IMPULSO_SUPABASE = {
  URL: 'https://dxaqwnxcvrzbodcpcbes.supabase.co',
  ANON_KEY: 'sb_publishable_4HgLt16WDV4Ly1-msL5RgQ_zp0B65X5',
  BUCKET_PRODUTOS: 'produtos',
  SLUG_PADRAO: 'vibe-urbana',

  obterSlugDaPagina: function (fallback) {
    try {
      var params = new URLSearchParams(window.location.search);
      var slugUrl = params.get('loja');
      if (slugUrl && slugUrl.trim()) {
        return slugUrl.trim().toLowerCase();
      }
    } catch (e) {}

    if (document.body && document.body.dataset && document.body.dataset.lojaSlug) {
      return document.body.dataset.lojaSlug.trim().toLowerCase();
    }

    return (fallback || this.SLUG_PADRAO).trim().toLowerCase();
  },

  criarCliente: function () {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('SDK do Supabase não carregado na página.');
    }
    if (!this.URL || this.URL.indexOf('SEU-PROJETO') !== -1 || !this.ANON_KEY || this.ANON_KEY.indexOf('SUA-CHAVE') !== -1) {
      throw new Error('Configure URL e ANON_KEY em js/supabase-config.js.');
    }
    return window.supabase.createClient(this.URL, this.ANON_KEY);
  }
};