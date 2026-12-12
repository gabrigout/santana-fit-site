# Gestão do site pelo painel

O site (`santana-fit-site`) pode ser administrado pelo painel (`santana-fit-controle`): preços, produtos, fotos, textos, avisos, estoque, frete e loja pausada. O painel é o dono dos dados; o site só **lê**. Nada precisa ser publicado no GitHub quando a dona muda algo: a mudança chega ao site em até 1 minuto.

Este arquivo é o **contrato** entre os dois. O painel entrega os dois documentos abaixo; o site cuida do resto.

## Como funciona

```mermaid
flowchart LR
  navegador["Navegador<br/>da cliente"] -->|GET /api/catalogo.js| site["Worker do site"]
  site -->|Service Binding<br/>+ INTEGRACAO_TOKEN| painel["Worker do painel<br/>/interno/catalogo<br/>/interno/frete"]
  site -.->|cache de 60 s<br/>plano B de 1 dia| cache[("Cache do Cloudflare")]
  site -.->|se o painel não responder| arquivos["produtos.js e frete.json<br/>do repositório"]
  painel --> d1[("D1")]
```

1. As páginas carregam `api/catalogo.js`. O Worker do site pergunta ao painel e responde `window.SANTANA = {...}`, exatamente o formato que as páginas já usam.
2. O checkout (`/api/checkout`) usa os **mesmos dados** para conferir preço, atacado, frete, estoque e pausa. O navegador nunca define valores.
3. Resposta do painel fica em cache por **60 s**. Se o painel cair, vale a **última resposta boa por até 1 dia**. Se nunca respondeu, o site usa `assets/js/produtos.js` e `assets/data/frete.json`, e continua vendendo.
4. A resposta tem o cabeçalho `x-fonte: painel` ou `x-fonte: estatico`, para saber de onde veio.

## Como ligar (uma vez)

Só depois que o painel responder `/interno/catalogo` e `/interno/frete`:

1. **Token compartilhado.** Gere um valor longo e aleatório e guarde nos **dois** Workers como segredo:
   - painel: `wrangler secret put INTEGRACAO_TOKEN` (ou Cloudflare > Workers > santana-fit-controle > Settings > Variables and Secrets)
   - site: o mesmo, em `santana-fit-site`.
2. **Service Binding.** Em `wrangler.jsonc` do site, acrescente:
   ```jsonc
   "services": [{ "binding": "PAINEL", "service": "santana-fit-controle" }]
   ```
   O Worker `santana-fit-controle` precisa já estar publicado, senão o deploy do site falha.
3. **Conferir:** abra `https://<site>/api/catalogo.js` e veja o cabeçalho `x-fonte: painel`.

Para testar na máquina, sem binding: `--var PAINEL_URL:http://127.0.0.1:PORTA --var INTEGRACAO_TOKEN:segredo` no `wrangler dev`. `PAINEL_URL` não deve ser definido no ar.

## `GET /interno/catalogo`

Cabeçalho obrigatório: `Authorization: Bearer <INTEGRACAO_TOKEN>`. Resposta: JSON no **mesmo formato** de `window.SANTANA` (veja `assets/js/produtos.js`).

```jsonc
{
  "demonstracao": false,              // true mostra a faixa de demonstração e os dados de exemplo
  "whatsapp": "5591920081828",
  "atacadoMinimo": 3,
  "cartaoOnlineAcrescimo": 4.4,       // % a mais no cartão pelo site (o Pix fica no preço normal)
  "loja": { "endereco": "...", "email": "...", "tipo": "..." },   // campos opcionais
  "depoimentos": [{ "nome": "Juliana", "texto": "..." }],         // só os reais; pode ser []
  "categorias": ["Conjunto short", "Camisetas"],                   // na ordem em que aparecem
  "produtos": [
    {
      "id": "conjunto-aliny",         // texto estável: é o que a sacola e o pedido guardam
      "nome": "Conjunto Aliny",
      "categoria": "Conjunto short",  // uma das "categorias"
      "preco": 44.99,                 // reais (número); atacado e preço no cartão são calculados
      "atacado": 39.99,               // ou null
      "tamanhos": ["Único"],          // lista; [] se não houver escolha
      "tecido": "Suplex",             // opcional
      "descricao": "...",
      "fotos": ["exemplo-conjunto-aurora-1.webp"],   // pelo menos 1; hoje em assets/img/produtos/
      "destaque": false,              // aparece na página inicial (até 3)
      "esgotado": false,              // opcional; true bloqueia a compra e mostra "Esgotado"
      "estoque": 5,                   // opcional; número total, confere no checkout
      "estoquePorTamanho": { "M": 2, "G": 0 },   // opcional; vale por tamanho
      "nota": "Somente na cor preta." // opcional
    }
  ],

  // Opcionais, controlam o site inteiro:
  "aviso": { "texto": "Frete grátis hoje em Belém!", "ate": "2026-12-20T23:59:59-03:00" },
  "pausada": false,                   // true: faixa vermelha, checkout e WhatsApp desligados
  "mensagemPausa": "Voltamos segunda-feira!"
}
```

Regras que o site aplica:
- **Produto ativo** = presente na lista. Produto desativado no painel simplesmente não vem; os pedidos antigos continuam intactos no painel.
- **Produto com defeito** (sem foto, sem preço, sem categoria ou sem lista de tamanhos) é **descartado sozinho**, sem derrubar o catálogo. Se não sobrar nenhum produto, o site usa o plano B.
- `estoque` e `esgotado` são **opcionais**: sem eles o site não confere estoque.
- `pausada: true` responde 503 no checkout com `mensagemPausa`.
- Com `demonstracao: false`, o site mostra `loja.endereco`, `loja.email` e `depoimentos` **sem** a faixa de demonstração. O painel deve mandar só dados reais.
- Fotos: hoje ficam no repositório do site (`assets/img/produtos/`). Para fotos enviadas pelo painel, ver "Próximos passos".

## `GET /interno/frete`

Mesmo formato de `assets/data/frete.json`:

```jsonc
{
  "origem": "Tv. Estrela, 604, Pedreira, Belém-PA, CEP 66083-280",
  "regra": "texto explicando a regra (opcional)",
  "regioes": [
    { "nome": "Belém", "bairros": [{ "nome": "Marco", "km": 3.1, "frete": 6.9 }] }   // frete: null = a combinar
  ]
}
```

Regra de cobrança de hoje (o painel pode editar): até 500 m grátis; 500 m a 1 km R$ 3,00; +R$ 1,30 por km até 10 km; +R$ 0,90 de 11 a 20 km; +R$ 0,80 acima de 20 km; Mosqueiro a combinar.

## Segurança

- A chamada vai de Worker para Worker, dentro da Cloudflare, sem passar pela internet pública nem pelo Cloudflare Access. O painel só responde com o `INTEGRACAO_TOKEN` correto.
- O token nunca vai para o navegador nem para o repositório.
- O site **não confia** em nada que venha do navegador: preço, atacado, frete, estoque e pausa são sempre conferidos no servidor.
- `/api/catalogo.js` é público (é o mesmo catálogo que a cliente vê); não coloque nele nada que não possa ser visto (custo, margem, e-mail de cliente).

## Pedidos do site no painel (F4)

O site avisa o painel de cada pedido em `POST /interno/eventos` (mesmo token). Contrato completo, respostas e garantias: [santana-fit-controle/docs/integracao.md](https://github.com/gabrigout/santana-fit-controle/blob/main/docs/integracao.md).

| Quando | Evento | O que o painel faz |
|---|---|---|
| link de pagamento criado (`/api/checkout`) | `pedido.criado` (pedido inteiro) | pedido em "Não concluídos", fora das vendas e do estoque |
| pagamento confirmado (`/api/confirmar` ou webhook) | `pedido.pago` (só número e pagamento) | vira venda paga e baixa o estoque |

- `id` do evento: `evt_<order_nsu>_criado` e `evt_<order_nsu>_pago`. A volta da cliente e o webhook mandam o mesmo id: o segundo é ignorado.
- Cada aviso tenta até 3 vezes. Se o painel não gravar, o site registra no log (`painel não recebeu o evento`) e a compra segue.
- **Webhook da InfinitePay** (`POST /api/webhook/infinitepay`): confere com o `payment_check` antes de avisar o painel. Para a InfinitePay chamar o webhook, defina a variável `INFINITEPAY_WEBHOOK` com `1` (o site passa a mandar `webhook_url` ao criar o link). Faça um pagamento real de teste depois de ligar.
- Estorno e cancelamento ainda são feitos no painel (o site não recebe esses avisos da InfinitePay).

## Próximos passos (ainda não feitos)

- **Fotos enviadas pelo painel** (R2): o site serviria `/fotos/<arquivo>` pedindo ao painel.
- **Promoções por bairro, categoria ou produto**, aplicadas no checkout.
- **Fila durável** para avisos que o painel não gravou (hoje: 3 tentativas e, no webhook, a repetição da própria InfinitePay).
