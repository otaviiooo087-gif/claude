# Brasil: Império Oculto — conceito

> Um Brasil virtual. Uma vida sem roteiro obrigatório. Um mundo que nunca termina.

Mundo aberto persistente, sem final. Civil, empresário, político, policial ou criminoso: nenhuma escolha é obrigatória.
A organização Montenegro (fictícia) faz uma proposta que pode ser aceita, recusada ou ignorada.

## Regras que valem para todos os sistemas
- Nenhum emprego, imóvel, cidade ou veículo legítimo exige missão criminosa.
- Riqueza não gera influência criminal sozinha.
- Crime é mecânica de jogo fictícia, sem procedimentos da vida real.
- Marcas, facções, autoridades e insígnias são fictícias.
- Visual segue o CLAUDE.md; o que não alcança o padrão é declarado.

## Estado atual (ver cada documento)
| Sistema | Situação |
|---|---|
| Moradia, sono, contas, patrimônio | primeira versão jogável |
| Influência e reputação | parcial (respeito e influência política) |
| Organização | parcial (Família Montenegro, capangas simples) |
| Recrutamento e concursos | parcial (concurso policial e bicos) |
| Simulação do mundo, eventos, herança | não implementado |
| Salvamento | versão 2 com cópia de segurança |

## Novidades: cidades, ruas, serviços e combate
- Porto de Santos, Taubaté, Campo Grande, Santa Rosa (Bolívia) e Ciudad Guaraní (Paraguai); sete aeroportos.
- Semáforos que o trânsito obedece, canteiros, faixas, cercas nos aeroportos.
- Delegacias e saguões de aeroporto com interior.
- Motorista (Chefe de Área em diante), invasão de território, ordens para capangas (proteger, vigiar, buscar carro, entrega).
- Mira na tela, clarão, faíscas, sangue discreto, queda animada.

## Promoção e residências da patente
- Ao subir de cargo aparece um cartão com o que foi liberado (`src/promocao.js`, calculado a partir das próprias tabelas do jogo).
- Cinco residências em condomínio fechado (`src/mansoes.js`): Chefe de Bairro, de Cidade, de Estado, de Países e Don Mundial. Vêm com a patente, não se compram nem se vendem.
- Ao chegar uma melhor, o protagonista se muda e o jogo passa a começar nela; dá para trocar em "Morar aqui".

## Escolta aérea, poderes e negócios (ficção, mecânicas arcade)
- `src/aerea.js`: de Chefe de Países em diante, helicópteros com atiradores nas portas; mísseis a partir da patente 8. Caças pretos com mísseis quando o chefe voa. Só abrem fogo quando o chefe é atacado.
- `src/poderes.js` (celular → Poderes da patente): chefe de polícia, prefeito e presidente de uma república inventada; ordens contra chefes rivais e autoridades fictícias, sem detalhar método.
- Hotéis, revenda de carros, aeroporto particular e revenda de jatinhos entram no mesmo sistema de empresas (renda e lavagem). Revenda de carros: veículos pela metade do preço; aeroporto ou revenda de jatinhos: voo com piloto de graça.

## Comboio e tiroteio
- Os carros de trás seguem o rastro do chefe; o batedor dirige sozinho escolhendo a rua e, quando o chefe vira, volta para a fila e ultrapassa pela esquerda.
- Tiro: pente e recarga (R), inimigos sentem o impacto e se mexem de lado, barra de vida no alvo e câmera sobre o ombro em combate.
