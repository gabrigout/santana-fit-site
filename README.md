# Santana Fit

![HTML](https://img.shields.io/badge/HTML5-e34f26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572b6?logo=css3&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952b3?logo=bootstrap&logoColor=white)
![Status](https://img.shields.io/badge/status-em%20desenvolvimento-lightgrey)

Site da **Santana Fit**, loja de moda fitness feminina de Belém-PA (varejo e atacado). Trabalho real para uma cliente, feito para o meu portfólio.

A cliente monta a **sacola**, preenche nome, entrega e forma de pagamento em **Finalizar compra**, e o pedido completo (itens, tamanhos, total, preço de atacado e acréscimo do cartão) chega pronto no **WhatsApp** da loja. Não precisa de servidor nem de plataforma paga. Cada produto também tem o botão **Comprar pelo WhatsApp** direto.

## Páginas
| Página | Arquivo | O que tem |
|---|---|---|
| Início | `index.html` | Carrossel, categorias e destaques |
| Coleção | `shop.html` | 26 produtos com filtro por categoria |
| Produto | `shop-single.html?p=...` | Galeria, preço, atacado, tamanho, tecido, sacola e WhatsApp |
| Finalizar compra | `sacola.html` | Sacola, entrega com frete por bairro e pagamento (Pix/cartão no site ou dinheiro pelo WhatsApp) |
| Pedido | `pedido.html` | Confirmação do pagamento e envio dos dados da entrega para a loja |
| Sobre | `about.html` | A loja, como atendemos, horários e política de troca |
| Contato | `contact limpo.html` | WhatsApp, Instagram, local e horários |

## Como funciona
- **Produtos:** ficam em `assets/js/produtos.js` (nome, categoria, preço de varejo e de atacado, tamanhos, tecido, descrição e fotos), importados da loja Offstore da Santana Fit. Para adicionar ou trocar uma peça, edite a lista e coloque a foto em `assets/img/produtos/`.
- **Visual:** cores e fontes em variáveis no início de `assets/css/custom.css` (preto, dourado champanhe e off-white; Cormorant Garamond e Montserrat).
- **WhatsApp:** número e mensagem em `assets/js/produtos.js` e nos botões das páginas.
- **Sacola:** `assets/js/sacola.js`. Atacado a partir de 3 peças (pode misturar), +10% no crédito e +5% no débito, configurados em `produtos.js`. A sacola fica só no navegador da cliente.
- **Modo demonstração:** com `demonstracao: true` em `assets/js/produtos.js`, o site mostra endereço, e-mail e depoimentos **de exemplo**, com uma faixa de aviso no topo. Ao receber os dados reais, troque os valores e mude para `false`.

## Pagamento online
- **Como funciona:** a sacola envia o pedido para `/api/checkout` (`worker/index.js`, Cloudflare Worker). O servidor recalcula preços, atacado e frete a partir de `assets/js/produtos.js` e `assets/data/frete.json` (nunca confia no navegador) e cria o link no Checkout Integrado da InfinitePay. Na volta, `pedido.html` confere em `/api/confirmar`.
- **Configuração** (`wrangler.jsonc` e Cloudflare > Settings > Variables and Secrets): `INFINITEPAY_HANDLE` (InfiniteTag), `SITE_URL`; opcionais `INFINITEPAY_API_KEY` (secreto) e `CARTAO_ACRESCIMO` (ex.: `4.6`, cartão mais caro e Pix no preço normal).
- **Testar localmente:** `npx wrangler dev` e acesse `http://localhost:8787`.

## Estrutura
```
.
├── index.html, shop.html, shop-single.html, about.html, contact limpo.html, sacola.html, pedido.html
├── worker/        # servidor do Cloudflare (pagamento online)
├── wrangler.jsonc # configuração do Cloudflare
├── assets/
│   ├── css/    # bootstrap, template e custom.css (marca)
│   ├── js/     # produtos.js (dados), loja.js (páginas), sacola.js (sacola) e pedido.js (confirmação)
│   ├── data/   # frete.json (frete por bairro)
│   ├── img/    # imagens do template e logo; fotos reais em img/produtos/
│   └── webfonts/
├── legado/     # primeira versão do site, feita do zero
├── CHANGELOG.md
└── README.md
```

## Como rodar localmente
Não precisa instalar nada. Abra `index.html` no navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`. Para testar no celular, com o computador e o celular na mesma rede Wi-Fi, abra `http://IP-DO-COMPUTADOR:8000`.

## Tecnologias
HTML, CSS, JavaScript simples e Bootstrap 5.3.9. Base visual: template gratuito [Zay Shop](https://templatemo.com/tm-559-zay-shop), do TemplateMo, adaptado para a marca.

## Roteiro
- [ ] Trocar os dados de exemplo (endereço, e-mail, depoimentos) pelos reais e desligar o modo demonstração
- [ ] Publicar com GitHub Pages e domínio próprio
- [ ] Meta tags para compartilhamento em redes sociais
- [ ] Otimizar imagens (WebP) e remover arquivos não usados do template

## Autor
Desenvolvido por [@gabrigout](https://github.com/gabrigout).

---
As imagens e a marca pertencem à Santana Fit. O template Zay Shop é de TemplateMo, com créditos mantidos no rodapé.
