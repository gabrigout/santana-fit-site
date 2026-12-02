/*
  Santana Fit - sacola e finalização do pedido pelo WhatsApp.
  A sacola fica salva só no navegador de quem está comprando (localStorage).
  Nada é enviado para servidor: ao finalizar, o pedido abre no WhatsApp da loja.
  Carregue este arquivo DEPOIS de produtos.js e ANTES de loja.js.
*/
(function () {
  var S = window.SANTANA, CHAVE = "santanafit_sacola", memoria = [];
  var porId = {};
  S.produtos.forEach(function (p) { porId[p.id] = p; });
  var real = function (v) { return "R$ " + v.toFixed(2).replace(".", ","); };
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  function ler() {
    try { var v = JSON.parse(localStorage.getItem(CHAVE) || "[]"); return Array.isArray(v) ? v : []; }
    catch (e) { return memoria; }
  }
  function salvar(itens) {
    memoria = itens;
    try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch (e) { /* navegador sem armazenamento: fica só nesta página */ }
    atualizarContador();
  }
  function itensValidos() { return ler().filter(function (i) { return porId[i.id] && i.qtd > 0; }); }
  function totalPecas(itens) { return itens.reduce(function (s, i) { return s + i.qtd; }, 0); }

  function adicionar(id, tamanho, qtd) {
    var itens = ler(), achou = false;
    itens.forEach(function (i) { if (i.id === id && i.tamanho === tamanho) { i.qtd = Math.min(i.qtd + qtd, 50); achou = true; } });
    if (!achou) itens.push({ id: id, tamanho: tamanho, qtd: qtd });
    salvar(itens);
    aviso(porId[id].nome + " foi para a sacola.");
  }

  function atualizarContador() {
    var n = totalPecas(itensValidos());
    document.querySelectorAll(".contador-sacola").forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
  }

  // Aviso rápido no canto da tela
  var avisoEl, avisoTimer;
  function aviso(texto) {
    if (!avisoEl) {
      avisoEl = el("div", "aviso-sacola"); avisoEl.setAttribute("role", "status"); avisoEl.setAttribute("aria-live", "polite");
      document.body.appendChild(avisoEl);
    }
    avisoEl.textContent = texto + " ";
    var a = el("a", null, "Ver sacola"); a.href = "sacola.html"; avisoEl.appendChild(a);
    avisoEl.classList.add("visivel");
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () { avisoEl.classList.remove("visivel"); }, 3500);
  }

  // Cálculo do pedido: atacado a partir de N peças (pode misturar), acréscimo no cartão
  function calcular(itens, pagamento) {
    var pecas = totalPecas(itens), atacado = pecas >= S.atacadoMinimo;
    var linhas = itens.map(function (i) {
      var p = porId[i.id], unit = atacado && p.atacado ? p.atacado : p.preco;
      return { item: i, p: p, unit: unit, total: unit * i.qtd };
    });
    var subtotal = linhas.reduce(function (s, l) { return s + l.total; }, 0);
    var varejo = linhas.reduce(function (s, l) { return s + l.p.preco * l.item.qtd; }, 0);
    var taxa = pagamento === "Cartão de crédito" ? S.acrescimoCartao.credito : pagamento === "Cartão de débito" ? S.acrescimoCartao.debito : 0;
    var acrescimo = Math.round(subtotal * taxa * 100) / 100;
    return { linhas: linhas, pecas: pecas, atacado: atacado, subtotal: subtotal, economia: varejo - subtotal, taxa: taxa, acrescimo: acrescimo, total: subtotal + acrescimo };
  }

  // ----- Componentes usados por loja.js -----
  function botaoAdicionar(p) {
    var b;
    if (p.tamanhos.length > 1) {
      b = el("a", "btn btn-outline-dark btn-sm", "Escolher tamanho");
      b.href = "shop-single.html?p=" + encodeURIComponent(p.id);
    } else {
      b = el("button", "btn btn-outline-dark btn-sm");
      b.type = "button";
      b.innerHTML = '<i class="fa fa-shopping-bag me-1"></i> ';
      b.appendChild(document.createTextNode("Adicionar à sacola"));
      b.addEventListener("click", function () { adicionar(p.id, p.tamanhos[0] || "", 1); });
    }
    return b;
  }

  function formularioProduto(p) {
    var f = el("form", "col-12 form-produto");
    var linha = el("div", "d-flex flex-wrap gap-3 align-items-end mb-3");
    var tam = null;
    if (p.tamanhos.length > 1) {
      var g1 = el("div"), l1 = el("label", "form-label d-block", "Tamanho"); l1.htmlFor = "produto-tamanho";
      tam = el("select", "form-select"); tam.id = "produto-tamanho";
      var o0 = el("option", null, "Escolha"); o0.value = ""; tam.appendChild(o0);
      p.tamanhos.forEach(function (t) { var o = el("option", null, t); o.value = t; tam.appendChild(o); });
      g1.appendChild(l1); g1.appendChild(tam); linha.appendChild(g1);
    }
    var g2 = el("div"), l2 = el("label", "form-label d-block", "Quantidade"); l2.htmlFor = "produto-qtd";
    var qtd = el("input", "form-control qtd-campo"); qtd.id = "produto-qtd"; qtd.type = "number"; qtd.min = 1; qtd.max = 50; qtd.value = 1;
    g2.appendChild(l2); g2.appendChild(qtd); linha.appendChild(g2);
    var bt = el("button", "btn btn-success btn-lg"); bt.type = "submit";
    bt.innerHTML = '<i class="fa fa-shopping-bag me-1"></i> '; bt.appendChild(document.createTextNode("Adicionar à sacola"));
    linha.appendChild(bt);
    var erro = el("p", "text-danger small mb-0"); erro.hidden = true; erro.setAttribute("role", "alert");
    f.appendChild(linha); f.appendChild(erro);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = tam ? tam.value : (p.tamanhos[0] || "");
      if (tam && !t) { erro.textContent = "Escolha o tamanho antes de adicionar."; erro.hidden = false; tam.focus(); return; }
      var n = Math.max(1, Math.min(50, parseInt(qtd.value, 10) || 1));
      erro.hidden = true;
      adicionar(p.id, t, n);
    });
    return f;
  }

  window.Sacola = { botaoAdicionar: botaoAdicionar, formularioProduto: formularioProduto, adicionar: adicionar };

  // ----- Página Finalizar compra (sacola.html) -----
  function paginaSacola() {
    var lista = document.getElementById("sacola-itens");
    if (!lista) return;
    var vazia = document.getElementById("sacola-vazia"), cheia = document.getElementById("sacola-conteudo");
    var form = document.getElementById("form-pedido");
    var obs = document.getElementById("pedido-obs"), contObs = document.getElementById("pedido-obs-contador");
    var blocoEndereco = document.getElementById("bloco-endereco");
    var botao = document.getElementById("finalizar-pedido");
    var erros = document.getElementById("pedido-erros");
    var enviado = document.getElementById("pedido-enviado");

    function valor(nome) { var c = form.querySelector('[name="' + nome + '"]:checked') || form.elements[nome]; return c ? String(c.value || "").trim() : ""; }

    function mensagem(c) {
      var m = ["*Novo pedido pelo site - Santana Fit*", "", "*Itens*"];
      c.linhas.forEach(function (l) {
        m.push("- " + l.item.qtd + "x " + l.p.nome + (l.item.tamanho ? " (tam. " + l.item.tamanho + ")" : "") + " - " + real(l.total));
      });
      m.push("");
      m.push("Subtotal: " + real(c.subtotal) + (c.atacado ? " (preço de atacado, " + c.pecas + " peças)" : ""));
      if (c.acrescimo) m.push("Acréscimo do cartão (" + Math.round(c.taxa * 100) + "%): " + real(c.acrescimo));
      m.push("*Total: " + real(c.total) + "*");
      m.push("Frete: a combinar");
      m.push("");
      m.push("*Cliente:* " + valor("nome"));
      if (valor("telefone")) m.push("*Telefone:* " + valor("telefone"));
      var ent = valor("entrega");
      m.push("*Entrega:* " + ent);
      if (ent.indexOf("Entrega") === 0) {
        m.push("Endereço: " + valor("endereco") + (valor("bairro") ? ", " + valor("bairro") : "") + (valor("cep") ? " - CEP " + valor("cep") : ""));
        if (valor("referencia")) m.push("Referência: " + valor("referencia"));
      }
      m.push("*Pagamento:* " + valor("pagamento"));
      if (valor("obs")) { m.push(""); m.push("*Observações:* " + valor("obs")); }
      return m.join("\n");
    }

    function render() {
      var itens = itensValidos();
      vazia.hidden = itens.length > 0; cheia.hidden = itens.length === 0;
      if (!itens.length) return;
      var c = calcular(itens, valor("pagamento"));
      lista.textContent = "";
      c.linhas.forEach(function (l, idx) {
        var li = el("li", "item-sacola");
        var img = el("img"); img.src = "assets/img/produtos/" + l.p.fotos[0]; img.alt = ""; li.appendChild(img);
        var info = el("div", "item-info");
        var nome = el("a", "item-nome", l.p.nome); nome.href = "shop-single.html?p=" + encodeURIComponent(l.p.id); info.appendChild(nome);
        info.appendChild(el("div", "small text-muted", (l.item.tamanho ? "Tamanho " + l.item.tamanho + " · " : "") + real(l.unit) + " cada"));
        var ctr = el("div", "item-qtd");
        var menos = el("button", "btn btn-sm btn-outline-dark", "−"); menos.type = "button"; menos.setAttribute("aria-label", "Diminuir " + l.p.nome);
        var q = el("span", null, String(l.item.qtd)); q.setAttribute("aria-live", "polite");
        var mais = el("button", "btn btn-sm btn-outline-dark", "+"); mais.type = "button"; mais.setAttribute("aria-label", "Aumentar " + l.p.nome);
        var rem = el("button", "btn btn-sm btn-link text-danger", "Remover"); rem.type = "button";
        var mudar = function (d) {
          var todos = itensValidos();
          todos[idx].qtd = Math.max(0, Math.min(50, todos[idx].qtd + d));
          salvar(todos.filter(function (i) { return i.qtd > 0; })); render();
        };
        menos.addEventListener("click", function () { mudar(-1); });
        mais.addEventListener("click", function () { mudar(1); });
        rem.addEventListener("click", function () { mudar(-l.item.qtd); });
        ctr.appendChild(menos); ctr.appendChild(q); ctr.appendChild(mais); ctr.appendChild(rem);
        info.appendChild(ctr); li.appendChild(info);
        li.appendChild(el("div", "item-total", real(l.total)));
        lista.appendChild(li);
      });
      document.getElementById("resumo-subtotal").textContent = real(c.subtotal);
      var at = document.getElementById("resumo-atacado");
      if (c.atacado) { at.textContent = "Preço de atacado aplicado (" + c.pecas + " peças). Você economiza " + real(c.economia) + "."; }
      else { var f = S.atacadoMinimo - c.pecas; at.textContent = "Faltam " + f + (f === 1 ? " peça" : " peças") + " para o preço de atacado (pode misturar o catálogo)."; }
      var lAc = document.getElementById("linha-acrescimo");
      lAc.hidden = !c.acrescimo;
      document.getElementById("resumo-acrescimo-rotulo").textContent = "Acréscimo do cartão (" + Math.round(c.taxa * 100) + "%)";
      document.getElementById("resumo-acrescimo").textContent = real(c.acrescimo);
      document.getElementById("resumo-total").textContent = real(c.total);
      botao.href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(mensagem(c));
    }

    function validar() {
      var falta = [];
      if (!valor("nome")) falta.push("seu nome");
      var ent = valor("entrega");
      if (!ent) falta.push("a forma de entrega");
      else if (ent.indexOf("Entrega") === 0 && !valor("endereco")) falta.push("o endereço de entrega");
      if (!valor("pagamento")) falta.push("a forma de pagamento");
      return falta;
    }

    form.addEventListener("input", function () {
      blocoEndereco.hidden = valor("entrega").indexOf("Entrega") !== 0;
      if (contObs) contObs.textContent = obs.value.length + "/500";
      if (!erros.hidden && !validar().length) erros.hidden = true;
      render();
    });
    form.addEventListener("change", function () { form.dispatchEvent(new Event("input")); });
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    botao.addEventListener("click", function (e) {
      var falta = validar();
      if (falta.length) {
        e.preventDefault();
        erros.textContent = "Para finalizar, preencha " + falta.join(", ").replace(/, ([^,]*)$/, " e $1") + ".";
        erros.hidden = false; erros.focus();
        return;
      }
      erros.hidden = true;
      render();
      enviado.hidden = false;
    });

    document.getElementById("esvaziar-sacola").addEventListener("click", function () {
      salvar([]); enviado.hidden = true; render();
    });

    blocoEndereco.hidden = true;
    render();
  }

  document.addEventListener("DOMContentLoaded", function () { atualizarContador(); paginaSacola(); });
  if (document.readyState !== "loading") { atualizarContador(); paginaSacola(); }
})();
