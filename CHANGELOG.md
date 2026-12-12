# Changelog

Todas as mudanças relevantes deste projeto ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [0.9.0] - 2026-12-12

### Adicionado
- O site avisa o painel de cada pedido (`POST /interno/eventos`): `pedido.criado` ao gerar o link de pagamento e `pedido.pago` quando a InfinitePay confirma. O aviso roda depois da resposta, com tempo limite e uma nova tentativa, e nunca atrasa nem derruba a venda. Sem o token e a ligação com o painel, nada é enviado (sem efeito até o painel ser ligado).

## [0.8.0] - 2026-12-12

### Adicionado
- Preparação para o painel de gestão mandar no site (`docs/painel.md`): o servidor entrega `/api/catalogo.js` e `/api/frete.json` vindos do painel, com cache de 60 s, última cópia boa por 1 dia e plano B nos arquivos do repositório. Desligado até o painel ser ligado ao site.
- Checkout usa o catálogo e o frete do painel para conferir preço, atacado, estoque e pausa.
- Produto **esgotado** (ou sem estoque suficiente): bloqueia a compra e vira "Avise-me quando chegar" pelo WhatsApp.
- **Loja pausada**: faixa vermelha no topo, checkout e WhatsApp desligados.
- **Faixa de aviso** do topo, com data para acabar, controlada pelo painel.
- Com a demonstração desligada, o site mostra endereço, e-mail e depoimentos reais enviados pelo painel.

### Alterado
- As páginas carregam `api/catalogo.js` e, sem servidor (ex.: `python3 -m http.server`), usam `assets/js/produtos.js` automaticamente.

## [0.7.0] - 2026-12-05

### Adicionado
- Opção "Cartão de débito na maquininha" na sacola, para retirada ou entrega. O pedido vai para o WhatsApp da loja, que confirma se leva a maquininha. O link de pagamento da InfinitePay só aceita crédito e Pix, por isso o débito fica fora do pagamento online.

## [0.6.0] - 2026-12-05

### Adicionado
- Taxa do cartão nas compras pelo site: cartão +4,4% (cobre os 4,20% da InfinitePay no crédito à vista do link de pagamento); Pix pelo preço do site. Parcelado com juros por conta da cliente.
- Sacola mostra o valor no cartão ao lado do total no Pix.
- Etiqueta verde "4% OFF no Pix" nos cartões da coleção, na página do produto e na sacola, com o preço no cartão logo abaixo.

## [Não lançado] - pagamento online

### Adicionado
- Pagamento no site com Pix ou cartão (até 12x) pelo Checkout Integrado da InfinitePay.
- Servidor no Cloudflare Worker (`worker/index.js`) que confere preços, atacado e frete antes de gerar o link de pagamento.
- Frete por distância da loja para 89 bairros de Belém, Icoaraci, Outeiro, Ananindeua, Marituba e Benevides (`assets/data/frete.json`); retirada na loja grátis; Mosqueiro a combinar.
- Página Pedido (`pedido.html`), que confere o pagamento na volta e envia os dados da entrega para a loja pelo WhatsApp.
- `wrangler.jsonc` e `.assetsignore` (arquivos internos deixam de ser publicados).

### Alterado
- Pagamento em dinheiro continua pelo WhatsApp, agora com frete e endereço na mensagem.
- Removido o acréscimo de cartão da loja física (+10%/+5%) das compras pelo site.

## [0.5.0] - 2026-12-02

### Alterado
- Nova identidade visual: Cormorant Garamond nos títulos e Montserrat no texto, menu e botões.
- Paleta refinada (preto profundo, dourado champanhe, off-white quente) e botões arredondados sem degradê.
- Cartões de produto redesenhados, com categoria, preço e atacado em destaque.
- Destaque do início com chamada e botões; no celular o texto vem antes da foto.
- Filtro de categorias em pílulas roláveis no celular.

### Removido
- Fotos duplicadas que vieram da loja Offstore (a mesma imagem repetida na galeria).

## [0.4.0] - 2026-12-02

### Adicionado
- Os 26 produtos reais da loja Offstore, com preço de varejo e de atacado, tamanho, tecido e fotos.
- Logo real no menu e como ícone da aba.
- Galeria de fotos na página do produto.
- Sacola e página Finalizar compra: dados, entrega, pagamento e observações, com envio do pedido completo pelo WhatsApp.
- Preço de atacado automático a partir de 3 peças e acréscimo de cartão (+10% crédito, +5% débito).

### Alterado
- Modo demonstração agora cobre só endereço, e-mail e depoimentos.

## [0.3.0] - 2026-12-02

### Adicionado
- Modo demonstração (`demonstracao: true` em `assets/js/produtos.js`), com faixa de aviso no topo.
- Dados de exemplo para apresentar o site: preços, tamanhos, cores, endereço, e-mail, forma de pagamento e depoimentos.
- Seção de depoimentos na página inicial, exibida só quando há depoimentos ativos.

### Alterado
- Produtos com nomes e descrições novos (Conjunto Belém, Macacão Pantalona Noir, etc.).

## [0.2.0] - 2026-12-02

### Adicionado
- Site refeito sobre o template Zay Shop (TemplateMo 559): início, coleção, produto, sobre e contato.
- Lista de produtos em `assets/js/produtos.js`, com filtro por categoria na Coleção.
- Botão "Comprar pelo WhatsApp" com mensagem pronta contendo o nome do produto.
- Horário de atendimento e política de troca na página Sobre.

### Alterado
- Marca "Zay" trocada por "Santana Fit" em todas as páginas.
- Cores do template trocadas por preto, dourado e off-white.
- Bootstrap 5.0.0-beta1 atualizado para a 5.3.9.
- Menu, topo e rodapé com os dados da loja (WhatsApp, Instagram, Belém-PA, horários).
- Primeira versão do site movida para `legado/`.

### Removido
- Carrinho, conta, busca, newsletter, formulário de contato e redes sociais que a loja não usa.

## [Não lançado]

### Adicionado
- Configuração do repositório: `.gitignore`, `.editorconfig`, `.gitattributes`.
- README completo, com estrutura do projeto e roteiro.

## [0.1.0] - 2026-12-02

### Adicionado
- Primeira versão do site: início, sobre a loja, coleção, horário de atendimento, política de troca e contato por WhatsApp.
- Tema preto e dourado, responsivo, baseado na identidade da marca.
