/* Santana Fit - comportamento das páginas (lê os dados de produtos.js) */
(function () {
  var S = window.SANTANA, lista = S.produtos, demo = S.demonstracao === true;
  var porId = {};
  lista.forEach(function (p) { porId[p.id] = p; });

  var foto = function (p) { return "assets/img/produtos/" + p.foto; };
  var link = function (p) { return "shop-single.html?p=" + encodeURIComponent(p.id); };
  var real = function (v) { return "R$ " + v.toFixed(2).replace(".", ","); };
  var texto = function (id, t) { var el = document.getElementById(id); if (el) { el.textContent = t; el.hidden = false; } return el; };

  // Mensagem pronta com o nome do produto
  var linkWhatsApp = function (nome) {
    var msg = "Olá! Vi o produto *" + nome + "* no site da Santana Fit e quero saber valores, cores e tamanhos disponíveis.";
    return "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(msg);
  };

  // Modo demonstração: faixa de aviso e dados de exemplo
  if (demo) {
    var aviso = document.createElement("div");
    aviso.className = "aviso-demo";
    aviso.setAttribute("role", "note");
    aviso.textContent = "Versão de demonstração: preços, tamanhos, cores, endereço, e-mail e depoimentos são exemplos.";
    document.body.insertBefore(aviso, document.body.firstChild);

    document.querySelectorAll(".preco[data-id]").forEach(function (el) {
      var p = porId[el.getAttribute("data-id")];
      if (p && p.preco) el.textContent = real(p.preco);
    });
    document.querySelectorAll(".tamanhos[data-id]").forEach(function (el) {
      var p = porId[el.getAttribute("data-id")];
      if (p && p.tamanhos) { el.textContent = "Tamanhos: " + p.tamanhos.join(", "); el.hidden = false; }
    });
    document.querySelectorAll(".rodape-endereco").forEach(function (el) { el.textContent = S.loja.endereco; });

    var end = document.getElementById("contato-endereco");
    if (end) end.innerHTML = "";
    if (end) { end.appendChild(document.createTextNode(S.loja.endereco)); end.appendChild(document.createElement("br")); end.appendChild(document.createTextNode(S.loja.tipo + ".")); }
    texto("contato-email", S.loja.email);
    texto("sobre-loja", S.loja.tipo + ". Pagamento: " + S.loja.pagamento + ".");

    var dep = document.getElementById("lista-depoimentos");
    if (dep && S.depoimentos.length) {
      S.depoimentos.forEach(function (d) {
        var col = document.createElement("div");
        col.className = "col-md-4";
        var card = document.createElement("figure");
        card.className = "h-100 p-4 border bg-white mb-0";
        var q = document.createElement("blockquote"); q.className = "mb-3"; q.textContent = "“" + d.texto + "”";
        var c = document.createElement("figcaption"); c.className = "text-success"; c.textContent = d.nome;
        card.appendChild(q); card.appendChild(c); col.appendChild(card); dep.appendChild(col);
      });
      document.getElementById("depoimentos").hidden = false;
    }
  }

  // Coleção: filtro por categoria
  var filtros = document.querySelectorAll("[data-filtro]");
  if (filtros.length) {
    var itens = document.querySelectorAll(".produto");
    var contador = document.getElementById("contador");
    var aplicar = function (cat) {
      var n = 0;
      itens.forEach(function (el) {
        var ok = cat === "Todos" || el.getAttribute("data-cat") === cat;
        el.hidden = !ok; if (ok) n++;
      });
      filtros.forEach(function (a) {
        a.classList.toggle("ativo", a.getAttribute("data-filtro") === cat);
      });
      if (contador) contador.textContent = n + (n === 1 ? " produto" : " produtos");
    };
    filtros.forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); aplicar(a.getAttribute("data-filtro")); });
    });
    var inicial = new URLSearchParams(location.search).get("cat");
    aplicar(inicial && Array.prototype.some.call(filtros, function (a) { return a.getAttribute("data-filtro") === inicial; }) ? inicial : "Todos");
  }

  // Produto: preenche a página com o item escolhido na URL (?p=...)
  var alvo = document.getElementById("produto-detalhe");
  if (alvo) {
    var id = new URLSearchParams(location.search).get("p");
    var p = porId[id] || lista[0];
    document.title = "Santana Fit | " + p.nome;
    var img = document.getElementById("produto-foto");
    img.src = foto(p); img.alt = p.nome;
    document.getElementById("produto-nome").textContent = p.nome;
    document.getElementById("produto-categoria").textContent = p.categoria;
    document.getElementById("produto-descricao").textContent = p.descricao;
    alvo.setAttribute("data-produto", p.nome);

    if (demo) {
      if (p.preco) texto("produto-preco", real(p.preco));
      var info = document.getElementById("produto-info");
      if (info) {
        info.innerHTML = "";
        [["Tamanhos", p.tamanhos.join(", ")], ["Cores", p.cores.join(", ")], ["Pagamento", S.loja.pagamento],
         ["Entrega", "Belém e regiões. Varejo e atacado."]].forEach(function (l) {
          var li = document.createElement("li"), b = document.createElement("strong");
          b.textContent = l[0] + ": "; li.appendChild(b); li.appendChild(document.createTextNode(l[1])); info.appendChild(li);
        });
      }
    }

    var acoes = document.getElementById("produto-acoes");
    if (acoes) {
      acoes.innerHTML = '<div class="col-auto"><a class="btn btn-success btn-lg" target="_blank" rel="noopener" href="' +
        linkWhatsApp(p.nome) + '"><i class="fab fa-whatsapp me-1"></i> Comprar pelo WhatsApp</a></div>';
    }

    var rel = document.getElementById("relacionados");
    if (rel) {
      var outros = lista.filter(function (x) { return x.id !== p.id; });
      var mesma = outros.filter(function (x) { return x.categoria === p.categoria; });
      var resto = outros.filter(function (x) { return x.categoria !== p.categoria; });
      mesma.concat(resto).slice(0, 4).forEach(function (r) {
        var col = document.createElement("div");
        col.className = "col-6 col-md-3 mb-4";
        col.innerHTML = '<div class="card h-100 product-wap rounded-0"><a href="' + link(r) + '">' +
          '<img class="card-img-top rounded-0 foto-produto" src="' + foto(r) + '" alt="' + r.nome + '"></a>' +
          '<div class="card-body"><a href="' + link(r) + '" class="h5 text-decoration-none text-dark">' + r.nome +
          '</a><p class="text-muted mb-0">' + r.categoria + (demo && r.preco ? " · " + real(r.preco) : "") + '</p></div></div>';
        rel.appendChild(col);
      });
    }
  }
})();
