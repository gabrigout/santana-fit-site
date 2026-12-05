/*
  Santana Fit - servidor do site (Cloudflare Worker)

  O site continua sendo arquivos estáticos. Este Worker só responde em /api/*:
    POST /api/checkout   confere a sacola (preços e frete) e cria o link de pagamento na InfinitePay
    POST /api/confirmar  pergunta à InfinitePay se um pedido foi pago

  Configuração (Cloudflare > Workers > santana-fit-site > Settings > Variables and Secrets):
    INFINITEPAY_HANDLE    InfiniteTag da loja, sem o "$" (fica em wrangler.jsonc)
    SITE_URL              endereço público do site, para a volta depois do pagamento
    INFINITEPAY_API_KEY   (secreto, opcional) chave do Checkout. Só é necessária para cobrar
                          a taxa do cartão de quem paga no cartão (CARTAO_ACRESCIMO).
    CARTAO_ACRESCIMO      (opcional) substitui o "cartaoOnlineAcrescimo" de assets/js/produtos.js.
                          Ex.: "4.4" = cartão 4,4% mais caro; o Pix fica no preço normal.
                          Só vale com INFINITEPAY_API_KEY.

  Os preços nunca vêm do navegador: são lidos de assets/js/produtos.js e assets/data/frete.json.
*/

const API_PADRAO = "https://api.checkout.infinitepay.io";
const MAX_ITENS = 30;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      if (request.method !== "POST") return json({ erro: "Use POST." }, 405);
      if (url.pathname === "/api/checkout") return await checkout(request, env, url);
      if (url.pathname === "/api/confirmar") return await confirmar(request, env);
      return json({ erro: "Endereço não encontrado." }, 404);
    } catch (e) {
      return json({ erro: e.publico || "Não foi possível concluir agora. Tente de novo ou chame a loja no WhatsApp." }, e.status || 500);
    }
  },
};

function json(dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function falha(msg, status = 400) {
  const e = new Error(msg);
  e.publico = msg;
  e.status = status;
  return e;
}

const texto = (v, max = 120) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

// Lê os dados que o próprio site publica (a mesma fonte que a página usa)
async function lerDados(env, origem) {
  const [rp, rf] = await Promise.all([
    env.ASSETS.fetch(new Request(origem + "/assets/js/produtos.js")),
    env.ASSETS.fetch(new Request(origem + "/assets/data/frete.json")),
  ]);
  if (!rp.ok || !rf.ok) throw new Error("dados indisponíveis");
  const js = await rp.text();
  const ini = js.indexOf("{", js.indexOf("window.SANTANA"));
  const fim = js.lastIndexOf("}");
  const loja = JSON.parse(js.slice(ini, fim + 1));
  const frete = await rf.json();
  return { loja, frete };
}

function calcularPedido(corpo, loja, frete) {
  const porId = Object.fromEntries(loja.produtos.map((p) => [p.id, p]));
  const pedidos = Array.isArray(corpo.itens) ? corpo.itens.slice(0, MAX_ITENS) : [];
  const linhas = [];
  for (const i of pedidos) {
    const p = porId[texto(i.id, 80)];
    const qtd = Math.floor(Number(i.qtd));
    if (!p || !(qtd >= 1 && qtd <= 50)) continue;
    let tamanho = texto(i.tamanho, 20);
    if (p.tamanhos && p.tamanhos.length) {
      if (!p.tamanhos.includes(tamanho)) tamanho = p.tamanhos.length === 1 ? p.tamanhos[0] : "";
      if (!tamanho) throw falha("Escolha o tamanho de " + p.nome + ".");
    }
    linhas.push({ p, qtd, tamanho });
  }
  if (!linhas.length) throw falha("Sua sacola está vazia.");

  const pecas = linhas.reduce((s, l) => s + l.qtd, 0);
  const atacado = pecas >= (loja.atacadoMinimo || 3);
  const itens = linhas.map((l) => {
    const unit = atacado && l.p.atacado ? l.p.atacado : l.p.preco;
    return { id: l.p.id, nome: l.p.nome, tamanho: l.tamanho, qtd: l.qtd, unitCentavos: Math.round(unit * 100) };
  });

  const e = corpo.entrega || {};
  let entrega;
  if (e.tipo === "retirada") {
    entrega = { tipo: "retirada", freteCentavos: 0 };
  } else {
    const reg = frete.regioes.find((r) => r.nome === texto(e.regiao, 40));
    const b = reg && reg.bairros.find((x) => x.nome === texto(e.bairro, 60));
    if (!b) throw falha("Escolha a cidade e o bairro da entrega.");
    if (b.frete == null) throw falha("Para " + b.nome + " o frete é combinado pelo WhatsApp.");
    const endereco = texto(e.endereco, 120), numero = texto(e.numero, 20);
    if (!endereco) throw falha("Informe o endereço de entrega.");
    entrega = {
      tipo: "entrega", regiao: reg.nome, bairro: b.nome, km: b.km, freteCentavos: Math.round(b.frete * 100),
      endereco, numero, complemento: texto(e.complemento, 80), referencia: texto(e.referencia, 120),
      cep: texto(e.cep, 9).replace(/\D/g, "").slice(0, 8),
    };
  }
  const subtotalCentavos = itens.reduce((s, i) => s + i.unitCentavos * i.qtd, 0);
  return { itens, pecas, atacado, entrega, subtotalCentavos, totalCentavos: subtotalCentavos + entrega.freteCentavos };
}

async function checkout(request, env, url) {
  const handle = texto(env.INFINITEPAY_HANDLE, 60).replace(/^\$/, "");
  if (!handle && !env.INFINITEPAY_API_KEY) throw falha("Pagamento online ainda não configurado. Chame a loja no WhatsApp.", 503);
  let corpo;
  try { corpo = await request.json(); } catch { throw falha("Pedido inválido."); }

  const { loja, frete } = await lerDados(env, url.origin);
  const ped = calcularPedido(corpo, loja, frete);
  const nome = texto(corpo.cliente && corpo.cliente.nome, 80);
  const telefone = texto(corpo.cliente && corpo.cliente.telefone, 20).replace(/\D/g, "");
  if (!nome) throw falha("Informe seu nome.");
  if (telefone.length < 10 || telefone.length > 13) throw falha("Informe um telefone com DDD.");

  // Taxa do cartão (opção A): preço do cartão = preço + acréscimo; o Pix recebe o desconto equivalente.
  const chave = env.INFINITEPAY_API_KEY;
  const acrescimo = chave ? Math.max(0, Math.min(15, Number(env.CARTAO_ACRESCIMO) || Number(loja.cartaoOnlineAcrescimo) || 0)) : 0;
  const fator = 1 + acrescimo / 100;

  const items = ped.itens.map((i) => ({
    description: texto(i.nome + (i.tamanho && i.tamanho !== "Único" ? " (tam. " + i.tamanho + ")" : "") + (ped.atacado ? " - atacado" : ""), 100),
    quantity: i.qtd,
    price: Math.round(i.unitCentavos * fator),
  }));
  if (ped.entrega.freteCentavos > 0) {
    items.push({ description: texto("Frete - " + ped.entrega.bairro + " (" + ped.entrega.regiao + ")", 100), quantity: 1, price: Math.round(ped.entrega.freteCentavos * fator) });
  }

  const d = new Date();
  const orderNsu = "SF-" + d.toISOString().slice(0, 10).replace(/-/g, "") + "-" + crypto.randomUUID().slice(0, 8);
  const site = (texto(env.SITE_URL, 200) || url.origin).replace(/\/$/, "");
  const payload = {
    items,
    order_nsu: orderNsu,
    redirect_url: site + "/pedido",
    customer: { name: nome, phone_number: "+" + (telefone.startsWith("55") && telefone.length > 11 ? telefone : "55" + telefone) },
  };
  if (handle) payload.handle = handle;
  if (ped.entrega.tipo === "entrega") {
    payload.address = {
      cep: ped.entrega.cep || undefined, street: ped.entrega.endereco, number: ped.entrega.numero || "s/n",
      neighborhood: ped.entrega.bairro, city: ped.entrega.regiao === "Ananindeua" || ped.entrega.regiao === "Marituba" || ped.entrega.regiao === "Benevides" ? ped.entrega.regiao : "Belém",
      state: "PA", complement: ped.entrega.complemento || undefined,
    };
  }
  if (chave) {
    payload.options = { single_payment: true, assured_installments: 1 };
    if (acrescimo > 0) payload.options.discounts = { pix: Math.round((acrescimo / fator) * 100) / 100 };
  }

  const headers = { "content-type": "application/json" };
  if (chave) headers["X-Api-Key"] = chave;
  const base = (env.INFINITEPAY_API_BASE || API_PADRAO).replace(/\/$/, "");
  const r = await fetch(base + "/links", { method: "POST", headers, body: JSON.stringify(payload) });
  let resp = null;
  try { resp = await r.json(); } catch { resp = null; }
  const link = resp && (resp.url || resp.link || resp.checkout_url || (resp.data && (resp.data.url || resp.data.link)));
  if (!r.ok || typeof link !== "string" || !/^https:\/\//.test(link)) {
    console.log("InfinitePay /links falhou", r.status, JSON.stringify(resp).slice(0, 500));
    throw falha("O pagamento online está indisponível agora. Tente de novo em instantes ou chame a loja no WhatsApp.", 502);
  }

  return json({
    link,
    pedido: {
      numero: orderNsu, itens: ped.itens, pecas: ped.pecas, atacado: ped.atacado, entrega: ped.entrega,
      subtotalCentavos: ped.subtotalCentavos, totalCentavos: ped.totalCentavos, acrescimoCartao: acrescimo,
      cliente: { nome, telefone },
    },
  });
}

async function confirmar(request, env) {
  let c;
  try { c = await request.json(); } catch { throw falha("Consulta inválida."); }
  const handle = texto(env.INFINITEPAY_HANDLE, 60).replace(/^\$/, "");
  const corpo = {
    handle,
    order_nsu: texto(c.order_nsu, 80),
    transaction_nsu: texto(c.transaction_nsu, 80),
    slug: texto(c.slug, 80),
  };
  if (!corpo.order_nsu || !corpo.slug) throw falha("Faltam dados do pagamento.");
  const headers = { "content-type": "application/json" };
  if (env.INFINITEPAY_API_KEY) headers["X-Api-Key"] = env.INFINITEPAY_API_KEY;
  const base = (env.INFINITEPAY_API_BASE || API_PADRAO).replace(/\/$/, "");
  const r = await fetch(base + "/payment_check", { method: "POST", headers, body: JSON.stringify(corpo) });
  let resp = null;
  try { resp = await r.json(); } catch { resp = null; }
  if (!resp) throw falha("Não foi possível confirmar agora. Tente de novo em instantes.", 502);
  return json({
    pago: resp.success === true && resp.paid === true,
    valorCentavos: Number(resp.paid_amount || resp.amount) || null,
    parcelas: Number(resp.installments) || null,
    metodo: resp.capture_method === "pix" ? "Pix" : resp.capture_method === "credit_card" ? "Cartão de crédito" : null,
  });
}
