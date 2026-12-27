# Direção de arte — Asfalto: Rio–Sampa

Fonte: `docs/referencias/` (imagens conceituais). São alvo de clima e acabamento, não modelos nem geografia exata.

## Referências por assunto
| Arquivo | O que vale dela |
|---|---|
| personagens_protagonista | Protagonista: moreno, corpo atlético, cabelo raspado nas laterais, bigode e cavanhaque, óculos escuros na cabeça, camiseta preta, corrente dourada, bolsa transversal, tatuagens nos braços e pescoço |
| personagens_elenco | Diversidade de rostos, idades, corpos e profissões |
| comunidades_paisagem_rj, comunidades_cena_urbana | Tijolo aparente, lajes, caixas d'água azuis, fios, grafite, bananeiras, ladeiras, morros com mata |
| cidades_comercio | Calçada de pedra portuguesa, lojas com vitrine, ambulantes, trânsito denso |
| policia_*, viaturas_policia_civil | Volume de colete e viatura; cada corporação com identidade própria |
| aeroportos_* | Vidro e concreto, fim de tarde, piso molhado |
| paisagens_* | Céu dramático, neblina nos morros, luz baixa quente (misturam RJ e SP: não usar como mapa) |

## Luz e cor
- Sol baixo e quente (#ffe3b8), céu frio, sombras definidas, oclusão de ambiente nos cantos.
- Reflexos por HDR; ACES, exposição 0,92; bloom discreto. Um único pipeline (`src/render.js`).
- Paleta natural: concreto, terracota, verde de mata, asfalto quase preto. Sem cores saturadas de brinquedo.

## Escala (metros)
Pessoa 1,75–1,86 · andar 3,1 · porta 2,1 · faixa de rua 3,5 · calçada 3–8 · coqueiro 7–9 · carro 4,2 × 1,75 × 1,5.

## Materiais
PBR (cor, normal, rugosidade) em escala métrica. Fachadas de pastilha, reboco ou tijolo; vidro reflexivo; metal; pedra portuguesa (preto e branco, desenho geométrico em Ipanema).
Texturas fotográficas CC0 do Poly Haven (1024 px em asfalto, areia e tijolo; 512 px nas demais). Céu: "Kloofendal 48d Partly Cloudy"; o sol do jogo segue o da foto (elevação 28,7°).

## Marcas e insígnias
As referências mostram marcas e brasões reais. No jogo: marcas fictícias e corporações "inspiradas", sem brasão oficial.

## Orçamento de desempenho (computador)
≤ 700 mil triângulos, ≤ 450 chamadas de desenho, arquivo único ≤ 16 MB (limite da página publicada). Celular: sem pós-processamento.

## Limites da tecnologia atual (three.js no navegador)
Sem ray tracing, sem iluminação global em tempo real, sem espalhamento subsuperficial de verdade, sem texturas 4K em escala de cidade (tamanho do arquivo).
