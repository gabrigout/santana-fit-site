/* Santana Fit - monta as páginas a partir de assets/js/produtos.js */
(function () {
  var S = window.SANTANA, lista = S.produtos, demo = S.demonstracao === true;
  var porId = {};
  lista.forEach(function (p) { porId[p.id] = p; });

  var real = function (v) { return "R$ " + v.toFixed(2).replace(".", ","); };
  var foto = function (p, i) { return "assets/img/produtos/" + p.fotos[i || 0]; };
  var link = function (p) { return "shop-single.html?p=" + encodeURIComponent(p.id); };
  // Pix x cartão nas compras pelo site: o preço do site é o do Pix; o cartão tem o acréscimo da taxa.
  // A etiqueta mostra a diferença como desconto no Pix (ex.: cartão +4,4% = 4% OFF no Pix).
  var acrCartao = Number(S.cartaoOnlineAcrescimo) || 0;
  var precoCartao = function (v) { return Math.round(v * (1 + acrCartao / 100) * 100) / 100; };
  var offPix = acrCartao ? Math.round(acrCartao / (100 + acrCartao) * 100) : 0;
  var etiquetaPix = function () { var t = el("span", "tag-pix", offPix + "% OFF no Pix"); return t; };
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  var linkWhatsApp = function (nome) {
    var msg = "Olá! Vi o produto *" + nome + "* no site da Santana Fit e quero fazer um pedido.";
    return "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(msg);
  };
  var botaoWhatsApp = function (p, cls) {
    var a = el("a", "btn btn-success " + (cls || ""));
    a.href = p.esgotado
      ? "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent("Olá! O produto *" + p.nome + "* está esgotado no site. Me avise quando voltar?")
      : linkWhatsApp(p.nome);
    a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = '<i class="fab fa-whatsapp me-1"></i> ';
    a.appendChild(document.createTextNode(p.esgotado ? "Avise-me quando chegar" : "Comprar pelo WhatsApp"));
    return a;
  };

  // Disponível para a sacola (sacola.js)
  window.SantanaLoja = { porId: porId, real: real, foto: foto, link: link, linkWhatsApp: linkWhatsApp };

  // Cartão de produto (Coleção e destaques)
  var cartao = function (p, colClass) {
    var col = el("div", colClass + " produto");
    col.setAttribute("data-cat", p.categoria);
    var card = el("div", "cartao h-100" + (p.esgotado ? " esgotado" : ""));
    var a = el("a"); a.href = link(p);
    a.className = "cartao-foto";
    if (p.esgotado) a.appendChild(el("span", "tag-esgotado", "Esgotado"));
    var img = el("img", "foto-produto");
    img.src = foto(p); img.alt = p.nome; img.loading = "lazy";
    a.appendChild(img); card.appendChild(a);
    var body = el("div", "cartao-corpo");
    body.appendChild(el("p", "cartao-cat", p.categoria));
    var nome = el("a", "cartao-nome", p.nome); nome.href = link(p);
    body.appendChild(nome);
    var precos = el("p", "cartao-precos");
    precos.appendChild(el("span", "cartao-preco", real(p.preco)));
    if (offPix) precos.appendChild(etiquetaPix());
    body.appendChild(precos);
    if (offPix) body.appendChild(el("p", "cartao-cartao", "ou " + real(precoCartao(p.preco)) + " no cartão"));
    if (p.atacado) body.appendChild(el("p", "cartao-atacado", "Atacado " + real(p.atacado) + " (3+ peças)"));
    var acoes = el("div", "cartao-acoes");
    if (window.Sacola) acoes.appendChild(window.Sacola.botaoAdicionar(p));
    var wz = el("a", "cartao-whats"); wz.href = p.esgotado ? "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent("Olá! O produto *" + p.nome + "* está esgotado no site. Me avise quando voltar?") : linkWhatsApp(p.nome); wz.target = "_blank"; wz.rel = "noopener";
    wz.innerHTML = '<i class="fab fa-whatsapp"></i> '; wz.appendChild(document.createTextNode(p.esgotado ? "Avise-me quando chegar" : "Pedir pelo WhatsApp"));
    acoes.appendChild(wz);
    body.appendChild(acoes);
    card.appendChild(body); col.appendChild(card);
    return col;
  };

  // Faixas do topo, controladas pelo painel (aviso da loja, loja pausada) ou pelo modo demonstração
  var faixa = function (cls, txt) {
    var f = el("div", cls, txt); f.setAttribute("role", "note");
    document.body.insertBefore(f, document.body.firstChild);
  };
  if (S.aviso && S.aviso.texto && (!S.aviso.ate || Date.now() < Date.parse(S.aviso.ate))) faixa("faixa-aviso", S.aviso.texto);
  if (S.pausada === true) faixa("faixa-aviso faixa-pausa", S.mensagemPausa || "A loja está pausada por enquanto. Volte em breve.");

  // Modo demonstração: faixa de aviso e dados de exemplo. Com a demonstração desligada,
  // endereço, e-mail e depoimentos reais (enviados pelo painel) aparecem sem a faixa.
  if (demo || S.demonstracao === false) {
    if (demo) faixa("aviso-demo", "Versão de demonstração: endereço, e-mail e depoimentos são exemplos.");
    var L = S.loja || {};
    if (L.endereco) document.querySelectorAll(".rodape-endereco").forEach(function (e) { e.textContent = L.endereco; });
    var end = document.getElementById("contato-endereco");
    if (end && L.endereco) {
      end.textContent = ""; end.appendChild(document.createTextNode(L.endereco));
      if (L.tipo) { end.appendChild(el("br")); end.appendChild(document.createTextNode(L.tipo + ".")); }
    }
    var em = document.getElementById("contato-email"); if (em && L.email) { em.textContent = L.email; em.hidden = false; }
    var sl = document.getElementById("sobre-loja"); if (sl && L.tipo) { sl.textContent = L.tipo + "."; sl.hidden = false; }
    var dep = document.getElementById("lista-depoimentos");
    if (dep && (S.depoimentos || []).length) {
      S.depoimentos.forEach(function (d) {
        var col = el("div", "col-md-4"), fig = el("figure", "h-100 p-4 border bg-white mb-0");
        fig.appendChild(el("blockquote", "mb-3", "“" + d.texto + "”"));
        fig.appendChild(el("figcaption", "text-success", d.nome));
        col.appendChild(fig); dep.appendChild(col);
      });
      document.getElementById("depoimentos").hidden = false;
    }
  }

  // Início: destaques
  var dest = document.getElementById("destaques");
  if (dest) {
    lista.filter(function (p) { return p.destaque; }).slice(0, 3).forEach(function (p) {
      dest.appendChild(cartao(p, "col-12 col-md-4 mb-4"));
    });
  }

  // Coleção: lista, categorias e filtro
  var grade = document.getElementById("lista-produtos");
  if (grade) {
    grade.textContent = "";
    lista.forEach(function (p) { grade.appendChild(cartao(p, "col-6 col-md-4 mb-4")); });
    var menu = document.getElementById("lista-categorias");
    ["Todos"].concat(S.categorias).forEach(function (c) {
      var li = el("li", "pb-2"), a = el("a", "h3 text-decoration-none text-dark filtro-link", c);
      a.href = "#"; a.setAttribute("data-filtro", c); li.appendChild(a); menu.appendChild(li);
    });
    var filtros = menu.querySelectorAll("[data-filtro]");
    var itens = grade.querySelectorAll(".produto");
    var contador = document.getElementById("contador");
    var aplicar = function (cat) {
      var n = 0;
      itens.forEach(function (e) { var ok = cat === "Todos" || e.getAttribute("data-cat") === cat; e.hidden = !ok; if (ok) n++; });
      filtros.forEach(function (a) { a.classList.toggle("ativo", a.getAttribute("data-filtro") === cat); });
      if (contador) contador.textContent = n + (n === 1 ? " produto" : " produtos");
    };
    filtros.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); aplicar(a.getAttribute("data-filtro")); }); });
    var inicial = new URLSearchParams(location.search).get("cat");
    aplicar(inicial && S.categorias.indexOf(inicial) >= 0 ? inicial : "Todos");
  }

  // Produto
  var alvo = document.getElementById("produto-detalhe");
  if (alvo) {
    var p = porId[new URLSearchParams(location.search).get("p")] || lista[0];
    document.title = "Santana Fit | " + p.nome;
    var img = document.getElementById("produto-foto");
    img.src = foto(p); img.alt = p.nome;
    var minis = document.getElementById("produto-miniaturas");
    if (minis && p.fotos.length > 1) {
      p.fotos.forEach(function (f, i) {
        var b = el("button", "miniatura" + (i === 0 ? " ativa" : ""));
        b.type = "button"; b.setAttribute("aria-label", "Foto " + (i + 1) + " de " + p.nome);
        var t = el("img"); t.src = foto(p, i); t.alt = ""; b.appendChild(t);
        b.addEventListener("click", function () {
          img.src = foto(p, i);
          minis.querySelectorAll(".miniatura").forEach(function (x) { x.classList.remove("ativa"); });
          b.classList.add("ativa");
        });
        minis.appendChild(b);
      });
    }
    document.getElementById("produto-nome").textContent = p.nome;
    document.getElementById("produto-categoria").textContent = p.categoria;
    document.getElementById("produto-descricao").textContent = p.descricao;
    var pr = document.getElementById("produto-preco"); pr.textContent = real(p.preco); pr.hidden = false;
    if (offPix) {
      pr.appendChild(etiquetaPix());
      var pc = el("p", "produto-cartao", "ou " + real(precoCartao(p.preco)) + " no cartão em até 12x");
      pr.insertAdjacentElement("afterend", pc);
    }
    var info = document.getElementById("produto-info");
    info.textContent = "";
    var linhas = [];
    if (p.atacado) linhas.push(["Atacado", real(p.atacado) + " a partir de " + S.atacadoMinimo + " peças (pode misturar o catálogo)"]);
    if (p.tamanhos.length) linhas.push(["Tamanho", p.tamanhos.join(", ")]);
    if (p.tecido) linhas.push(["Tecido", p.tecido]);
    if (p.nota) linhas.push(["Observação", p.nota]);
    linhas.push(["Pagamento", "Pix pelo preço do site ou cartão em até 12x" + (S.cartaoOnlineAcrescimo ? " (cartão +" + String(S.cartaoOnlineAcrescimo).replace(".", ",") + "%)" : "") + ", ou dinheiro na entrega."]);
    linhas.push(["Entrega", "Belém e região, com frete pela distância a partir de R$ 3,00. Retirada na loja grátis."]);
    linhas.forEach(function (l) {
      var li = el("li"); li.appendChild(el("strong", null, l[0] + ": ")); li.appendChild(document.createTextNode(l[1])); info.appendChild(li);
    });
    var acoes = document.getElementById("produto-acoes");
    acoes.textContent = "";
    if (window.Sacola) acoes.appendChild(window.Sacola.formularioProduto(p));
    var c = el("div", "col-auto mt-2"); c.appendChild(botaoWhatsApp(p, "btn-lg")); acoes.appendChild(c);

    var rel = document.getElementById("relacionados");
    if (rel) {
      var outros = lista.filter(function (x) { return x.id !== p.id; });
      outros.filter(function (x) { return x.categoria === p.categoria; })
        .concat(outros.filter(function (x) { return x.categoria !== p.categoria; }))
        .slice(0, 4).forEach(function (r) {
          var col = el("div", "col-6 col-md-3 mb-4"), card = el("div", "cartao h-100");
          var a = el("a", "cartao-foto"); a.href = link(r);
          var i = el("img", "foto-produto"); i.src = foto(r); i.alt = r.nome; i.loading = "lazy";
          a.appendChild(i); card.appendChild(a);
          var b = el("div", "cartao-corpo"), n = el("a", "cartao-nome", r.nome); n.href = link(r);
          b.appendChild(el("p", "cartao-cat", r.categoria)); b.appendChild(n);
          var pr = el("p", "cartao-precos"); pr.appendChild(el("span", "cartao-preco", real(r.preco))); b.appendChild(pr);
          card.appendChild(b); col.appendChild(card); rel.appendChild(col);
        });
    }
  }
})();
