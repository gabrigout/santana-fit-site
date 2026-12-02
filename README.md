<div align="center">

<img src="assets/img/logo.webp" alt="Logo Santana Fit" width="96">

# Santana Fit

**Loja online de moda fitness feminina de Belém-PA.**<br>
Catálogo com 26 produtos reais, preço de atacado automático, sacola e pedido pronto pelo WhatsApp.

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
- **Sacola e Finalizar compra**: a cliente escolhe as peças, preenche os dados e o pedido completo chega pronto no WhatsApp da loja.
- **Filtro por categoria** e links diretos (`shop.html?cat=Perfumaria`).
- **Identidade visual própria**: Cormorant Garamond nos títulos, Montserrat no texto, paleta preta, dourado champanhe e off-white.
- **Feito para o celular**: a maior parte das clientes chega pelo Instagram, então tudo foi pensado primeiro para a tela pequena.
- **Sem banco de dados nem servidor caro**: site estático publicado no Cloudflare.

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
| **Hospedagem** | Cloudflare Workers, com deploy automático a cada push na `main` |

## Como funciona

- **Produtos**: `assets/js/produtos.js` guarda nome, categoria, preços, tamanhos, tecido, descrição e fotos. Editou ali, o site inteiro muda.
- **Páginas**: `assets/js/loja.js` monta coleção, destaques e página de produto a partir desses dados.
- **Sacola**: `assets/js/sacola.js` guarda os itens no navegador da cliente, calcula o atacado e monta a mensagem do WhatsApp.
- **Visual**: cores e fontes em variáveis no topo de `assets/css/custom.css`.
- **Modo demonstração**: com `demonstracao: true` em `produtos.js`, endereço, e-mail e depoimentos de exemplo aparecem com uma faixa de aviso.

## Estrutura

```
.
├── index.html, shop.html, shop-single.html, about.html, contact limpo.html, sacola.html
├── assets/
│   ├── css/      # Bootstrap, template e custom.css (identidade da marca)
│   ├── js/       # produtos.js (dados), loja.js (páginas), sacola.js (sacola)
│   └── img/      # logo e fotos dos produtos (img/produtos)
├── docs/prints/  # imagens deste README
├── legado/       # primeira versão do site, feita do zero
├── CHANGELOG.md
└── README.md
```

## Rodar localmente

Não precisa instalar nada:

```bash
python3 -m http.server 8000
```

Acesse `http://localhost:8000`. Para testar no celular, use o IP do computador na mesma rede Wi-Fi.

## Roteiro

- [x] Site com a identidade da marca e catálogo real
- [x] Sacola com atacado automático e pedido pelo WhatsApp
- [ ] Pagamento online com Pix e cartão (InfinitePay) e frete calculado por bairro, em andamento no [PR #1](https://github.com/gabrigout/santana-fit-site/pull/1)
- [ ] Painel de gestão da loja (vendas, estoque, entregas e financeiro) em [santana-fit-controle](https://github.com/gabrigout/santana-fit-controle), conectado a este site
- [ ] Trocar os dados de demonstração pelos reais e publicar a política de privacidade
- [ ] Domínio próprio

O histórico completo de versões está no [CHANGELOG](CHANGELOG.md).

## Autor

Desenvolvido por [@gabrigout](https://github.com/gabrigout).

<sub>A marca, a logo e as fotos dos produtos pertencem à Santana Fit. O template Zay Shop é da TemplateMo, com o crédito mantido no rodapé do site.</sub>
