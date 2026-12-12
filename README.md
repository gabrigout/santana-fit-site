<div align="center">

<img src="assets/img/logo.webp" alt="Logo Santana Fit" width="96">

# Santana Fit

**Loja online de moda fitness feminina de Belém-PA.**<br>
Catálogo com 26 produtos reais, preço de atacado automático, frete por bairro e pagamento com Pix ou cartão.

[**Ver o site no ar →**](https://santana-fit-site.santanafit.workers.dev)

![HTML5](https://img.shields.io/badge/HTML5-e34f26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572b6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?logo=javascript&logoColor=black)
![Bootstrap 5.3](https://img.shields.io/badge/Bootstrap-5.3-7952b3?logo=bootstrap&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white)
![Status](https://img.shields.io/badge/status-em%20produção-c8a35a)

<img src="docs/prints/inicio.webp" alt="Página inicial da Santana Fit" width="100%">

</div>

## Sobre o projeto

A Santana Fit vendia pelo Instagram e por uma loja genérica com pouca identidade. Este site foi feito para dar à marca uma vitrine própria: visual preto e dourado tirado da logo, catálogo organizado por categoria e uma compra que termina onde a loja já atende, no WhatsApp.

É um trabalho real para uma cliente e faz parte do meu portfólio.

## Destaques

- **Catálogo real**: 26 produtos importados da loja anterior, com preço de varejo e de atacado, tamanho, tecido e galeria de fotos.
- **Atacado automático**: a partir de 3 peças (podendo misturar o catálogo) a sacola aplica o preço de atacado e mostra quanto a cliente economizou.
- **Pagamento online**: Pix ou cartão em até 12x pelo Checkout Integrado da InfinitePay. Um servidor no Cloudflare recalcula preços e frete antes de gerar o pagamento, então ninguém altera valores pelo navegador.
- **Frete por distância**: 89 bairros de Belém, Icoaraci, Outeiro, Ananindeua, Marituba e Benevides, calculados pela distância de carro até a loja. Retirada na loja grátis.
- **Dinheiro pelo WhatsApp**: quem prefere pagar em dinheiro envia o pedido completo, com frete e endereço, para o WhatsApp da loja.
- **Filtro por categoria** e links diretos (`shop.html?cat=Perfumaria`).
- **Identidade visual própria**: Cormorant Garamond nos títulos, Montserrat no texto, paleta preta, dourado champanhe e off-white.
- **Feito para o celular**: a maior parte das clientes chega pelo Instagram, então tudo foi pensado primeiro para a tela pequena.
- **Leve e barato**: site estático com um pequeno servidor (Cloudflare Worker) só para o pagamento.

## Telas

| Coleção | Produto |
|---|---|
| <img src="docs/prints/colecao.webp" alt="Coleção com filtro por categoria"> | <img src="docs/prints/produto.webp" alt="Página de produto com galeria e preço de atacado"> |

| Finalizar compra | No celular |
|---|---|
| <img src="docs/prints/sacola.webp" alt="Sacola com preço de atacado aplicado"> | <img src="docs/prints/celular-inicio.webp" alt="Início no celular" width="32%"> <img src="docs/prints/celular-colecao.webp" alt="Coleção no celular" width="32%"> <img src="docs/prints/celular-produto.webp" alt="Produto no celular" width="32%"> |

## Tecnologias

| | |
|---|---|
| **Front-end** | HTML, CSS e JavaScript sem etapa de build |
| **Layout** | Bootstrap 5.3.9 sobre o template [Zay Shop](https://templatemo.com/tm-559-zay-shop) (TemplateMo), totalmente repaginado |
| **Fontes** | Cormorant Garamond e Montserrat (Google Fonts) |
| **Servidor** | Cloudflare Worker (`worker/index.js`) para checkout e confirmação de pagamento |
| **Pagamento** | InfinitePay, Checkout Integrado (Pix e cartão) |
| **Hospedagem** | Cloudflare Workers, com deploy automático a cada push na `main` |

## Como funciona

- **Produtos**: `assets/js/produtos.js` guarda nome, categoria, preços, tamanhos, tecido, descrição e fotos. Editou ali, o site inteiro muda.
- **Páginas**: `assets/js/loja.js` monta coleção, destaques e página de produto a partir desses dados.
- **Sacola**: `assets/js/sacola.js` guarda os itens no navegador da cliente, calcula o atacado e o frete e envia o pedido para o pagamento (ou para o WhatsApp, se for em dinheiro).
- **Frete**: `assets/data/frete.json` traz o valor de cada bairro, e o servidor usa a mesma tabela para conferir.
- **Painel de gestão**: o site pode ler produtos, preços, estoque, fotos, textos, avisos e frete do painel [santana-fit-controle](https://github.com/gabrigout/santana-fit-controle), sem publicar nada no GitHub. Se o painel não responder, usa os arquivos deste repositório. Contrato e como ligar em [docs/painel.md](docs/painel.md).
- **Pagamento**: `worker/index.js` cria o link na InfinitePay (`POST /api/checkout`) e confirma o pagamento (`POST /api/confirmar`). Na volta, `pedido.html` mostra a confirmação. Configuração em `wrangler.jsonc` e nas variáveis do Cloudflare (`INFINITEPAY_HANDLE`, `SITE_URL` e, opcionalmente, `INFINITEPAY_API_KEY` e `CARTAO_ACRESCIMO`).
- **Visual**: cores e fontes em variáveis no topo de `assets/css/custom.css`.
- **Modo demonstração**: com `demonstracao: true` em `produtos.js`, endereço, e-mail e depoimentos de exemplo aparecem com uma faixa de aviso.

## Estrutura

```
.
├── index.html, shop.html, shop-single.html, about.html, contact limpo.html, sacola.html, pedido.html
├── worker/       # servidor do Cloudflare (pagamento)
├── wrangler.jsonc
├── assets/
│   ├── css/      # Bootstrap, template e custom.css (identidade da marca)
│   ├── js/       # produtos.js (dados), loja.js (páginas), sacola.js (sacola), pedido.js (confirmação)
│   ├── data/     # frete.json (frete por bairro)
│   └── img/      # logo e fotos dos produtos (img/produtos)
├── docs/prints/  # imagens deste README
├── legado/       # primeira versão do site, feita do zero
├── CHANGELOG.md
└── README.md
```

## Rodar localmente

Só as páginas (sem o pagamento):

```bash
python3 -m http.server 8000
```

Com o pagamento (servidor do Cloudflare):

```bash
npx wrangler dev
```

Acesse `http://localhost:8000` ou `http://localhost:8787`. Para testar no celular, use o IP do computador na mesma rede Wi-Fi.

## Roteiro

- [x] Site com a identidade da marca e catálogo real
- [x] Sacola com atacado automático e pedido pelo WhatsApp
- [x] Frete calculado por bairro
- [x] Pagamento online com Pix e cartão (InfinitePay)
- [ ] Ativar o checkout na conta InfinitePay, configurar a taxa do cartão e fazer o primeiro teste real
- [ ] Painel de gestão da loja (vendas, estoque, entregas e financeiro) em [santana-fit-controle](https://github.com/gabrigout/santana-fit-controle), conectado a este site
- [ ] Trocar os dados de demonstração pelos reais e publicar a política de privacidade
- [ ] Domínio próprio

O histórico completo de versões está no [CHANGELOG](CHANGELOG.md).

## Autor

Desenvolvido por [@gabrigout](https://github.com/gabrigout).

<sub>A marca, a logo e as fotos dos produtos pertencem à Santana Fit. O template Zay Shop é da TemplateMo, com o crédito mantido no rodapé do site.</sub>
