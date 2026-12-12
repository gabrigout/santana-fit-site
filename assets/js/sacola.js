/*
  Santana Fit - sacola e finalização do pedido.
  A sacola fica salva só no navegador de quem está comprando (localStorage).
  Pix ou cartão: o pedido vai para /api/checkout (worker/index.js), que confere preços e frete
  e devolve o link de pagamento da InfinitePay. Dinheiro: o pedido abre no WhatsApp da loja.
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

  // Cálculo do pedido: atacado a partir de N peças (pode misturar o catálogo)
  function calcular(itens) {
    var pecas = totalPecas(itens), atacado = pecas >= S.atacadoMinimo;
    var linhas = itens.map(function (i) {
      var p = porId[i.id], unit = atacado && p.atacado ? p.atacado : p.preco;
      return { item: i, p: p, unit: unit, total: Math.round(unit * i.qtd * 100) / 100 };
    });
    var subtotal = Math.round(linhas.reduce(function (s, l) { return s + l.total; }, 0) * 100) / 100;
    var varejo = linhas.reduce(function (s, l) { return s + l.p.preco * l.item.qtd; }, 0);
    return { linhas: linhas, pecas: pecas, atacado: atacado, subtotal: subtotal, economia: Math.round((varejo - subtotal) * 100) / 100 };
  }

  // ----- Componentes usados por loja.js -----
  function botaoAdicionar(p) {
    var b;
    if (p.esgotado) {
      b = el("button", "btn btn-escuro btn-sm w-100", "Esgotado");
      b.type = "button"; b.disabled = true;
    } else if (p.tamanhos.length > 1) {
      b = el("a", "btn btn-escuro btn-sm w-100", "Escolher tamanho");
      b.href = "shop-single.html?p=" + encodeURIComponent(p.id);
    } else {
      b = el("button", "btn btn-escuro btn-sm w-100");
      b.type = "button";
      b.innerHTML = '<i class="fa fa-shopping-bag me-1"></i> ';
      b.appendChild(document.createTextNode("Adicionar à sacola"));
      b.addEventListener("click", function () { adicionar(p.id, p.tamanhos[0] || "", 1); });
    }
    return b;
  }

  function formularioProduto(p) {
    if (p.esgotado) return el("p", "col-12 produto-cartao", "Esgotado por enquanto. Toque no botão abaixo e avisamos quando chegar.");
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
    var bt = el("button", "btn btn-escuro btn-lg"); bt.type = "submit";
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
  // Frete: tabela por bairro em assets/data/frete.json (a mesma que o servidor confere)
  var FRETE = null;

  function paginaSacola() {
    var lista = document.getElementById("sacola-itens");
    if (!lista) return;
    var vazia = document.getElementById("sacola-vazia"), cheia = document.getElementById("sacola-conteudo");
    var form = document.getElementById("form-pedido");
    var obs = document.getElementById("pedido-obs"), contObs = document.getElementById("pedido-obs-contador");
    var blocoEndereco = document.getElementById("bloco-endereco");
    var selRegiao = document.getElementById("pedido-regiao"), selBairro = document.getElementById("pedido-bairro");
    var notaFrete = document.getElementById("frete-nota");
    var btnPagar = document.getElementById("btn-pagar"), botaoWhats = document.getElementById("finalizar-pedido");
    var status = document.getElementById("pagar-status");
    var erros = document.getElementById("pedido-erros");
    var enviado = document.getElementById("pedido-enviado");

    function valor(nome) { var c = form.querySelector('[name="' + nome + '"]:checked') || form.elements[nome]; return c ? String(c.value || "").trim() : ""; }
    function bairroEscolhido() {
      if (!FRETE) return null;
      var r = FRETE.regioes.filter(function (x) { return x.nome === selRegiao.value; })[0];
      return r ? (r.bairros.filter(function (b) { return b.nome === selBairro.value; })[0] || null) : null;
    }
    // Frete em reais, null = a combinar, undefined = ainda não escolhido
    function freteAtual() {
      var t = valor("entrega");
      if (t === "retirada") return 0;
      if (t !== "entrega") return undefined;
      var b = bairroEscolhido();
      return b ? b.frete : undefined;
    }
    function soWhats() { var pg = valor("pagamento"); return pg === "dinheiro" || pg === "maquininha" || freteAtual() === null; }

    // Monta as listas de cidade e bairro
    function preencherRegioes() {
      selRegiao.textContent = "";
      var o0 = el("option", null, "Escolha"); o0.value = ""; selRegiao.appendChild(o0);
      FRETE.regioes.forEach(function (r) { var o = el("option", null, r.nome); o.value = r.nome; selRegiao.appendChild(o); });
    }
    function preencherBairros() {
      selBairro.textContent = "";
      var r = FRETE && FRETE.regioes.filter(function (x) { return x.nome === selRegiao.value; })[0];
      var o0 = el("option", null, r ? "Escolha o bairro" : "Escolha a cidade"); o0.value = ""; selBairro.appendChild(o0);
      selBairro.disabled = !r;
      if (r) r.bairros.forEach(function (b) {
        var o = el("option", null, b.nome + " · " + (b.frete == null ? "a combinar" : b.frete === 0 ? "grátis" : real(b.frete)));
        o.value = b.nome; selBairro.appendChild(o);
      });
    }

    function mensagem(c, f) {
      var m = ["*Novo pedido pelo site - Santana Fit*", "", "*Itens*"];
      c.linhas.forEach(function (l) {
        m.push("- " + l.item.qtd + "x " + l.p.nome + (l.item.tamanho && l.item.tamanho !== "Único" ? " (tam. " + l.item.tamanho + ")" : "") + " - " + real(l.total));
      });
      m.push("");
      m.push("Subtotal: " + real(c.subtotal) + (c.atacado ? " (preço de atacado, " + c.pecas + " peças)" : ""));
      m.push("Frete: " + (f == null ? "a combinar" : f === 0 ? "grátis" : real(f)));
      if (f != null) m.push("*Total: " + real(c.subtotal + f) + "*");
      m.push("");
      m.push("*Cliente:* " + valor("nome"));
      m.push("*WhatsApp:* " + valor("telefone"));
      if (valor("entrega") === "retirada") m.push("*Entrega:* retirar na loja");
      else {
        m.push("*Entrega:* " + valor("bairro") + ", " + valor("regiao"));
        m.push("Endereço: " + valor("endereco") + (valor("numero") ? ", " + valor("numero") : "") + (valor("complemento") ? " - " + valor("complemento") : "") + (valor("cep") ? " - CEP " + valor("cep") : ""));
        if (valor("referencia")) m.push("Referência: " + valor("referencia"));
      }
      m.push("*Pagamento:* " + (valor("pagamento") === "dinheiro" ? "Dinheiro" : valor("pagamento") === "maquininha" ? "Cartão de débito na maquininha (confirmar se a loja leva a maquininha na entrega)" : "a combinar"));
      if (valor("obs")) { m.push(""); m.push("*Observações:* " + valor("obs")); }
      return m.join("\n");
    }

    // Loja pausada pelo painel: avisa e não deixa finalizar
    var pausada = S.pausada === true;
    if (pausada) {
      var av = el("p", "nota-atacado mb-3", S.mensagemPausa || "A loja está pausada por enquanto. Volte em breve."); av.setAttribute("role", "alert");
      btnPagar.parentNode.insertBefore(av, btnPagar);
    }
    function render() {
      var itens = itensValidos();
      vazia.hidden = itens.length > 0; cheia.hidden = itens.length === 0;
      if (!itens.length) return;
      var c = calcular(itens), f = freteAtual();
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
      else { var falta = S.atacadoMinimo - c.pecas; at.textContent = "Faltam " + falta + (falta === 1 ? " peça" : " peças") + " para o preço de atacado (pode misturar o catálogo)."; }
      document.getElementById("resumo-frete").textContent = f === undefined ? "Escolha a entrega" : f === null ? "A combinar" : f === 0 ? "Grátis" : real(f);
      document.getElementById("resumo-total").textContent = real(c.subtotal + (f || 0)) + (f === undefined || f === null ? " + frete" : "");
      // Compra no cartão pelo site: mostra o valor com o acréscimo (o Pix fica no total acima)
      var pct = Number(S.cartaoOnlineAcrescimo) || 0, linhaCartao = document.getElementById("linha-cartao");
      if (linhaCartao) {
        var mostra = pct > 0 && valor("pagamento") === "online" && f !== undefined && f !== null;
        linhaCartao.hidden = !mostra;
        var tagTotal = document.getElementById("tag-pix-total");
        if (tagTotal) { tagTotal.hidden = !mostra; tagTotal.textContent = Math.round(pct / (100 + pct) * 100) + "% OFF no Pix"; }
        if (mostra) document.getElementById("resumo-cartao").textContent = real(Math.round((c.subtotal + f) * (1 + pct / 100) * 100) / 100) + " à vista";
      }
      var b = bairroEscolhido();
      if (notaFrete) {
        notaFrete.hidden = valor("entrega") !== "entrega" || !b;
        if (b) notaFrete.textContent = b.frete == null
          ? "Para " + b.nome + " o frete é combinado pelo WhatsApp."
          : "Frete para " + b.nome + ": " + real(b.frete) + " (cerca de " + String(b.km).replace(".", ",") + " km da loja).";
      }
      var whats = soWhats();
      btnPagar.hidden = whats; botaoWhats.hidden = !whats;
      btnPagar.disabled = pausada || undefined; botaoWhats.classList.toggle("disabled", pausada); botaoWhats.setAttribute("aria-disabled", pausada ? "true" : "false");
      botaoWhats.href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(mensagem(c, f));
    }

    function validar() {
      var falta = [];
      if (!valor("nome")) falta.push("seu nome");
      if (valor("telefone").replace(/\D/g, "").length < 10) falta.push("seu WhatsApp com DDD");
      var ent = valor("entrega");
      if (!ent) falta.push("a forma de entrega");
      else if (ent === "entrega") {
        if (!bairroEscolhido()) falta.push("a cidade e o bairro");
        if (!valor("endereco")) falta.push("a rua");
      }
      if (!valor("pagamento")) falta.push("a forma de pagamento");
      return falta;
    }
    function mostrarErro(texto) { erros.textContent = texto; erros.hidden = false; erros.focus(); }
    function errosValidacao() {
      var falta = validar();
      if (!falta.length) { erros.hidden = true; return false; }
      mostrarErro("Para finalizar, preencha " + falta.join(", ").replace(/, ([^,]*)$/, " e $1") + ".");
      return true;
    }

    form.addEventListener("input", function (ev) {
      if (ev.target === selRegiao) preencherBairros();
      blocoEndereco.hidden = valor("entrega") !== "entrega";
      if (contObs) contObs.textContent = obs.value.length + "/500";
      if (!erros.hidden && !validar().length) erros.hidden = true;
      render();
    });
    form.addEventListener("change", function () { form.dispatchEvent(new Event("input")); });
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    // Dinheiro (ou frete a combinar): pedido vai para o WhatsApp
    botaoWhats.addEventListener("click", function (e) {
      if (pausada || errosValidacao()) { e.preventDefault(); return; }
      render();
      enviado.hidden = false;
    });

    // Pix ou cartão: o servidor confere tudo e devolve o link de pagamento da InfinitePay
    btnPagar.addEventListener("click", function () {
      if (pausada || errosValidacao()) return;
      var itens = itensValidos();
      var corpo = {
        itens: itens.map(function (i) { return { id: i.id, qtd: i.qtd, tamanho: i.tamanho || "" }; }),
        cliente: { nome: valor("nome"), telefone: valor("telefone") },
        entrega: valor("entrega") === "retirada" ? { tipo: "retirada" } : {
          tipo: "entrega", regiao: valor("regiao"), bairro: valor("bairro"), endereco: valor("endereco"), numero: valor("numero"),
          complemento: valor("complemento"), cep: valor("cep"), referencia: valor("referencia"),
        },
      };
      btnPagar.disabled = true; status.hidden = false; erros.hidden = true;
      fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.d.link || !/^https:\/\//.test(res.d.link)) throw new Error(res.d.erro || "");
          try { localStorage.setItem("santanafit_ultimo_pedido", JSON.stringify({ pedido: res.d.pedido, obs: valor("obs"), criadoEm: new Date().toISOString() })); } catch (e) { /* segue sem guardar */ }
          window.location.href = res.d.link;
        })
        .catch(function (e) {
          btnPagar.disabled = false; status.hidden = true;
          mostrarErro((e && e.message) || "O pagamento online não abriu. Tente de novo ou escolha pagar em dinheiro para enviar pelo WhatsApp.");
        });
    });

    document.getElementById("esvaziar-sacola").addEventListener("click", function () {
      salvar([]); enviado.hidden = true; render();
    });

    blocoEndereco.hidden = true;
    var pctNum = Number(S.cartaoOnlineAcrescimo) || 0, tagOpcao = document.getElementById("tag-pix-opcao");
    if (tagOpcao) { if (pctNum) tagOpcao.textContent = Math.round(pctNum / (100 + pctNum) * 100) + "% OFF no Pix"; else tagOpcao.hidden = true; }
    render();
    // Frete: o servidor entrega a tabela do painel; se não houver servidor, usa o arquivo do site
    var buscarFrete = function (url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error("frete"); return r.json(); }); };
    buscarFrete("api/frete.json").catch(function () { return buscarFrete("assets/data/frete.json"); }).then(function (d) {
      FRETE = d; preencherRegioes(); preencherBairros(); render();
    }).catch(function () {
      selRegiao.textContent = ""; var o = el("option", null, "Não carregou. Atualize a página."); o.value = ""; selRegiao.appendChild(o);
    });
  }

  var iniciado = false;
  function iniciar() { if (iniciado) return; iniciado = true; atualizarContador(); paginaSacola(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
