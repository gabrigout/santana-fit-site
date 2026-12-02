/* Santana Fit - comportamento das páginas Coleção e Produto */
(function () {
  var S = window.SANTANA, lista = S.produtos;
  var foto = function (p) { return "assets/img/produtos/" + p.foto; };
  // Mensagem pronta com o nome do produto
  var linkWhatsApp = function (nome) {
    var msg = "Olá! Vi o produto *" + nome + "* no site da Santana Fit e quero saber valores, cores e tamanhos disponíveis.";
    return "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(msg);
  };
  var link = function (p) { return "shop-single.html?p=" + encodeURIComponent(p.id); };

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
    var p = lista.filter(function (x) { return x.id === id; })[0] || lista[0];
    document.title = "Santana Fit | " + p.nome;
    var img = document.getElementById("produto-foto");
    img.src = foto(p); img.alt = p.nome;
    document.getElementById("produto-nome").textContent = p.nome;
    document.getElementById("produto-categoria").textContent = p.categoria;
    document.getElementById("produto-descricao").textContent = p.descricao;
    alvo.setAttribute("data-produto", p.nome);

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
          '</a><p class="text-muted mb-0">' + r.categoria + '</p></div></div>';
        rel.appendChild(col);
      });
    }
  }
})();
