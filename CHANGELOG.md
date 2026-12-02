# Changelog

Todas as mudanças relevantes deste projeto ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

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
