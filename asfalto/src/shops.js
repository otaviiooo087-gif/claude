// O que cada comércio de rua faz.
export const SHOP_ITEMS = {
  'BAR DO ZÉ': [['Coxinha', 12, { hp: 25 }], ['Prato feito', 30, { hp: 70 }]],
  'PADARIA PÃO QUENTE': [['Pão na chapa', 8, { hp: 15 }], ['Café com leite e misto', 20, { hp: 45 }]],
  'FARMÁCIA POPULAR': [['Curativo', 35, { hp: 50 }], ['Kit completo', 80, { hp: 100 }]],
  'AÇAÍ DA PRAIA': [['Açaí 500 ml', 22, { hp: 40, boost: 20 }]],
  'MERCADINHO SÃO JORGE': [['Energético (correr mais por 40s)', 25, { boost: 40 }], ['Biscoito', 6, { hp: 10 }]],
  'LANCHES & PASTEL': [['X-tudo', 28, { hp: 65 }]],
  'BORRACHARIA 24H': [['Turbinar o último veículo', 300, { turbo: true }]],
  'SALÃO DA CIDA': [['Mudar o visual (tira 2 estrelas)', 200, { hide: 2 }]],
  'CALDO DE CANA': [['Caldo de cana', 7, { hp: 20 }]],
  'LOTÉRICA': [['Raspadinha', 20, { ticket: true }]],
  'PASTEL': [['Pastel de feira', 10, { hp: 30 }], ['Pastel e caldo', 16, { hp: 50 }]],
  'ORELHÃO': [['Chamar um mototáxi até aqui', 50, { moto: true }], ['Juntar os capangas', 0, { rally: true }]],
};
