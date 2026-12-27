# Projeto de mundo aberto brasileiro — direção obrigatória

## Objetivo
Aprimorar o jogo existente para atingir o maior fotorrealismo jogável possível, com identidade original brasileira, ambientado no Rio de Janeiro e em São Paulo. As imagens fornecidas pelo usuário são o padrão visual de referência, não capturas do jogo nem modelos 3D prontos.

## Regras de execução
- Audite a engine, código, dependências e assets existentes antes de modificar arquivos. Preserve funcionalidades e alterações do usuário.
- Não invente APIs, resultados, dependências ou assets. Não declare sucesso sem testes. Não migre a engine sem aprovação.
- Trabalhe em etapas pequenas, execute build e testes disponíveis, registre erros e limitações. Não prometa ausência absoluta de erros.
- Comece por um bairro piloto jogável; capture a renderização real e solicite aprovação visual antes de expandir.

## Direção artística permanente
Crie ART_DIRECTION.md com referências aprovadas, paleta natural, exposição, iluminação, materiais PBR, escala métrica, densidade de texturas e orçamento de desempenho. Consulte-o em cada alteração visual. Busque estética AAA cinematográfica, anatomia natural, pele, cabelo, roupas, concreto, asfalto, vegetação tropical, reflexos e sombras coerentes. Use iluminação global, oclusão ambiental, normal maps, roughness, iluminação volumétrica e texturas 2K/4K quando suportados e adequados. Não misture cartoon, pixel art ou low poly visível com fotorrealismo. Não use primitivas ou imagens estáticas como substitutos finais de objetos 3D.

## Consistência absoluta
- Personagens: preserve rosto, altura, anatomia, pele, cabelo, tatuagens, roupas e acessórios entre cenas. Reutilize o mesmo modelo e rig; mantenha referências frontal, lateral, traseira e 45 graus.
- Veículos: preserve carroceria, dimensões, rodas, faróis, interior e materiais. Personalizações devem ser explícitas. Diferencie viaturas e uniformes por corporação e estado.
- Cenários: padronize escala, arquitetura, ruas, postes, sinalização, materiais e vegetação. Mantenha RJ e SP geograficamente distintos; não misture seus monumentos.
- Renderização: compartilhe gerenciamento de cores, exposição e materiais; mudanças de clima e horário não alteram a identidade dos assets.
- Crie referências individuais em fundo neutro para modelagem, com múltiplos ângulos. Não confunda concept art com modelos jogáveis.
- Crie ASSET_REGISTRY.json com ID, categoria, dimensões, escala, caminhos de modelo/texturas/referências, animações, versão, licença e status de aprovação. Reutilize assets aprovados.

## Conteúdo do mundo
RJ: Copacabana, Ipanema, Barra, Centro, Lapa, comunidades inspiradas na Rocinha e Vidigal, Cristo Redentor, Pão de Açúcar, portos e aeroportos inspirados em Galeão e Santos Dumont.
SP: Paulista, Faria Lima, Centro, Liberdade, Marginais, Ponte Estaiada, Interlagos, comunidades inspiradas em Paraisópolis e Heliópolis, aeroportos inspirados em Congonhas e Guarulhos. Conecte regiões por transporte e rodovias em escala jogável.
Inclua comércio, escolas, lazer, moradores, trabalhadores e cultura nas comunidades, sem associar automaticamente moradores à criminalidade.
Personagens: protagonistas, pedestres variados, comerciantes, motoristas, motoboys, médicos, bombeiros, policiais e antagonistas fictícios. Modelos com rig, animações, colisão e roupas variadas.
Veículos: carros populares, esportivos, motos, ônibus, caminhões, táxis, ambulâncias, viaturas, helicópteros, aviões e barcos; física, iluminação, interiores e danos conforme viabilidade.
Polícia: corporações inspiradas nas brasileiras, patrulhamento e níveis de procurado fictícios, perseguições e ocorrências voltadas à jogabilidade.
Equipamentos: armas virtuais fictícias, inventário, animações e efeitos de combate balanceados; sem instruções de fabricação real.
Estabelecimentos: padarias, mercados, farmácias, bancos fictícios, lojas, oficinas, postos, hospitais, delegacias, hotéis e aeroportos com interiores progressivamente acessíveis.

## Sistemas e otimização
NPCs com rotinas, trânsito, clima e ciclo dia/noite; câmera, movimentação, veículos, missões, economia em reais, GPS, inventário, salvamento, interface PT-BR e áudio original ou licenciado. Use LOD, instanciamento, culling, streaming, compressão e configurações gráficas escaláveis conforme suporte. Use recursos com licença compatível e marcas fictícias quando necessário.

## Validação
Compare capturas reais com referências: fotorrealismo (20), fidelidade (20), consistência (20), escala (10), materiais (10), iluminação (10), integração (10). Meta de revisão visual: 95/100, sem inventar pontuação; aprovação humana antes da expansão. Verifique build, console, texturas, colisões, câmera, animações, FPS e memória. Informe arquivos alterados, testes efetivamente executados, resultados e limitações. Se não houver assets ou ferramentas 3D adequadas, explique o bloqueio e proponha alternativas.

## Ordem
1. Auditoria e correções. 2. Renderização e materiais. 3. Bairro piloto. 4. Personagens. 5. Veículos. 6. NPCs e polícia. 7. Expansão RJ/SP. 8. Interiores e aeroportos. 9. Missões e economia. 10. Otimização e testes.

Comece pela auditoria e pela cena piloto. Qualidade antes de quantidade. Não abandone a direção artística em atualizações futuras.

## Consistência visual global (regra inegociável, pedido do usuário)
- Toda captura deve parecer do mesmo universo: ultrarrealista, cinematográfico, identidade brasileira.
- Consultar `ART_DIRECTION.md` antes de criar, importar ou modificar recurso visual, e registrar cada recurso em `ASSET_REGISTRY.json`.
- Referências oficiais: `docs/referencias/` (13 imagens conceituais geradas por IA; não são capturas do jogo).
- Cada recurso é criado individualmente, com múltiplos ângulos, fundo neutro e identificador único.
- Proibido na versão final: estilos misturados, cartoon, low poly visível, texturas chapadas, veículos de blocos, objetos flutuantes, imagem 2D no lugar de modelo 3D, mudar a aparência de um personagem sem autorização, apresentar conceito como captura.
- Em limitação técnica: informar e propor solução antes de substituir por versão inferior.
- Meta 95/100 com captura real e revisão humana; não declarar pontuação sem isso.
- Não construir as cidades completas antes de a cena piloto ser aprovada.
