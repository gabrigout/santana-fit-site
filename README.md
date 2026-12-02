# Santana Fit

![HTML](https://img.shields.io/badge/HTML5-e34f26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572b6?logo=css3&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952b3?logo=bootstrap&logoColor=white)
![Status](https://img.shields.io/badge/status-em%20desenvolvimento-lightgrey)

Site da **Santana Fit**, loja de moda fitness feminina de Belém-PA (varejo e atacado). Trabalho real para uma cliente, feito para o meu portfólio.

Em vez de carrinho de compras, cada produto tem o botão **Comprar pelo WhatsApp**, que abre a conversa com uma mensagem pronta contendo o nome da peça. É o jeito como a loja já vende hoje.

## Páginas
| Página | Arquivo | O que tem |
|---|---|---|
| Início | `index.html` | Carrossel, categorias e destaques |
| Coleção | `shop.html` | 12 produtos com filtro por categoria |
| Produto | `shop-single.html?p=...` | Foto, descrição e botão de WhatsApp |
| Sobre | `about.html` | A loja, como atendemos, horários e política de troca |
| Contato | `contact limpo.html` | WhatsApp, Instagram, local e horários |

## Como funciona
- **Produtos:** ficam em `assets/js/produtos.js` (nome, categoria, foto e descrição). Para adicionar ou trocar uma peça, edite a lista e coloque a foto em `assets/img/produtos/`.
- **Cores da marca:** variáveis no início de `assets/css/custom.css` (preto, dourado e off-white).
- **WhatsApp:** número e mensagem em `assets/js/produtos.js` e nos botões das páginas.
- **Modo demonstração:** com `demonstracao: true` em `assets/js/produtos.js`, o site mostra preços, tamanhos, cores, endereço, e-mail e depoimentos **de exemplo**, com uma faixa de aviso no topo. Ao receber os dados reais, troque os valores e mude para `false`.

## Estrutura
```
.
├── index.html, shop.html, shop-single.html, about.html, contact limpo.html
├── assets/
│   ├── css/    # bootstrap, template e custom.css (marca)
│   ├── js/     # produtos.js (dados) e loja.js (filtro e página de produto)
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
- [ ] Trocar as fotos provisórias pelas originais da loja
- [ ] Trocar os dados de exemplo (preços, tamanhos, cores, endereço, e-mail, depoimentos) pelos reais e desligar o modo demonstração
- [ ] Publicar com GitHub Pages e domínio próprio
- [ ] Meta tags para compartilhamento em redes sociais
- [ ] Otimizar imagens (WebP) e remover arquivos não usados do template

## Autor
Desenvolvido por [@gabrigout](https://github.com/gabrigout).

---
As imagens e a marca pertencem à Santana Fit. O template Zay Shop é de TemplateMo, com créditos mantidos no rodapé.
