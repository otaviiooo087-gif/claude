# Painel de Locação

Sistema para empresas de locação com equipe em campo (brinquedos infláveis, móveis e decoração para festa,
equipamentos de evento): **contrato com assinatura do cliente por link, logística gerada do contrato,
agenda e rotas da equipe, mapa em tempo real, cobrança por Pix e avisos por WhatsApp**.

> Projeto de **produto**, separado do sistema interno de uma empresa específica. Nenhum nome, CNPJ,
> logo, chave Pix, cliente ou texto de contrato de empresa fica no código: tudo vem da configuração.

## O que o sistema faz

- **Contratos:** formulário que preenche o contrato, prévia para conferir, link de assinatura enviado
  pelo WhatsApp (assinatura eletrônica simples no celular do cliente), 2ª via em PDF.
- **Logística automática:** quando o cliente assina, nascem as tarefas de montagem e retirada com
  checklist das peças; o admin escolhe o operador.
- **Equipe em campo:** agenda do operador, botão do Waze, status da tarefa, mapa com tempo de chegada,
  replay do trajeto, botão de emergência (SOS), relatório de produtividade.
- **Catálogo e disponibilidade:** itens com peças e peso suportado; consulta de disponibilidade por data.
- **Cobrança:** QR Code e "Pix copia e cola" com o valor restante.
- **Avisos por WhatsApp:** "estou a caminho", cuidados pós-montagem, pedido de story e de avaliação no Google
  (textos editáveis).
- Funciona como app instalável (PWA) e com uso offline no celular.

## Instalação para um novo cliente (cerca de 1 hora)

Cada cliente tem **o seu próprio Firebase** — os dados de uma empresa nunca se misturam com os de outra.

1. **Firebase** (plano gratuito): crie o projeto, ative **Authentication → E-mail/senha** e
   **Firestore Database**. Passos detalhados em `CONFIGURAR_LOCALIZACAO.md`.
2. Em Firestore → Regras, cole o conteúdo de `firestore.rules` e publique.
3. Copie `.env.local.example` para `.env.production` e preencha o Firebase e os dados da empresa
   (`NEXT_PUBLIC_MARCA_*`: nome, CNPJ, Instagram, Pix, endereço da base...).
4. Troque `public/logo.svg` pelo logo do cliente e os ícones em `public/icons/` (192 e 512 px).
5. `npm ci` e `npm run build` geram a pasta `out/` (site estático). Publique em Firebase Hosting, Netlify,
   Cloudflare Pages ou GitHub Pages (`firebase.json` já está pronto para o Hosting).
6. Crie a conta do admin (passo 3 de `CONFIGURAR_LOCALIZACAO.md`). As demais pessoas da equipe o admin
   cadastra dentro do app, em Configurações.
7. No app: Configurações → chave Pix, cláusulas do contrato e link de avaliação do Google; Brinquedos → cadastre o
   catálogo.

## Desenvolvimento

```bash
npm ci
cp .env.local.example .env.local   # preencha; sem Firebase o app abre em modo demonstração
npm run dev                         # http://localhost:3000
npm run build                       # gera out/
```

Sem as variáveis do Firebase, o app abre em **modo demonstração** com tarefas fictícias — bom para mostrar a
um cliente novo antes de configurar.

## Antes de vender (o que este projeto ainda NÃO resolve)

- **Contrato:** as cláusulas padrão são genéricas. Cada empresa deve revisar o texto com um advogado. A
  assinatura é eletrônica **simples** (nome, documento, desenho e data/hora), não é certificado ICP-Brasil.
- **LGPD:** o sistema guarda CPF, endereço e telefone de clientes. É preciso ter termos de uso, política de
  privacidade e contrato de prestação com o cliente que contrata o sistema.
- **Sem servidor próprio:** a logística nasce quando o painel do admin está aberto e as notificações só
  funcionam com o app aberto. Para automação com o app fechado é necessário servidor (Firebase Functions,
  plano pago).
- **Sem multiempresa no mesmo banco:** hoje é uma instalação por cliente. Atender muitas empresas em um só
  sistema exige mudança de arquitetura e cobrança automática.
- **Backup:** não há cópia de segurança automática dos dados.
- **Testes:** testado em ambiente simulado; precisa de piloto com clientes reais.
