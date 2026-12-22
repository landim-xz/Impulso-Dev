/* ==========================================================================
   IMPULSO DEV | MOTOR DE VITRINE DINAMICA MULTI-LOJA (SUPABASE)
   Conecta qualquer vitrine HTML ao banco multi-loja via slug (?loja=slug ou
   data-loja-slug no <body>), mantendo fallback seguro se offline.
   ========================================================================== */

(function () {
  var cfg = window.IMPULSO_SUPABASE;
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICONE_MAIS =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
  var ICONE_MENOS =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>';

  var estado = {
    loja: null,
    produtos: [],
    categoriaAtiva: 'todos',
    interacoes: 0,
    timerAdapt: null,
    controlePilula: null
  };

  /* ------------------------------------------------------------------------
     1. UTILITARIOS E SANITIZACAO (LEI DE POSTEL)
     ------------------------------------------------------------------------ */
  function escaparHtml(valor) {
    return String(valor == null ? '' : valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function limparTelefone(tel) {
    return String(tel || '').replace(/\D/g, '');
  }

  function formatarMoeda(valor) {
    var num = Number(valor);
    if (!isFinite(num)) return 'R$ 0,00';
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatarCategoria(cat) {
    var limpa = String(cat || 'geral').trim().replace(/[-_]+/g, ' ');
    if (!limpa) return 'Geral';
    return limpa.charAt(0).toUpperCase() + limpa.slice(1);
  }

  function urlImagemSegura(url) {
    var limpa = String(url || '').trim();
    if (!limpa) return '';
    if (/^(https?:\/\/|img\/|\.\/|\/)/i.test(limpa)) return limpa;
    return '';
  }

  function registrarInteracao() {
    estado.interacoes += 1;
    if (estado.interacoes >= 6) {
      document.body.classList.add('modo-adaptativo');
    }
    clearTimeout(estado.timerAdapt);
    estado.timerAdapt = setTimeout(function () {
      estado.interacoes = 0;
      document.body.classList.remove('modo-adaptativo');
    }, 6500);
  }

  /* ------------------------------------------------------------------------
     2. ESTILOS AUXILIARES (SKELETON, REVEAL, VARIACOES E EXPANSAO INLINE)
     Usa variaveis do tema atual com fallback escuro + violeta (sem ciano)
     ------------------------------------------------------------------------ */
  function injetarEstilosBase() {
    if (document.getElementById('estilo-vitrine-dinamica')) return;

    var css = [
      '.vd-filtros-wrap{display:flex;justify-content:flex-start;margin-bottom:26px;}',
      '.vd-filtros{position:relative;display:inline-flex;align-items:center;gap:4px;padding:5px;border-radius:999px;background:rgba(255,255,255,0.045);border:1px solid var(--vidro-borda,rgba(196,181,253,0.18));backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);max-width:100%;overflow-x:auto;scrollbar-width:none;}',
      '.vd-filtros::-webkit-scrollbar{display:none;}',
      '.vd-pilula{position:absolute;top:5px;bottom:5px;left:0;width:0;border-radius:999px;background:linear-gradient(135deg,rgba(147,51,234,0.45),rgba(101,0,160,0.38));border:1px solid rgba(196,181,253,0.46);pointer-events:none;opacity:0;}',
      '.vd-filtro-btn{position:relative;z-index:1;min-height:38px;padding:7px 16px;border-radius:999px;font-size:0.86rem;font-weight:600;color:var(--texto-sec,#c2bddb);white-space:nowrap;transition:color 180ms ease;}',
      '.vd-filtro-btn:hover,.vd-filtro-btn.ativo{color:#ffffff;}',

      '.vd-skeleton-card{padding:20px;border-radius:var(--raio-lg,24px);display:flex;flex-direction:column;gap:14px;background:var(--vidro-bg,rgba(14,11,20,0.82));border:1px solid var(--vidro-borda,rgba(196,181,253,0.16));}',
      '.vd-shimmer{background:linear-gradient(110deg,rgba(255,255,255,0.04) 20%,rgba(167,139,250,0.16) 50%,rgba(255,255,255,0.04) 80%);background-size:200% 100%;animation:vdShimmer 1.4s linear infinite;border-radius:12px;}',
      '.vd-sk-img{aspect-ratio:16/10;width:100%;border-radius:16px;}',
      '.vd-sk-titulo{height:22px;width:72%;}',
      '.vd-sk-linha{height:14px;width:94%;}',
      '.vd-sk-linha.curta{width:58%;}',
      '.vd-sk-btn{height:46px;width:100%;border-radius:999px;margin-top:8px;}',
      '@keyframes vdShimmer{0%{background-position:200% 0;}100%{background-position:-200% 0;}}',

      '.vd-card-entrada{animation:vdRevelarConteudo 420ms cubic-bezier(0.22,1,0.36,1) both;}',
      '@keyframes vdRevelarConteudo{from{opacity:0;transform:translateY(10px);-webkit-mask-image:linear-gradient(90deg,#000 0%,transparent 35%);mask-image:linear-gradient(90deg,#000 0%,transparent 35%);}to{opacity:1;transform:translateY(0);-webkit-mask-image:linear-gradient(90deg,#000 100%,#000 100%);mask-image:linear-gradient(90deg,#000 100%,#000 100%);}}',

      '.vd-midia{position:relative;aspect-ratio:16/10;border-radius:16px;overflow:hidden;background:rgba(124,58,237,0.1);border:1px solid rgba(255,255,255,0.08);}',
      '.vd-midia::after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(120deg,rgba(14,11,20,0.92),rgba(76,29,149,0.55));transform:translateX(0);transition:transform 540ms cubic-bezier(0.22,1,0.36,1),opacity 320ms ease;pointer-events:none;}',
      '.vd-midia.visivel::after{transform:translateX(102%);opacity:0;}',
      '.vd-midia img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.03);transition:transform 540ms cubic-bezier(0.22,1,0.36,1);}',
      '.vd-midia.visivel img{transform:scale(1);}',
      '.vd-sem-foto{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:0.84rem;color:var(--texto-fraco,#8c87aa);}',

      '.vd-opcoes-bloco{display:flex;flex-direction:column;gap:7px;}',
      '.vd-opcoes-rotulo{font-size:0.78rem;font-weight:600;color:var(--texto-fraco,#9b94b8);}',
      '.vd-opcoes-lista{display:flex;flex-wrap:wrap;gap:6px;}',
      '.vd-opcao-chip{min-height:34px;min-width:38px;padding:4px 11px;border-radius:999px;font-size:0.8rem;font-weight:600;color:var(--texto-sec,#c2bddb);background:rgba(255,255,255,0.05);border:1px solid var(--vidro-borda,rgba(196,181,253,0.18));transition:background 180ms ease,border-color 180ms ease,color 180ms ease,transform 160ms ease;}',
      '.vd-opcao-chip:hover,.vd-opcao-chip.ativo{color:#ffffff;background:linear-gradient(135deg,#9333ea,#6500a0);border-color:rgba(237,233,254,0.52);}',

      '.vd-detalhe{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows 300ms cubic-bezier(0.22,1,0.36,1),opacity 220ms ease;}',
      '.vd-detalhe>div{overflow:hidden;}',
      '.card-expandido .vd-detalhe{grid-template-rows:1fr;opacity:1;}',
      '.vd-detalhe-texto{padding-top:10px;border-top:1px solid rgba(196,181,253,0.14);font-size:0.84rem;color:var(--texto-sec,#c2bddb);line-height:1.5;}',

      '.vd-vazio{grid-column:1/-1;padding:34px 24px;border-radius:20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;background:rgba(14,11,20,0.75);border:1px solid var(--vidro-borda,rgba(196,181,253,0.18));}',
      '.vd-vazio p{color:var(--texto-sec,#c2bddb);max-width:46ch;}',
      'body.modo-adaptativo .vd-card-entrada{animation-duration:180ms;}',
      'body.modo-adaptativo .vd-midia::after{transition-duration:220ms;}',
      '@media (prefers-reduced-motion:reduce){.vd-shimmer,.vd-card-entrada{animation:none !important;}.vd-midia::after{display:none !important;}}'
    ].join('');

    var style = document.createElement('style');
    style.id = 'estilo-vitrine-dinamica';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. HIDRATACAO DOS TEXTOS E WHATSAPP DA LOJA
     ------------------------------------------------------------------------ */
  function aplicarDadosDaLoja(loja) {
    if (!loja) return;

    if (loja.nome_loja) {
      document.title = loja.nome_loja + ' | Vitrine Oficial';
    }

    var mapaTextos = {
      '[data-loja-nome]': loja.nome_loja,
      '[data-loja-selo]': loja.selo_topo,
      '[data-loja-titulo]': loja.titulo_hero,
      '[data-loja-subtitulo]': loja.subtitulo_hero,
      '[data-loja-urgencia]': loja.aviso_urgencia,
      '[data-loja-entrega]': loja.info_entrega,
      '[data-loja-troca]': loja.info_troca
    };

    Object.keys(mapaTextos).forEach(function (seletor) {
      var valor = mapaTextos[seletor];
      if (!valor) return;
      document.querySelectorAll(seletor).forEach(function (el) {
        el.textContent = valor;
      });
    });

    var telefone = limparTelefone(loja.whatsapp);
    if (telefone) {
      document.querySelectorAll('[data-loja-whatsapp]').forEach(function (link) {
        var msgPadrao =
          link.getAttribute('data-whatsapp-msg') ||
          'Olá ' + (loja.nome_loja || '') + '! Vim pela vitrine online e quero fazer um pedido.';
        link.href = 'https://wa.me/' + telefone + '?text=' + encodeURIComponent(msgPadrao);
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. SKELETON SHIMMER (LIMIAR DE DOHERTY)
     ------------------------------------------------------------------------ */
  function renderizarSkeletons(container, quantidade) {
    var html = [];
    for (var i = 0; i < (quantidade || 3); i++) {
      html.push(
        '<div class="vd-skeleton-card" aria-hidden="true">' +
          '<div class="vd-shimmer vd-sk-img"></div>' +
          '<div class="vd-shimmer vd-sk-titulo"></div>' +
          '<div class="vd-shimmer vd-sk-linha"></div>' +
          '<div class="vd-shimmer vd-sk-linha curta"></div>' +
          '<div class="vd-shimmer vd-sk-btn"></div>' +
        '</div>'
      );
    }
    container.innerHTML = html.join('');
  }

  /* ------------------------------------------------------------------------
     5. PILULA DESLIZANTE (SLIDING TAB PILL COM STAGGER DE 90MS)
     ------------------------------------------------------------------------ */
  function inicializarPilulaFiltros(barra) {
    if (!barra) return null;
    var pilula = barra.querySelector('.vd-pilula');
    var botoes = Array.prototype.slice.call(barra.querySelectorAll('.vd-filtro-btn'));
    if (!pilula || !botoes.length) return null;

    var ativo = barra.querySelector('.vd-filtro-btn.ativo') || botoes[0];
    var ultimoLeft = null;

    function posicionar(alvo, imediato) {
      if (!alvo) return;
      var left = alvo.offsetLeft;
      var right = barra.scrollWidth - (alvo.offsetLeft + alvo.offsetWidth);

      pilula.style.width = 'auto';
      if (imediato || reduzMovimento || ultimoLeft === null) {
        pilula.style.transition = 'none';
        pilula.style.left = left + 'px';
        pilula.style.right = right + 'px';
        pilula.style.opacity = '1';
        void pilula.offsetWidth;
        pilula.style.transition = '';
      } else {
        var indoDireita = left > ultimoLeft;
        var atraso = document.body.classList.contains('modo-adaptativo') ? '35ms' : '90ms';
        pilula.style.transition =
          'left 260ms cubic-bezier(0.22, 1, 0.36, 1) ' + (indoDireita ? atraso : '0ms') +
          ', right 260ms cubic-bezier(0.22, 1, 0.36, 1) ' + (indoDireita ? '0ms' : atraso) +
          ', opacity 180ms ease';
        pilula.style.left = left + 'px';
        pilula.style.right = right + 'px';
        pilula.style.opacity = '1';
      }
      ultimoLeft = left;
    }

    posicionar(ativo, true);

    botoes.forEach(function (btn) {
      btn.addEventListener('pointerenter', function () { posicionar(btn, false); });
      btn.addEventListener('focus', function () { posicionar(btn, false); });
    });

    barra.addEventListener('pointerleave', function () { posicionar(ativo, false); });
    window.addEventListener('resize', function () { posicionar(ativo, true); });

    return {
      definirAtivo: function (novo) {
        ativo = novo;
        posicionar(ativo, false);
      }
    };
  }

  function renderizarFiltros(containerFiltros, gridProdutos) {
    if (!containerFiltros) return;

    var unicas = [];
    estado.produtos.forEach(function (p) {
      var cat = (p.categoria || 'geral').trim().toLowerCase();
      if (cat && unicas.indexOf(cat) === -1) unicas.push(cat);
    });

    /* Lei de Hick / Navalha de Occam: nao exibe barra de filtro se so houver 1 categoria */
    if (unicas.length <= 1) {
      containerFiltros.innerHTML = '';
      return;
    }

    var botoesHtml = [
      '<button type="button" class="vd-filtro-btn ativo" data-cat="todos" role="tab" aria-selected="true">Todos (' + estado.produtos.length + ')</button>'
    ];

    unicas.forEach(function (cat) {
      botoesHtml.push(
        '<button type="button" class="vd-filtro-btn" data-cat="' + escaparHtml(cat) + '" role="tab" aria-selected="false">' +
          escaparHtml(formatarCategoria(cat)) +
        '</button>'
      );
    });

    containerFiltros.innerHTML =
      '<div class="vd-filtros-wrap">' +
        '<div class="vd-filtros" role="tablist" aria-label="Filtrar produtos por categoria">' +
          '<span class="vd-pilula" aria-hidden="true"></span>' +
          botoesHtml.join('') +
        '</div>' +
      '</div>';

    var barra = containerFiltros.querySelector('.vd-filtros');
    estado.controlePilula = inicializarPilulaFiltros(barra);

    barra.addEventListener('click', function (e) {
      var btn = e.target.closest('.vd-filtro-btn');
      if (!btn) return;
      registrarInteracao();

      estado.categoriaAtiva = btn.getAttribute('data-cat') || 'todos';
      barra.querySelectorAll('.vd-filtro-btn').forEach(function (b) {
        var sel = b === btn;
        b.classList.toggle('ativo', sel);
        b.setAttribute('aria-selected', sel ? 'true' : 'false');
      });

      if (estado.controlePilula) estado.controlePilula.definirAtivo(btn);
      renderizarProdutos(gridProdutos, containerFiltros);
    });
  }

  /* ------------------------------------------------------------------------
     6. RENDERIZACAO DOS CARDS + INTERATIVIDADE (WHATSAPP, CHIPS, DETALHES)
     ------------------------------------------------------------------------ */
  function montarLinkWhatsAppProduto(produto, opcaoSelecionada) {
    var telefone = limparTelefone(estado.loja && estado.loja.whatsapp);
    if (!telefone) return '#';

    var nomeLoja = estado.loja && estado.loja.nome_loja ? ' ' + estado.loja.nome_loja : '';
    var parteOpcao = opcaoSelecionada
      ? ' (' + (produto.opcao_rotulo || 'Opção') + ': ' + opcaoSelecionada + ')'
      : '';
    var texto =
      'Olá' + nomeLoja + '! Tenho interesse em "' + produto.nome + '"' + parteOpcao +
      ' por ' + formatarMoeda(produto.preco_atual) + '. Ainda está disponível?';

    return 'https://wa.me/' + telefone + '?text=' + encodeURIComponent(texto);
  }

  function ativarRevelacaoImagens(container) {
    var blocos = container.querySelectorAll('.vd-midia');

    function revelar(bloco) {
      var img = bloco.querySelector('img');
      if (!img) {
        bloco.classList.add('visivel');
        return;
      }

      function concluir() {
        bloco.classList.add('visivel');
      }

      if (img.complete && img.naturalWidth > 0) {
        concluir();
        return;
      }

      img.addEventListener('load', concluir, { once: true });
      img.addEventListener('error', concluir, { once: true });
      setTimeout(concluir, 1200);
    }

    if (reduzMovimento || !('IntersectionObserver' in window)) {
      blocos.forEach(revelar);
      return;
    }

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          revelar(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { rootMargin: '120px 0px', threshold: 0.01 });

    blocos.forEach(function (b) {
      var img = b.querySelector('img');
      if (img && img.complete && img.naturalWidth > 0) {
        b.classList.add('visivel');
      } else {
        obs.observe(b);
      }
    });
  }

  function renderizarProdutos(gridProdutos, containerFiltros) {
    var filtrados = estado.produtos.filter(function (p) {
      if (estado.categoriaAtiva === 'todos') return true;
      return (p.categoria || 'geral').trim().toLowerCase() === estado.categoriaAtiva;
    });

    if (!filtrados.length) {
      gridProdutos.innerHTML =
        '<div class="vd-vazio">' +
          '<p>Nenhum item disponível nesta categoria no momento.</p>' +
          (estado.categoriaAtiva !== 'todos'
            ? '<button type="button" class="btn btn-secundario" data-vd-reset-filtro>Ver todos os itens</button>'
            : '') +
        '</div>';

      var btnReset = gridProdutos.querySelector('[data-vd-reset-filtro]');
      if (btnReset && containerFiltros) {
        btnReset.addEventListener('click', function () {
          var btnTodos = containerFiltros.querySelector('[data-cat="todos"]');
          if (btnTodos) btnTodos.click();
        });
      }
      return;
    }

    gridProdutos.innerHTML = filtrados.map(function (p, idx) {
      var opcoes = Array.isArray(p.opcoes) ? p.opcoes.filter(Boolean) : [];
      var opcaoInicial = opcoes.length ? opcoes[0] : '';
      var imgUrl = urlImagemSegura(p.imagem_url);
      var detalheId = 'vd-det-' + escaparHtml(p.id);
      var atrasoAnim = Math.min(idx * 45, 240);

      var badgeHtml = p.badge
        ? '<span class="badge-desconto">' + escaparHtml(p.badge) + '</span>'
        : (p.destaque ? '<span class="badge-desconto">Destaque</span>' : '');

      var opcoesHtml = opcoes.length
        ? '<div class="vd-opcoes-bloco">' +
            '<span class="vd-opcoes-rotulo">' + escaparHtml(p.opcao_rotulo || 'Opção') + '</span>' +
            '<div class="vd-opcoes-lista" role="group" aria-label="' + escaparHtml(p.opcao_rotulo || 'Opções') + '">' +
              opcoes.map(function (op, i) {
                return '<button type="button" class="vd-opcao-chip' + (i === 0 ? ' ativo' : '') + '" data-vd-opcao="' + escaparHtml(op) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + escaparHtml(op) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      var detalheHtml = p.detalhes
        ? '<div class="vd-detalhe" id="' + detalheId + '" aria-hidden="true">' +
            '<div><p class="vd-detalhe-texto">' + escaparHtml(p.detalhes) + '</p></div>' +
          '</div>'
        : '';

      var btnDetalheHtml = p.detalhes
        ? '<button type="button" class="btn-info-oferta" data-vd-detalhe="' + detalheId + '" aria-expanded="false" aria-controls="' + detalheId + '">' +
            '<span class="icone-estado" aria-hidden="true">' + ICONE_MAIS + '</span>' +
            '<span class="info-oferta-texto">Detalhes</span>' +
          '</button>'
        : '';

      var precoAntigoHtml = p.preco_antigo != null && Number(p.preco_antigo) > Number(p.preco_atual)
        ? '<del class="preco-antigo">' + formatarMoeda(p.preco_antigo) + '</del>'
        : '';

      return (
        '<article class="card vidro vd-card-entrada' + (p.destaque ? ' card-destaque' : '') + '" data-vd-id="' + escaparHtml(p.id) + '" style="animation-delay:' + atrasoAnim + 'ms">' +
          '<div class="vd-midia">' +
            badgeHtml +
            (imgUrl
              ? '<img src="' + escaparHtml(imgUrl) + '" alt="' + escaparHtml(p.nome) + '">'
              : '<div class="vd-sem-foto">Imagem em breve</div>') +
          '</div>' +
          '<div class="card-conteudo">' +
            '<h3>' + escaparHtml(p.nome) + '</h3>' +
            (p.descricao ? '<p>' + escaparHtml(p.descricao) + '</p>' : '') +
            opcoesHtml +
            detalheHtml +
            '<div class="precos-linha">' +
              '<div class="precos">' +
                precoAntigoHtml +
                '<span class="preco-novo">' + formatarMoeda(p.preco_atual) + '</span>' +
              '</div>' +
              btnDetalheHtml +
            '</div>' +
          '</div>' +
          '<a href="' + escaparHtml(montarLinkWhatsAppProduto(p, opcaoInicial)) + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-full" data-vd-zap data-pulso>' +
            '<span class="btn-texto">Pedir no WhatsApp</span>' +
          '</a>' +
        '</article>'
      );
    }).join('');

    ativarRevelacaoImagens(gridProdutos);
  }

  function ligarEventosGrid(gridProdutos) {
    if (gridProdutos.dataset.vdEventosLigados === '1') return;
    gridProdutos.dataset.vdEventosLigados = '1';

    gridProdutos.addEventListener('click', function (e) {
      /* Selecao de variacao (Tamanho / Numeracao / Cor) -> atualiza link do WhatsApp */
      var chip = e.target.closest('[data-vd-opcao]');
      if (chip) {
        registrarInteracao();
        var card = chip.closest('[data-vd-id]');
        if (!card) return;
        var id = card.getAttribute('data-vd-id');
        var prod = estado.produtos.find(function (item) { return item.id === id; });
        if (!prod) return;

        card.querySelectorAll('[data-vd-opcao]').forEach(function (c) {
          var sel = c === chip;
          c.classList.toggle('ativo', sel);
          c.setAttribute('aria-pressed', sel ? 'true' : 'false');
        });

        var linkZap = card.querySelector('[data-vd-zap]');
        if (linkZap) {
          linkZap.href = montarLinkWhatsAppProduto(prod, chip.getAttribute('data-vd-opcao'));
        }
        return;
      }

      /* Continuidade visual + Transicao de estado com desfoque nos detalhes */
      var btnDet = e.target.closest('[data-vd-detalhe]');
      if (btnDet) {
        registrarInteracao();
        var cardDet = btnDet.closest('[data-vd-id]');
        var alvo = document.getElementById(btnDet.getAttribute('data-vd-detalhe'));
        if (!cardDet || !alvo) return;

        var abrir = !cardDet.classList.contains('card-expandido');
        cardDet.classList.toggle('card-expandido', abrir);
        btnDet.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        alvo.setAttribute('aria-hidden', abrir ? 'false' : 'true');

        var icone = btnDet.querySelector('.icone-estado');
        var texto = btnDet.querySelector('.info-oferta-texto');
        if (icone) {
          icone.classList.add('trocando');
          setTimeout(function () {
            icone.innerHTML = abrir ? ICONE_MENOS : ICONE_MAIS;
            icone.classList.remove('trocando');
          }, reduzMovimento ? 0 : 120);
        }
        if (texto) texto.textContent = abrir ? 'Fechar' : 'Detalhes';
        return;
      }

      /* Feedback visual (pulso) no CTA de WhatsApp */
      var btnZap = e.target.closest('[data-vd-zap]');
      if (btnZap && !reduzMovimento) {
        registrarInteracao();
        btnZap.classList.remove('btn-pulso');
        void btnZap.offsetWidth;
        btnZap.classList.add('btn-pulso');
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. CARREGAMENTO PRINCIPAL NO SUPABASE
     ------------------------------------------------------------------------ */
  async function iniciarVitrineDinamica() {
    var gridProdutos = document.querySelector('[data-vitrine-grid]');
    if (!gridProdutos) return;

    if (!cfg || typeof cfg.criarCliente !== 'function') {
      console.warn('[Vitrine Dinâmica] js/supabase-config.js não encontrado. Mantendo vitrine estática.');
      return;
    }

    injetarEstilosBase();
    ligarEventosGrid(gridProdutos);

    var containerFiltros = document.querySelector('[data-vitrine-filtros]');
    var htmlOriginalFallback = gridProdutos.innerHTML;
    var manterEstaticoSeErro = gridProdutos.getAttribute('data-vitrine-manter-estatico') !== 'false';

    var supabase = null;
    try {
      supabase = cfg.criarCliente();
    } catch (err) {
      console.warn('[Vitrine Dinâmica]', err.message);
      return;
    }

    renderizarSkeletons(gridProdutos, 3);

    try {
      var slug = cfg.obterSlugDaPagina();

      var respLoja = await supabase
        .from('lojas')
        .select('id, slug, nome_loja, whatsapp, selo_topo, titulo_hero, subtitulo_hero, aviso_urgencia, info_entrega, info_troca')
        .eq('slug', slug)
        .eq('ativo', true)
        .maybeSingle();

      if (respLoja.error) throw respLoja.error;
      if (!respLoja.data) throw new Error('Loja "' + slug + '" não encontrada ou inativa.');

      estado.loja = respLoja.data;
      aplicarDadosDaLoja(estado.loja);

      var respProdutos = await supabase
        .from('produtos')
        .select('id, nome, descricao, categoria, badge, preco_antigo, preco_atual, opcao_rotulo, opcoes, detalhes, imagem_url, destaque, ordem')
        .eq('loja_id', estado.loja.id)
        .eq('ativo', true)
        .order('destaque', { ascending: false })
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: false });

      if (respProdutos.error) throw respProdutos.error;

      estado.produtos = respProdutos.data || [];
      renderizarFiltros(containerFiltros, gridProdutos);
      renderizarProdutos(gridProdutos, containerFiltros);
    } catch (err) {
      console.error('[Vitrine Dinâmica] Erro ao carregar dados:', err);

      if (manterEstaticoSeErro && htmlOriginalFallback.trim()) {
        gridProdutos.innerHTML = htmlOriginalFallback;
        return;
      }

      gridProdutos.innerHTML =
        '<div class="vd-vazio">' +
          '<p>Não foi possível carregar os itens da vitrine agora. Verifique sua conexão e tente novamente.</p>' +
          '<button type="button" class="btn btn-primario" id="vd-tentar-novamente">Tentar novamente</button>' +
        '</div>';

      var btnRetry = document.getElementById('vd-tentar-novamente');
      if (btnRetry) btnRetry.addEventListener('click', iniciarVitrineDinamica);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarVitrineDinamica);
  } else {
    iniciarVitrineDinamica();
  }
})();