/*
  Santana Fit - servidor do site (Cloudflare Worker)

  O site continua sendo arquivos estáticos. Este Worker só responde em /api/*:
    POST /api/checkout   confere a sacola (preços, estoque e frete) e cria o link de pagamento na InfinitePay
    POST /api/confirmar  pergunta à InfinitePay se um pedido foi pago
                         (nas duas, quando o painel está ligado, ele é avisado do pedido; veja avisarPainel)
    GET  /api/catalogo.js  entrega o catálogo (window.SANTANA): do painel, ou do assets/js/produtos.js
    GET  /api/frete.json   entrega a tabela de frete: do painel, ou do assets/data/frete.json

  Painel de gestão (santana-fit-controle): quando ligado, é ele quem manda no catálogo e no frete.
  Contrato e como ligar: docs/painel.md. Sem o painel (ou se ele cair), o site usa os arquivos
  estáticos do repositório e continua vendendo normalmente.
    INTEGRACAO_TOKEN      (secreto) mesmo valor nos dois Workers; o painel recusa chamadas sem ele
    PAINEL                (Service Binding) liga este Worker ao Worker santana-fit-controle
    PAINEL_URL            (opcional, só para testes locais) endereço do painel quando não há binding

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

// ---------- Aviso ao painel (site -> painel, F4) ----------
// Contrato: docs/integracao.md do painel (POST /interno/eventos). O aviso NUNCA segura nem derruba a venda:
// roda depois da resposta (waitUntil), tem tempo limite, e qualquer falha só vai para o log.

const NSU_VALIDO = /^SF-\d{8}-[0-9a-f]{8}$/;

// Hora de Belém (UTC-3, sem horário de verão) no formato ISO com fuso.
function agoraBelem() {
  return new Date(Date.now() - 3 * 3600 * 1000).toISOString().replace("Z", "").replace(/\.\d+$/, "") + "-03:00";
}

async function avisarPainel(env, evento) {
  if (!env.INTEGRACAO_TOKEN || !(env.PAINEL || env.PAINEL_URL)) return;
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    try {
      const init = {
        method: "POST",
        headers: { authorization: "Bearer " + env.INTEGRACAO_TOKEN, "content-type": "application/json" },
        body: JSON.stringify(evento),
        signal: AbortSignal.timeout(3000),
      };
      const r = env.PAINEL
        ? await env.PAINEL.fetch("https://painel/interno/eventos", init)
        : await fetch(String(env.PAINEL_URL).replace(/\/$/, "") + "/interno/eventos", init);
      if (r.ok) return;
      console.log("Painel recusou o evento", evento.tipo, evento.pedido && evento.pedido.order_nsu, r.status);
      if (r.status < 500) return; // 4xx: repetir não adianta (a mensagem do painel está no log dele)
    } catch (e) {
      console.log("Painel não respondeu ao evento", evento.tipo, tentativa);
    }
    if (tentativa < 2) await new Promise((ok) => setTimeout(ok, 500));
  }
}

function enviarAoPainel(ctx, env, evento) {
  try {
    const trabalho = avisarPainel(env, evento).catch(() => {});
    if (ctx && ctx.waitUntil) ctx.waitUntil(trabalho);
  } catch { /* nunca atrapalha a venda */ }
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

  enviarAoPainel(ctx, env, {
    id: "evt_" + orderNsu + "_criado", tipo: "pedido.criado", ocorrido_em: agoraBelem(),
    pedido: {
      order_nsu: orderNsu, origem: "site", atacado: ped.atacado,
      itens: ped.itens.map((i) => ({ produto_id: i.id, nome: i.nome, variacao: i.tamanho || "Único", qtd: i.qtd, unit_centavos: i.unitCentavos })),
      frete_centavos: ped.entrega.freteCentavos, total_centavos: ped.totalCentavos,
      cliente: { nome, whatsapp: telefone.startsWith("55") && telefone.length > 11 ? telefone : "55" + telefone },
      entrega: ped.entrega.tipo === "retirada"
        ? { tipo: "retirada" }
        : { tipo: "entrega", regiao: ped.entrega.regiao, bairro: ped.entrega.bairro, endereco: ped.entrega.endereco, numero: ped.entrega.numero, complemento: ped.entrega.complemento, referencia: ped.entrega.referencia, cep: ped.entrega.cep },
    },
  });

  return json({
    link,
    pedido: {
      numero: orderNsu, itens: ped.itens, pecas: ped.pecas, atacado: ped.atacado, entrega: ped.entrega,
      subtotalCentavos: ped.subtotalCentavos, totalCentavos: ped.totalCentavos, acrescimoCartao: acrescimo,
      cliente: { nome, telefone },
    },
  });
}

async function confirmar(request, env, ctx) {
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
  const pago = resp.success === true && resp.paid === true;
  const valorCentavos = Number(resp.paid_amount || resp.amount) || null;
  const parcelas = Number(resp.installments) || null;
  // Só avisa o painel quando a InfinitePay confirmou e o número do pedido é de verdade do site.
  if (pago && valorCentavos && NSU_VALIDO.test(corpo.order_nsu)) {
    enviarAoPainel(ctx, env, {
      id: "evt_" + corpo.order_nsu + "_pago", tipo: "pedido.pago", ocorrido_em: agoraBelem(),
      pedido: {
        order_nsu: corpo.order_nsu, total_centavos: valorCentavos,
        pagamento: {
          metodo: resp.capture_method === "pix" ? "pix" : resp.capture_method === "debit_card" ? "debito" : "credito",
          parcelas: parcelas || 1, transaction_nsu: corpo.transaction_nsu || undefined, slug: corpo.slug,
        },
      },
    });
  }
  return json({
    pago,
    valorCentavos,
    parcelas,
    metodo: resp.capture_method === "pix" ? "Pix" : resp.capture_method === "credit_card" ? "Cartão de crédito" : null,
  });
}
