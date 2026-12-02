/*
  Santana Fit - dados do site
  Para adicionar ou trocar um produto, edite esta lista e coloque a foto em assets/img/produtos/.
  As páginas Início, Coleção, Produto, Sobre e Contato leem tudo daqui.

  DEMONSTRAÇÃO
  Com "demonstracao: true", o site mostra os dados de exemplo abaixo (preços, tamanhos, cores,
  endereço, e-mail e depoimentos) e uma faixa avisando que são exemplos.
  Quando tiver os dados reais: troque os valores e mude para "demonstracao: false".
  Com "false", a faixa some, os preços viram "Consulte os valores" e os depoimentos ficam ocultos
  (até que sejam reais).
*/
window.SANTANA = {
  demonstracao: true,
  whatsapp: "5591920081828",

  // Dados de exemplo da loja (fictícios)
  loja: {
    tipo: "Loja física com provador e entrega em Belém e regiões",
    endereco: "Rua dos Exemplos, 123, Sala 4 · Marco · Belém-PA",
    email: "contato@santanafit.com.br",
    pagamento: "Pix, cartão de crédito e débito e dinheiro"
  },

  // Depoimentos de exemplo (fictícios)
  depoimentos: [
    { nome: "Juliana", texto: "O conjunto veste muito bem e não fica transparente no agachamento. Já comprei a segunda cor." },
    { nome: "Renata", texto: "Pedi pelo WhatsApp de manhã e recebi no mesmo dia. Atendimento super atencioso." },
    { nome: "Camila", texto: "Comprei no atacado para a minha loja e as peças chegaram todas revisadas. Recomendo." }
  ],

  produtos: [
    { id: "conjunto-belem", nome: "Conjunto Belém", categoria: "Conjuntos", foto: "p01.jpg", preco: 129.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Preto com branco", "Vinho com branco"],
      descricao: "Legging de cintura alta e top com recortes contrastantes. Tecido com toque gelado, que não fica transparente." },
    { id: "conjunto-marajo", nome: "Conjunto Marajó", categoria: "Conjuntos", foto: "p02.jpg", preco: 99.90,
      tamanhos: ["P", "M", "G"], cores: ["Azul com rosa", "Preto com branco"],
      descricao: "Top de alças cruzadas e shorts com cós contrastante. Leve e com boa sustentação para treinos intensos." },
    { id: "macacao-ilha", nome: "Macacão Ilha", categoria: "Macacões", foto: "p03.jpg", preco: 139.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Azul marinho", "Preto", "Nude"],
      descricao: "Macacão longo de alcinha, peça única que modela o corpo. Do treino ao dia a dia." },
    { id: "camiseta-dry-run", nome: "Camiseta Dry Run", categoria: "Camisetas", foto: "p04.jpg", preco: 59.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Azul claro", "Rosa", "Lilás", "Preto"],
      descricao: "Camiseta de secagem rápida com recortes laterais. Ideal para corrida e caminhada." },
    { id: "legging-essencial", nome: "Legging Essencial", categoria: "Leggings", foto: "p05.jpg", preco: 79.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Rosa", "Azul petróleo", "Azul marinho", "Preto"],
      descricao: "Legging básica de cintura alta, tecido encorpado e confortável. A peça curinga do guarda-roupa fitness." },
    { id: "conjunto-acai", nome: "Conjunto Açaí", categoria: "Conjuntos", foto: "p06.jpg", preco: 94.90,
      tamanhos: ["P", "M", "G"], cores: ["Roxo", "Pink", "Verde", "Azul"],
      descricao: "Top de alças duplas e shorts de cintura alta. Cores vibrantes para treinar com energia." },
    { id: "conjunto-cropped-duo", nome: "Conjunto Cropped Duo", categoria: "Conjuntos", foto: "p07.jpg", preco: 119.90,
      tamanhos: ["P", "M", "G"], cores: ["Azul marinho", "Lilás", "Preto"],
      descricao: "Cropped de manguinha com acabamento em vivo branco e shorts combinando." },
    { id: "macacao-pantalona-noir", nome: "Macacão Pantalona Noir", categoria: "Macacões", foto: "p08.jpg", preco: 159.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Preto"],
      descricao: "Macacão preto com decote frente única e perna pantalona. Elegante para o treino e para sair." },
    { id: "jaqueta-leve-rose", nome: "Jaqueta Leve Rosé", categoria: "Jaquetas", foto: "p09.jpg", preco: 149.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Rosé", "Cinza", "Preto"],
      descricao: "Jaqueta de treino leve com zíper e gola alta. Boa para o frio do ar-condicionado e para corridas cedo." },
    { id: "conjunto-vinho", nome: "Conjunto Vinho", categoria: "Conjuntos", foto: "p10.jpg", preco: 124.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Vinho", "Rosé", "Verde", "Lavanda"],
      descricao: "Top de alças finas e legging de cintura alta, com cores que combinam entre si." },
    { id: "shorts-corrida", nome: "Shorts Corrida", categoria: "Shorts", foto: "p11.jpg", preco: 49.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Azul", "Vinho", "Preto", "Branco"],
      descricao: "Shorts soltinho com bermuda interna e elástico no cós. Fresco para correr no calor de Belém." },
    { id: "camiseta-tela", nome: "Camiseta Tela", categoria: "Camisetas", foto: "p12.jpg", preco: 54.90,
      tamanhos: ["P", "M", "G", "GG"], cores: ["Azul", "Caramelo", "Marrom", "Branco", "Preto"],
      descricao: "Camiseta em tecido de tela respirável, levinha e com caimento solto." }
  ]
};
