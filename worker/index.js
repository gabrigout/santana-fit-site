/*
  Santana Fit - servidor do site (Cloudflare Worker)

  O site continua sendo arquivos estáticos. Este Worker só responde em /api/*:
    POST /api/checkout   confere a sacola (preços, estoque e frete) e cria o link de pagamento na InfinitePay
    POST /api/confirmar  pergunta à InfinitePay se um pedido foi pago
    POST /api/webhook/infinitepay  aviso da InfinitePay de que um pedido foi pago (sempre conferido com payment_check)
    GET  /api/catalogo.js  entrega o catálogo (window.SANTANA): do painel, ou do assets/js/produtos.js
    GET  /api/frete.json   entrega a tabela de frete: do painel, ou do assets/data/frete.json

  Painel de gestão (santana-fit-controle): quando ligado, é ele quem manda no catálogo e no frete.
  Contrato e como ligar: docs/painel.md. Sem o painel (ou se ele cair), o site usa os arquivos
  estáticos do repositório e continua vendendo normalmente.
    INTEGRACAO_TOKEN      (secreto) mesmo valor nos dois Workers; o painel recusa chamadas sem ele
    PAINEL                (Service Binding) liga este Worker ao Worker santana-fit-controle
    PAINEL_URL            (opcional, só para testes locais) endereço do painel quando não há binding
    INFINITEPAY_WEBHOOK   (opcional) "1" manda a InfinitePay avisar /api/webhook/infinitepay quando o pedido for pago

  Pedidos para o painel (F4): ao criar o link de pagamento o site avisa o painel (pedido.criado) e, quando o
  pagamento é confirmado (volta da cliente ou webhook), avisa pedido.pago. O aviso nunca bloqueia a compra:
  se o painel estiver fora, o site tenta de novo algumas vezes e segue. Contrato: santana-fit-controle/docs/integracao.md.

  Configuração (Cloudflare > Workers > santana-fit-site > Settings > Variables and Secrets):
    INFINITEPAY_HANDLE    InfiniteTag da loja, sem o "$" (fica em wrangler.jsonc)
    SITE_URL              endereço público do site, para a volta depois do pagamento
    INFINITEPAY_API_KEY   (secreto, opcional) chave do Checkout. Só é necessária para cobrar
                          a taxa do cartão de quem paga no cartão (CARTAO_ACRESCIMO).
    CARTAO_ACRESCIMO      (opcional) substitui o "cartaoOnlineAcrescimo" de assets/js/produtos.js.
                          Ex.: "4.4" = cartão 4,4% mais caro; o Pix fica no preço normal.
                          Só vale com INFINITEPAY_API_KEY.

  Os preços nunca vêm do navegador: vêm do painel (ou dos arquivos assets/js/produtos.js e assets/data/frete.json).
*/

const API_PADRAO = "https://api.checkout.infinitepay.io";
const MAX_ITENS = 30;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      if (request.method === "GET" && url.pathname === "/api/catalogo.js") return await entregarCatalogo(env, url);
      if (request.method === "GET" && url.pathname === "/api/frete.json") return await entregarFrete(env, url);
      if (request.method !== "POST") return json({ erro: "Use POST." }, 405);
      if (url.pathname === "/api/checkout") return await checkout(request, env, url, ctx);
      if (url.pathname === "/api/confirmar") return await confirmar(request, env, ctx);
      if (url.pathname === "/api/webhook/infinitepay") return await webhook(request, env);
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

// ---------- Dados: painel primeiro, arquivos do site como plano B ----------

const CACHE_FRESCO_S = 60;      // o painel é consultado no máximo a cada 60 s
const CACHE_ANTIGO_S = 86400;   // se o painel cair, vale a última resposta boa por até 1 dia

async function chamarPainel(env, caminho) {
  if (!env.INTEGRACAO_TOKEN) return null;
  const init = { headers: { authorization: "Bearer " + env.INTEGRACAO_TOKEN, accept: "application/json" }, signal: AbortSignal.timeout(2500) };
  try {
    let r;
    if (env.PAINEL) r = await env.PAINEL.fetch("https://painel" + caminho, init);
    else if (env.PAINEL_URL) r = await fetch(String(env.PAINEL_URL).replace(/\/$/, "") + caminho, init);
    else return null;
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// ---------- Pedidos para o painel (F4) ----------

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// Manda um evento de pedido ao painel (POST /interno/eventos). Tenta até 3 vezes (0 s, 1 s, 3 s):
// o painel pode estar reiniciando, ou o "pago" pode chegar antes de o "criado" terminar de gravar (404).
// Devolve true se o painel gravou (ou já tinha gravado) e false se não deu. Nunca lança erro:
// o aviso ao painel não pode derrubar a compra da cliente.
async function avisarPainel(env, evento) {
  if (!env.INTEGRACAO_TOKEN || (!env.PAINEL && !env.PAINEL_URL)) return false;
  const init = {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + env.INTEGRACAO_TOKEN },
    body: JSON.stringify(evento),
  };
  for (const pausa of [0, 1000, 3000]) {
    if (pausa) await esperar(pausa);
    try {
      const sinal = { signal: AbortSignal.timeout(5000) };
      const r = env.PAINEL
        ? await env.PAINEL.fetch("https://painel/interno/eventos", { ...init, ...sinal })
        : await fetch(String(env.PAINEL_URL).replace(/\/$/, "") + "/interno/eventos", { ...init, ...sinal });
      if (r.ok) return true;
      // 400, 401, 409...: repetir não adianta. 404 (falta o "criado") e 5xx podem melhorar.
      if (r.status !== 404 && r.status < 500) {
        console.log("painel recusou o evento", evento.tipo, evento.pedido.order_nsu, r.status, (await r.text()).slice(0, 200));
        return false;
      }
    } catch {
      // timeout ou painel fora do ar: tenta de novo
    }
  }
  console.log("painel não recebeu o evento", evento.tipo, evento.pedido.order_nsu);
  return false;
}

const metodoDoPainel = (captura) => (captura === "pix" ? "pix" : captura === "credit_card" ? "credito" : captura === "debit_card" ? "debito" : null);

function eventoCriado(orderNsu, ped, cliente) {
  const e = ped.entrega;
  return {
    id: "evt_" + orderNsu + "_criado",
    tipo: "pedido.criado",
    ocorrido_em: new Date().toISOString(),
    pedido: {
      order_nsu: orderNsu,
      origem: "site",
      atacado: ped.atacado,
      itens: ped.itens.map((i) => ({ produto_id: i.id, nome: i.nome, variacao: i.tamanho || "Único", qtd: i.qtd, unit_centavos: i.unitCentavos })),
      frete_centavos: e.freteCentavos,
      total_centavos: ped.totalCentavos,
      cliente: { nome: cliente.nome, whatsapp: cliente.telefone },
      entrega:
        e.tipo === "entrega"
          ? { tipo: "entrega", regiao: e.regiao, bairro: e.bairro, endereco: e.endereco, numero: e.numero, complemento: e.complemento, referencia: e.referencia, cep: e.cep }
          : { tipo: "retirada" },
    },
  };
}

// Evento curto: só o número do pedido e o pagamento (o site não guarda o pedido; o painel já tem).
function eventoPago(orderNsu, pg) {
  const pagamento = { parcelas: pg.parcelas || 1 };
  if (pg.metodo) pagamento.metodo = pg.metodo;
  if (pg.transaction_nsu) pagamento.transaction_nsu = pg.transaction_nsu;
  if (pg.slug) pagamento.slug = pg.slug;
  if (pg.comprovante_url && /^https:\/\//.test(pg.comprovante_url)) pagamento.comprovante_url = pg.comprovante_url;
  const pedido = { order_nsu: orderNsu, pagamento };
  if (pg.valorCentavos > 0) pedido.total_centavos = pg.valorCentavos;
  return { id: "evt_" + orderNsu + "_pago", tipo: "pedido.pago", ocorrido_em: new Date().toISOString(), pedido };
}

// Só entram produtos completos; um produto com defeito (ex.: sem foto) é descartado sozinho,
// sem derrubar o catálogo inteiro. Se não sobrar nenhum, vale o plano B.
function normalizarCatalogo(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.produtos) || !Array.isArray(d.categorias)) return null;
  const produtos = d.produtos.filter((p) =>
    p && typeof p.id === "string" && typeof p.nome === "string" && typeof p.categoria === "string" &&
    typeof p.preco === "number" && p.preco >= 0 && Array.isArray(p.fotos) && p.fotos.length > 0 && Array.isArray(p.tamanhos));
  return produtos.length ? { ...d, produtos } : null;
}
const freteValido = (d) =>
  d && typeof d === "object" && Array.isArray(d.regioes) && d.regioes.length > 0 &&
  d.regioes.every((r) => r && typeof r.nome === "string" && Array.isArray(r.bairros));

async function dadosDoPainel(env, tipo) {
  const cache = caches.default;
  const fresco = new Request("https://cache.interno/fresco/" + tipo);
  const antigo = new Request("https://cache.interno/antigo/" + tipo);
  const guardado = await cache.match(fresco);
  if (guardado) return guardado.json();
  const bruto = await chamarPainel(env, tipo === "catalogo" ? "/interno/catalogo" : "/interno/frete");
  const novo = tipo === "catalogo" ? normalizarCatalogo(bruto) : freteValido(bruto) ? bruto : null;
  if (novo) {
    const corpo = JSON.stringify(novo);
    const h = (s) => ({ "content-type": "application/json", "cache-control": "max-age=" + s });
    await Promise.all([cache.put(fresco, new Response(corpo, { headers: h(CACHE_FRESCO_S) })), cache.put(antigo, new Response(corpo, { headers: h(CACHE_ANTIGO_S) }))]);
    return novo;
  }
  const velho = await cache.match(antigo);
  return velho ? velho.json() : null;
}

async function arquivoEstatico(env, origem, caminho) {
  const r = await env.ASSETS.fetch(new Request(origem + caminho));
  if (!r.ok) throw new Error("dados indisponíveis");
  return r;
}

function lerCatalogoEstatico(js) {
  const ini = js.indexOf("{", js.indexOf("window.SANTANA"));
  const fim = js.lastIndexOf("}");
  return JSON.parse(js.slice(ini, fim + 1));
}

// Dados usados para conferir o pedido (a mesma fonte que as páginas recebem)
async function lerDados(env, origem) {
  const [painelLoja, painelFrete] = await Promise.all([dadosDoPainel(env, "catalogo"), dadosDoPainel(env, "frete")]);
  const loja = painelLoja || lerCatalogoEstatico(await (await arquivoEstatico(env, origem, "/assets/js/produtos.js")).text());
  const frete = painelFrete || (await (await arquivoEstatico(env, origem, "/assets/data/frete.json")).json());
  return { loja, frete };
}

const CABECALHO_DADOS = { "cache-control": "public, max-age=30", "x-content-type-options": "nosniff" };

async function entregarCatalogo(env, url) {
  const painel = await dadosDoPainel(env, "catalogo");
  if (painel) {
    return new Response("window.SANTANA = " + JSON.stringify(painel) + ";\n", {
      headers: { ...CABECALHO_DADOS, "content-type": "application/javascript; charset=utf-8", "x-fonte": "painel" },
    });
  }
  const r = await arquivoEstatico(env, url.origin, "/assets/js/produtos.js");
  return new Response(await r.text(), { headers: { ...CABECALHO_DADOS, "content-type": "application/javascript; charset=utf-8", "x-fonte": "estatico" } });
}

async function entregarFrete(env, url) {
  const painel = await dadosDoPainel(env, "frete");
  if (painel) return new Response(JSON.stringify(painel), { headers: { ...CABECALHO_DADOS, "content-type": "application/json; charset=utf-8", "x-fonte": "painel" } });
  const r = await arquivoEstatico(env, url.origin, "/assets/data/frete.json");
  return new Response(await r.text(), { headers: { ...CABECALHO_DADOS, "content-type": "application/json; charset=utf-8", "x-fonte": "estatico" } });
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
    // Estoque (só confere quando o painel informa): esgotado, ou menos peças do que o pedido
    if (p.esgotado === true) throw falha(p.nome + " esgotou. Tire da sacola ou chame a loja no WhatsApp.");
    const restam = p.estoquePorTamanho && tamanho in p.estoquePorTamanho ? p.estoquePorTamanho[tamanho] : p.estoque;
    if (typeof restam === "number" && qtd > restam) {
      throw falha(restam > 0 ? "Restam só " + restam + " de " + p.nome + (tamanho ? " (tam. " + tamanho + ")" : "") + "." : p.nome + " esgotou. Tire da sacola ou chame a loja no WhatsApp.");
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

async function checkout(request, env, url, ctx) {
  const handle = texto(env.INFINITEPAY_HANDLE, 60).replace(/^\$/, "");
  if (!handle && !env.INFINITEPAY_API_KEY) throw falha("Pagamento online ainda não configurado. Chame a loja no WhatsApp.", 503);
  let corpo;
  try { corpo = await request.json(); } catch { throw falha("Pedido inválido."); }

  const { loja, frete } = await lerDados(env, url.origin);
  if (loja.pausada === true) throw falha(texto(loja.mensagemPausa, 200) || "A loja está pausada por enquanto. Volte em breve ou chame no WhatsApp.", 503);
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
  // A InfinitePay avisa o site assim que o pagamento é confirmado, mesmo que a cliente não volte para /pedido.
  if (env.INFINITEPAY_WEBHOOK === "1") payload.webhook_url = site + "/api/webhook/infinitepay";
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

  // Avisa o painel sem segurar a resposta da cliente (não concluído até ela pagar).
  const aviso = avisarPainel(env, eventoCriado(orderNsu, ped, { nome, telefone }));
  if (ctx && ctx.waitUntil) ctx.waitUntil(aviso);

  return json({
    link,
    pedido: {
      numero: orderNsu, itens: ped.itens, pecas: ped.pecas, atacado: ped.atacado, entrega: ped.entrega,
      subtotalCentavos: ped.subtotalCentavos, totalCentavos: ped.totalCentavos, acrescimoCartao: acrescimo,
      cliente: { nome, telefone },
    },
  });
}

// Pergunta à InfinitePay se o pedido foi pago (payment_check). Usado pela volta da cliente e pelo webhook.
async function consultarPagamento(env, dados) {
  const handle = texto(env.INFINITEPAY_HANDLE, 60).replace(/^\$/, "");
  const corpo = {
    handle,
    order_nsu: texto(dados.order_nsu, 80),
    transaction_nsu: texto(dados.transaction_nsu, 80),
    slug: texto(dados.slug, 80),
  };
  if (!corpo.order_nsu || !corpo.slug) throw falha("Faltam dados do pagamento.");
  const headers = { "content-type": "application/json" };
  if (env.INFINITEPAY_API_KEY) headers["X-Api-Key"] = env.INFINITEPAY_API_KEY;
  const base = (env.INFINITEPAY_API_BASE || API_PADRAO).replace(/\/$/, "");
  const r = await fetch(base + "/payment_check", { method: "POST", headers, body: JSON.stringify(corpo) });
  let resp = null;
  try { resp = await r.json(); } catch { resp = null; }
  if (!resp) throw falha("Não foi possível confirmar agora. Tente de novo em instantes.", 502);
  return {
    pago: resp.success === true && resp.paid === true,
    valorCentavos: Number(resp.paid_amount || resp.amount) || null,
    parcelas: Number(resp.installments) || null,
    captura: resp.capture_method || null,
    corpo,
  };
}

async function confirmar(request, env, ctx) {
  let c;
  try { c = await request.json(); } catch { throw falha("Consulta inválida."); }
  const r = await consultarPagamento(env, c);
  if (r.pago) {
    const aviso = avisarPainel(env, eventoPago(r.corpo.order_nsu, {
      metodo: metodoDoPainel(r.captura), parcelas: r.parcelas, valorCentavos: r.valorCentavos,
      transaction_nsu: r.corpo.transaction_nsu, slug: r.corpo.slug,
    }));
    if (ctx && ctx.waitUntil) ctx.waitUntil(aviso);
  }
  return json({
    pago: r.pago,
    valorCentavos: r.valorCentavos,
    parcelas: r.parcelas,
    metodo: r.captura === "pix" ? "Pix" : r.captura === "credit_card" ? "Cartão de crédito" : null,
  });
}

// Webhook da InfinitePay. Não é assinado: nada do que vem no corpo é aceito sem conferir com o payment_check.
// Responde 200 quando o painel gravou (ou o painel não está ligado) e 400 quando não deu, para a InfinitePay repetir.
async function webhook(request, env) {
  let c;
  try { c = await request.json(); } catch { return json({ success: false, message: "Corpo inválido." }, 400); }
  try {
    const r = await consultarPagamento(env, { order_nsu: c.order_nsu, transaction_nsu: c.transaction_nsu, slug: c.invoice_slug || c.slug });
    if (!r.pago) return json({ success: false, message: "Pagamento não confirmado." }, 400);
    if (!env.PAINEL && !env.PAINEL_URL) return json({ success: true, message: null });
    const gravou = await avisarPainel(env, eventoPago(r.corpo.order_nsu, {
      metodo: metodoDoPainel(r.captura || c.capture_method), parcelas: r.parcelas || Number(c.installments) || 1, valorCentavos: r.valorCentavos || Number(c.paid_amount) || null,
      transaction_nsu: r.corpo.transaction_nsu, slug: r.corpo.slug, comprovante_url: texto(c.receipt_url, 300),
    }));
    return gravou ? json({ success: true, message: null }) : json({ success: false, message: "Painel indisponível. Tente de novo." }, 400);
  } catch (e) {
    return json({ success: false, message: e.publico || "Não foi possível conferir." }, 400);
  }
}
