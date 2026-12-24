// Outdated — comportamento do site: painéis, carrinho (pedido pelo WhatsApp), galeria e variações.
(() => {
  const LOJA = window.LOJA;
  const PAGINA = window.PAGINA || {};
  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
  const brl = (n) => 'R$' + n.toFixed(2).replace('.', ',');
  const linkWhats = (texto) => `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(texto)}`;

  // ---------- painéis ----------
  const fundo = $('.js-fundo');
  let aberto = null;
  let voltarFoco = null;
  function abrir(painel) {
    fechar();
    voltarFoco = document.activeElement;
    painel.hidden = false;
    fundo.hidden = false;
    aberto = painel;
    document.body.style.overflow = 'hidden';
    const alvo = $('input', painel) || $('.js-fechar', painel);
    if (alvo) alvo.focus();
  }
  function fechar() {
    if (!aberto) return;
    aberto.hidden = true;
    fundo.hidden = true;
    aberto = null;
    document.body.style.overflow = '';
    if (voltarFoco) voltarFoco.focus();
  }
  $$('.js-abrir-menu').forEach((b) => b.addEventListener('click', () => abrir($('.js-painel-menu'))));
  $$('.js-abrir-busca').forEach((b) => b.addEventListener('click', () => abrir($('.js-painel-busca'))));
  $$('.js-abrir-carrinho').forEach((b) => b.addEventListener('click', () => { desenharCarrinho(); abrir($('.js-painel-carrinho')); }));
  $$('.js-fechar').forEach((b) => b.addEventListener('click', fechar));
  fundo.addEventListener('click', fechar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });

  // ---------- carrinho ----------
  const CHAVE = 'outdated-carrinho';
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; } };
  const salvar = (itens) => { localStorage.setItem(CHAVE, JSON.stringify(itens)); atualizarContador(); };
  function atualizarContador() {
    const total = ler().reduce((s, i) => s + i.qtd, 0);
    $$('.js-contador').forEach((el) => (el.textContent = total));
  }
  function adicionar(item) {
    const itens = ler();
    const igual = itens.find((i) => i.id === item.id && i.variacao === item.variacao);
    if (igual) igual.qtd += item.qtd; else itens.push(item);
    salvar(itens);
  }
  function mensagemPedido(itens) {
    const linhas = itens.map((i) => `• ${i.qtd}x ${i.nome}${i.variacao ? ` (${i.variacao})` : ''} — ${brl(i.preco * i.qtd)}`);
    const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
    return `Olá! Quero fazer este pedido:\n\n${linhas.join('\n')}\n\nTotal: ${brl(total)}\n\nPode me passar o frete e as formas de pagamento?`;
  }
  function desenharCarrinho() {
    const itens = ler();
    const lista = $('.js-carrinho-itens');
    const rodape = $('.js-carrinho-rodape');
    if (!itens.length) {
      lista.innerHTML = '<p class="carrinho-vazio">O carrinho de compras está vazio.</p>';
      rodape.hidden = true;
      return;
    }
    rodape.hidden = false;
    lista.innerHTML = itens.map((i, n) => `
      <div class="item-carrinho">
        <a href="${i.url}"><img src="/outdated/img/produtos/${i.foto}-240.webp" alt=""></a>
        <div>
          <div class="item-carrinho-nome">${i.nome}</div>
          ${i.variacao ? `<div>${i.variacao}</div>` : ''}
          <div>${brl(i.preco)}</div>
          <div class="item-carrinho-qtd"><button type="button" data-acao="menos" data-n="${n}" aria-label="Diminuir">−</button><span>${i.qtd}</span><button type="button" data-acao="mais" data-n="${n}" aria-label="Aumentar">+</button></div>
        </div>
        <button type="button" class="item-carrinho-remover" data-acao="remover" data-n="${n}" aria-label="Remover ${i.nome}">✕</button>
      </div>`).join('');
    $('.js-carrinho-total').textContent = brl(itens.reduce((s, i) => s + i.preco * i.qtd, 0));
    $('.js-finalizar').href = linkWhats(mensagemPedido(itens));
  }
  $('.js-carrinho-itens').addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao]');
    if (!b) return;
    const itens = ler();
    const item = itens[+b.dataset.n];
    if (b.dataset.acao === 'mais') item.qtd += 1;
    if (b.dataset.acao === 'menos') item.qtd -= 1;
    if (b.dataset.acao === 'remover' || item.qtd < 1) itens.splice(+b.dataset.n, 1);
    salvar(itens);
    desenharCarrinho();
  });
  atualizarContador();

  // ---------- produto ----------
  const bloco = $('.js-produto');
  if (bloco && PAGINA.produto) {
    const p = PAGINA.produto;
    const escolha = $$('.js-variante.selecionada', bloco).map((b) => b.dataset.valor);
    const estoqueDe = (combo) => (p.estoque ? p.estoque[combo.join('|')] || 0 : Infinity);

    // variações
    function atualizarVariacoes() {
      $$('.js-variante', bloco).forEach((b) => {
        const k = +b.dataset.opcao;
        const combo = escolha.map((v, j) => (j === k ? b.dataset.valor : v));
        b.classList.toggle('selecionada', escolha[k] === b.dataset.valor);
        b.classList.toggle('sem-estoque', estoqueDe(combo) < 1);
        b.setAttribute('aria-pressed', escolha[k] === b.dataset.valor);
      });
      escolha.forEach((v, k) => { const r = $(`.js-rotulo-${k}`, bloco); if (r) r.textContent = v; });
      const qtd = estoqueDe(escolha);
      $('.js-ultima', bloco).hidden = qtd !== 1;
      const botao = $('.js-comprar', bloco);
      botao.disabled = qtd < 1;
      botao.textContent = qtd < 1 ? 'Sem estoque' : 'Comprar';
      botao.style.opacity = qtd < 1 ? '.6' : '';
    }
    $$('.js-variante', bloco).forEach((b) => b.addEventListener('click', () => {
      escolha[+b.dataset.opcao] = b.dataset.valor;
      atualizarVariacoes();
    }));
    if (escolha.length) atualizarVariacoes();

    // quantidade
    const campoQtd = $('.js-qtd', bloco);
    $('.js-menos', bloco).addEventListener('click', () => { campoQtd.value = Math.max(1, (+campoQtd.value || 1) - 1); });
    $('.js-mais', bloco).addEventListener('click', () => {
      const max = estoqueDe(escolha);
      campoQtd.value = Math.min(max, (+campoQtd.value || 1) + 1);
    });

    // comprar
    $('.js-form-compra', bloco).addEventListener('submit', (e) => {
      e.preventDefault();
      const max = estoqueDe(escolha);
      const qtd = Math.max(1, Math.min(max, Math.floor(+campoQtd.value || 1)));
      if (max < 1) return;
      adicionar({ id: p.id, nome: p.nome, url: p.url, foto: p.foto, preco: p.preco, variacao: escolha.join(' / '), qtd });
      desenharCarrinho();
      abrir($('.js-painel-carrinho'));
    });

    // frete pelo WhatsApp
    const calcular = $('.js-calcular-frete', bloco);
    if (calcular) calcular.addEventListener('click', () => {
      const cep = $('.js-cep', bloco).value.replace(/\D/g, '');
      if (cep.length !== 8) {
        let erro = $('.aviso-erro', bloco);
        if (!erro) { erro = document.createElement('p'); erro.className = 'aviso-erro'; calcular.closest('.frete').append(erro); }
        erro.textContent = 'Digite um CEP com 8 números.';
        return;
      }
      $('.aviso-erro', bloco)?.remove();
      const v = escolha.length ? ` (${escolha.join(' / ')})` : '';
      window.open(linkWhats(`Olá! Quanto fica o frete da ${p.nome}${v} para o CEP ${cep.replace(/(\d{5})(\d{3})/, '$1-$2')}?`), '_blank', 'noopener');
    });

    // formas de pagamento
    const pag = $('.js-pagamento', bloco);
    if (pag) pag.addEventListener('click', () => {
      const nota = $('.js-pagamento-nota', bloco);
      nota.hidden = !nota.hidden;
      pag.setAttribute('aria-expanded', !nota.hidden);
    });

    // galeria
    const trilho = $('.js-trilho', bloco);
    const total = trilho.children.length;
    let atual = 0;
    function irPara(n) {
      atual = Math.max(0, Math.min(total - 1, n));
      const ant = $('.js-anterior', bloco), prox = $('.js-proxima', bloco);
      if (ant) ant.disabled = atual === 0;
      if (prox) prox.disabled = atual === total - 1;
      trilho.style.transform = `translateX(${-100 * atual}%)`;
      const a = $('.js-atual', bloco);
      if (a) a.textContent = atual + 1;
      $$('.js-miniatura', bloco).forEach((m, k) => m.classList.toggle('ativa', k === atual));
    }
    $$('.js-miniatura', bloco).forEach((m) => m.addEventListener('click', () => irPara(+m.dataset.indice)));
    $('.js-anterior', bloco)?.addEventListener('click', () => irPara(atual - 1));
    $('.js-proxima', bloco)?.addEventListener('click', () => irPara(atual + 1));
    let x0 = null;
    const janela = $('.js-vitrine', bloco);
    janela.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    janela.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) irPara(atual + (dx < 0 ? 1 : -1));
    });

    // setas das miniaturas
    const minis = $('.js-miniaturas', bloco);
    const cima = $('.js-mini-cima', bloco);
    const baixo = $('.js-mini-baixo', bloco);
    if (minis && cima && baixo) {
      const passo = () => (minis.firstElementChild ? minis.firstElementChild.offsetHeight + 16 : 129);
      const setas = () => {
        cima.disabled = minis.scrollTop <= 0;
        baixo.disabled = minis.scrollTop + minis.clientHeight >= minis.scrollHeight - 1;
      };
      cima.addEventListener('click', () => { minis.scrollBy({ top: -passo(), behavior: 'smooth' }); });
      baixo.addEventListener('click', () => { minis.scrollBy({ top: passo(), behavior: 'smooth' }); });
      minis.addEventListener('scroll', setas);
      setas();
    }
  }

  // ---------- listagem: busca e ordenação ----------
  const grade = $('.js-grade');
  if (grade) {
    const cartoes = [...grade.children];
    const dados = new Map(cartoes.map((c) => [c, { nome: $('.cartao-nome', c).textContent, preco: parseFloat($('.cartao-preco', c).textContent.replace(/[^\d,]/g, '').replace(',', '.')) }]));
    const q = new URLSearchParams(location.search).get('q');
    if (q) {
      const termo = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      let achou = 0;
      cartoes.forEach((c) => {
        const ok = dados.get(c).nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(termo);
        c.hidden = !ok;
        achou += ok;
      });
      $('.js-vazia').hidden = achou > 0;
      const h1 = $('.cabecalho h1');
      if (h1) h1.textContent = `Resultados para “${q}”`;
    }
    const filtro = $('.js-filtro');
    $('.js-abrir-filtro')?.addEventListener('click', () => { filtro.hidden = !filtro.hidden; });
    filtro?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ordem]');
      if (!b) return;
      const ordem = b.dataset.ordem;
      const cmp = {
        menor: (a, c) => dados.get(a).preco - dados.get(c).preco,
        maior: (a, c) => dados.get(c).preco - dados.get(a).preco,
        az: (a, c) => dados.get(a).nome.localeCompare(dados.get(c).nome),
        za: (a, c) => dados.get(c).nome.localeCompare(dados.get(a).nome),
      }[ordem];
      cartoes.sort(cmp).forEach((c) => grade.append(c));
      $$('[data-ordem]', filtro).forEach((x) => x.classList.toggle('ativo', x === b));
    });
  }

  // ---------- contato ----------
  const contato = $('.js-contato');
  if (contato) contato.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(contato);
    const partes = [`Olá! Meu nome é ${f.get('nome')}.`, f.get('mensagem')];
    if (f.get('email')) partes.push(`E-mail: ${f.get('email')}`);
    if (f.get('telefone')) partes.push(`Telefone: ${f.get('telefone')}`);
    window.open(linkWhats(partes.join('\n\n')), '_blank', 'noopener');
  });
})();
