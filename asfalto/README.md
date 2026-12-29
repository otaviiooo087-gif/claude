# Asfalto: Rio–Sampa (protótipo)

Jogo original de mundo aberto em 3D, com um bairro inspirado no Rio, outro em São Paulo e a rodovia entre eles, passando por Resende, Aparecida e São José dos Campos. O botão "Ir de moto para a Vila" leva direto ao bairro Vila Aurora.

Para jogar, abra `asfalto.html` no navegador (computador ou celular).

## Controles
| Tecla | Ação |
|---|---|
| W A S D / setas | andar e dirigir |
| E | veículo, lojas e aeroporto |
| F ou clique | atirar |
| Q | trocar de arma |
| P | celular (contatos e encontros) |
| G | GPS: armaria, concessionária, delegacia, empregos, bicheiro, gabinete |
| R | Empinar a moto (grau) |
| V | Primeira pessoa dentro do veículo |
| Shift | correr |
| Espaço | freio de mão |
| M | silenciar |
| N (ou toque no minimapa) | mapa grande |

Bares, padarias, farmácias, barracas e outras lojas de rua vendem itens com efeito (E na porta), e os orelhões chamam moto ou capangas.

O jogo tem 3 capítulos de missões (o último é o da máfia, com cargos, capangas, empresas e territórios), 15 cartões-postais escondidos e salva o progresso no navegador.

**Vida na cidade** (tudo fictício): armaria, concessionária com cinco veículos, concurso para policial e plantões, serviços de motoboy, taxista e gari, bicheiro, lavagem de dinheiro e um vereador que troca favores por influência (dá até para se eleger).

No celular aparecem botões na tela.

## Desenvolvimento
O código fica em `src/`. Depois de editar:

    npm install
    npm run build

## Créditos
Personagens e animações: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licença MIT (`assets/LICENSE-Rocketbox.md`), com texturas reduzidas; o protagonista usa um deles com pele e mochila alteradas. A conversão está em `tools/`.

Céu e texturas: [Poly Haven](https://polyhaven.com) (CC0). Oclusão de ambiente: N8AO (CC0). Direção de arte em `ART_DIRECTION.md`; recursos em `ASSET_REGISTRY.json`.
`#alta` no fim do endereço força a qualidade máxima.

## Máfia, aviões e praia
- **V**: primeira pessoa a pé (com a arma na mão), no carro, na moto e na cabine do jatinho.
- **Sede (E)** ou **celular (P)**: serviços do Capo Salvatore (organização Montenegro), roupas, veículos e jatinho liberados por cargo.
- Comércios comprados lavam o dinheiro sujo na porta.
- **Jatinho** na pista: W potência, A/D curva, Espaço sobe, Shift desce. **Voo comercial** no embarque.
- **T**: alterna dia e fim de tarde.

## Celular (tecla P)
Comandar capangas · Chamar o motorista · Invadir um território · Namoradas e contatos · Soltar fogos.
Armado e a pé, a mira aparece na tela (vermelha quando travada num alvo); **F** ou clique atira.

## Patentes, armas e mira
A partir de Capitão a Família entrega carro preto e capangas; Subchefe recebe o jatinho. Há sete armas.
No computador a mira segue o mouse (clique para atirar); em primeira pessoa, levar o mouse à beirada vira o corpo.
Em qualquer aeroporto dá para pilotar o jatinho da Família.

## Escolta e comboio
De Capitão para cima carros pretos seguem você (1 a 3, conforme a patente) e esperam no desembarque. De Chefe de Área para cima dois jatos voam ao lado do jatinho.
O menu do celular da Família liga e desliga a escolta.

## Carro da Família
Cada patente alta tem o seu: Sedã do Capitão, Serrano do Chefe de Área, Imperial do Subchefe e a limusine Soberano do Chefão.
Perto dele, aperte E e escolha entre dirigir ou ir com o motorista. No celular da Família, "Chamar meu carro" traz o carro até você.

## Patentes, territórios, suborno e Cayman
Acima de Chefão: Conselheiro, Capo Regional, Capo Nacional, Embaixador, Don e Don Mundial, com níveis sem fim depois.
Cada nível aumenta a renda e o pagamento dos serviços e barateia o suborno. Dominar todas as áreas de uma região dobra a renda dela.
Celular da Família → "Poder e territórios". Procurado? Botão "Subornar a polícia" (ou B).
Ilhas Cayman: fortaleza com pista própria, só de jatinho; a polícia não entra.

## Casa da Família, escolta em formação e rivais
Casa da Família ao lado da Dutra, entre o Rio e o condomínio: sente à mesa para decidir a cidade, fazer trégua ou jantar.
Escolta: carro do chefe no meio, batedor na frente, motos dos lados e carros atrás, crescendo com a patente.
"Comandar capangas" melhora as armas deles. Famílias rivais atacam suas áreas: defenda em 4 minutos ou perde.

## Helicóptero, piloto particular e favela
Heliporto ao lado da Casa da Família (a partir de Subchefe): pilote ou mande o piloto levar. No celular, "Chamar o helicóptero".
No aeroporto, "Jatinho com piloto particular". A favela tem pipas, bandeirinhas, boteco e ponto de moto-táxi.

## Cargos e reunião de chefes
De Chefe de Rua a Chefe da ONU (título de jogo), com níveis sem fim. Celular → "Escada de cargos".
De Chefe de Município para cima, "Convocar reunião de chefes": seis chefes na Casa da Família, segurança no perímetro,
conversa com o jeito de cada região e decisão na mesa. Pode haver ataque rival no meio.
Tesoureiro da Famiglia lava o dinheiro sujo pelo celular.

## Operações e paisagem
Menu dos capangas e celular: "Delegar serviço" (voltam com dinheiro sujo e respeito, ou falham) e "Mandar comboio armado"
(Chefe de Município para cima) para tomar uma área. De Chefe de Estado para cima o quadro só mostra serviços grandes.
Paisagem: matas, coqueiros, lavouras, outdoors, pássaros, mobiliário de calçada, morros ao longe; aeroportos com
torre, hangares, luzes de pista e carrinhos de bagagem.

## Relevo real
O Pão de Açúcar (com o Morro da Urca) e o Corcovado usam alturas reais, um ponto a cada 30 m, reduzidas
(src/relevo.js), geradas com o conector Pagespool. Textos obrigatórios da licença, que acompanham os dados:

- produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved
- The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30
- Whoever passes these heights on, changed or not, has to pass on both Copernicus texts above and this duty with them.

## Texturas
Grama, telha de barro e telha de zinco são fotos CC0 do Poly Haven (leafy_grass, clay_roof_tiles_02, corrugated_iron).

## Prédios
Fachadas coloridas, faixas de pastilha, escorridos e sujeira de chuva, pichações inventadas, telhado de barro nos
prédios baixos, laje, cobertura com guarda-corpo, caixas-d'água, heliponto e antena nas torres, pele de vidro nova.

## Carro 3D (Falcão GT)
Modelo "Car Concept", (c) 2024 Darmstadt Graphics Group GmbH, modelo e texturas de Eric Chadwick,
CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), de KhronosGroup/glTF-Sample-Assets.
Modificado: menos polígonos, texturas de 512 px, sem logotipos. Há um estacionado na Casa da Família e outro
à venda na garagem (Chefe de Município, R$ 200000).
