/* Santana Fit - página "Pedido" (volta da InfinitePay depois do pagamento) */
(function () {
  if (!document.getElementById("pedido-verificando")) return;
  var S = window.SANTANA;
  var q = new URLSearchParams(location.search);
  var dados = { order_nsu: q.get("order_nsu") || "", slug: q.get("slug") || "", transaction_nsu: q.get("transaction_nsu") || "" };
  var comprovante = q.get("receipt_url") || "";
  var real = function (c) { return "R$ " + (c / 100).toFixed(2).replace(".", ","); };
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  var mostrar = function (id) {
    ["pedido-verificando", "pedido-pago", "pedido-pendente", "pedido-sem-dados"].forEach(function (x) { document.getElementById(x).hidden = x !== id; });
  };

  var salvo = null;
  try { salvo = JSON.parse(localStorage.getItem("santanafit_ultimo_pedido") || "null"); } catch (e) { salvo = null; }
  var ped = salvo && salvo.pedido && salvo.pedido.numero === dados.order_nsu ? salvo.pedido : null;

  var whatsAjuda = "Olá! Fiz um pedido pelo site da Santana Fit" + (dados.order_nsu ? " (pedido " + dados.order_nsu + ")" : "") + " e quero confirmar o pagamento.";
  document.getElementById("pedido-whats-ajuda").href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(whatsAjuda);

  function pago(info) {
    var t = document.getElementById("pedido-pago-texto");
    t.textContent = "Recebemos o seu pagamento" + (info.metodo ? " por " + info.metodo : "") + (info.parcelas > 1 ? " em " + info.parcelas + "x" : "") +
      (info.valorCentavos ? ", no valor de " + real(info.valorCentavos) : "") + ". Pedido " + dados.order_nsu + ".";
    var m = ["*Pedido pago pelo site - Santana Fit*", "Pedido: " + dados.order_nsu];
    if (info.metodo) m.push("Pagamento: " + info.metodo + (info.valorCentavos ? " - " + real(info.valorCentavos) : ""));
    if (ped) {
      var ul = document.getElementById("pedido-itens");
      m.push("", "*Itens*");
      ped.itens.forEach(function (i) {
        var nome = i.nome + (i.tamanho && i.tamanho !== "Único" ? " (tam. " + i.tamanho + ")" : "");
        var li = el("li", "item-sacola"); li.style.gridTemplateColumns = "1fr auto";
        li.appendChild(el("span", null, i.qtd + "× " + nome));
        li.appendChild(el("span", "item-total", real(i.unitCentavos * i.qtd)));
        ul.appendChild(li);
        m.push("- " + i.qtd + "x " + nome);
      });
      var dl = document.getElementById("pedido-valores");
      [["Subtotal", real(ped.subtotalCentavos)], ["Frete", ped.entrega.freteCentavos ? real(ped.entrega.freteCentavos) : "Grátis"], ["Total", real(ped.totalCentavos)]].forEach(function (l, i) {
        var d = el("div", i === 2 ? "total" : null); d.appendChild(el("dt", null, l[0])); d.appendChild(el("dd", null, l[1])); dl.appendChild(d);
      });
      var e = ped.entrega, txt;
      if (e.tipo === "retirada") { txt = "Retirada na loja: Tv. Estrela, 604, Pedreira. Avise a loja para combinar o horário."; m.push("", "*Entrega:* retirar na loja"); }
      else {
        var end = e.endereco + (e.numero ? ", " + e.numero : "") + (e.complemento ? " - " + e.complemento : "") + ", " + e.bairro + ", " + e.regiao + (e.cep ? " - CEP " + e.cep : "");
        txt = "Entrega em: " + end + ". A loja vai combinar o horário com você pelo WhatsApp.";
        m.push("", "*Entrega:* " + end);
        if (e.referencia) m.push("Referência: " + e.referencia);
      }
      document.getElementById("pedido-entrega").textContent = txt;
      m.push("", "*Cliente:* " + ped.cliente.nome, "*WhatsApp:* " + ped.cliente.telefone);
      if (salvo.obs) m.push("*Observações:* " + salvo.obs);
    }
    if (/^https:\/\//.test(comprovante)) {
      var c = document.getElementById("pedido-comprovante"); c.href = comprovante; c.hidden = false;
      m.push("", "Comprovante: " + comprovante);
    }
    document.getElementById("pedido-whats").href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(m.join("\n"));
    // Pedido pago: esvazia a sacola
    try { localStorage.setItem("santanafit_sacola", "[]"); } catch (e) { /* sem armazenamento */ }
    document.querySelectorAll(".contador-sacola").forEach(function (b) { b.textContent = "0"; b.hidden = true; });
    mostrar("pedido-pago");
  }

  function verificar() {
    if (!dados.order_nsu || !dados.slug) { mostrar("pedido-sem-dados"); return; }
    mostrar("pedido-verificando");
    fetch("/api/confirmar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(dados) })
      .then(function (r) { return r.json(); })
      .then(function (info) { if (info && info.pago) pago(info); else mostrar("pedido-pendente"); })
      .catch(function () { mostrar("pedido-pendente"); });
  }
  document.getElementById("pedido-reverificar").addEventListener("click", verificar);
  verificar();
})();
