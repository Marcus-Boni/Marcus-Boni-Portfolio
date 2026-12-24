import type { Locale } from '@/i18n/translations'

type Text = Record<Locale, string>

export interface Practice {
  id: string
  group: 'engineering' | 'ai'
  title: Text
  /** What it means in a sentence anyone can read. */
  summary: Text
  /**
   * Deliveries that show it. `ref` is a project's title or a delivery's id;
   * `cites` is the passage of its published record (pt) the note rests on, and
   * `tests/practices.test.ts` checks that the record still says it.
   */
  proof: { ref: string; note: Text; cites: string }[]
}

/**
 * What the stack section claims. A practice enters only with deliveries whose
 * own record says so: this is evidence, not a list of qualities.
 */
export const practices: Practice[] = [
  {
    id: 'architecture',
    group: 'engineering',
    title: { pt: 'Arquitetura', en: 'Architecture' },
    summary: {
      pt: 'Regras, dados e telas separados, para o sistema crescer sem virar um nó.',
      en: 'Rules, data and screens kept apart, so the system can grow without tangling.',
    },
    proof: [
      {
        ref: 'Opt Suporte',
        note: { pt: 'Portal, API e agentes sobre a mesma camada de regras', en: 'Portal, API and agents over one business layer' },
        cites: 'sobre a mesma camada de regras e acesso',
      },
      {
        ref: 'ISPer',
        note: { pt: 'Aplicativo Windows dividido em 12 módulos Rust', en: 'Windows app split into 12 Rust modules' },
        cites: 'workspace Rust de 12 crates',
      },
      {
        ref: 'opt-pms',
        note: { pt: 'Acesso ao banco isolado em repositórios', en: 'Database access isolated in repositories' },
        cites: 'lida do banco por repositórios Drizzle',
      },
    ],
  },
  {
    id: 'security',
    group: 'engineering',
    title: { pt: 'Segurança', en: 'Security' },
    summary: {
      pt: 'Identidade, permissão e isolamento de dados fazem parte do projeto.',
      en: 'Identity, permissions and data isolation are part of the design.',
    },
    proof: [
      {
        ref: 'Opt Suporte',
        note: { pt: 'Login corporativo com OIDC + PKCE', en: 'Corporate sign-in with OIDC + PKCE' },
        cites: 'Microsoft Entra ID (OIDC + PKCE)',
      },
      {
        ref: 'gestao-chamados',
        note: { pt: 'Webhooks assinados e acesso restrito por cliente', en: 'Signed webhooks and access scoped per client' },
        cites: 'webhooks de saída assinados com HMAC',
      },
      {
        ref: 'Meeting Copilot',
        note: { pt: 'Dados isolados por espaço de trabalho', en: 'Data isolated per workspace' },
        cites: 'isolamento por workspace',
      },
    ],
  },
  {
    id: 'delivery',
    group: 'engineering',
    title: { pt: 'Entrega', en: 'Delivery' },
    summary: {
      pt: 'Verificação antes do push, testes, versões e telemetria do que está rodando.',
      en: 'Checks before the push, tests, releases and telemetry on what is running.',
    },
    proof: [
      {
        ref: 'plano-de-corte',
        note: { pt: 'Commits verificados antes do push', en: 'Commits checked before every push' },
        cites: 'verificação de commits antes do push',
      },
      {
        ref: 'shopping-vitoria',
        note: { pt: 'Testado em ambiente emulado do Firebase', en: 'Tested on emulated Firebase services' },
        cites: 'testado sobre o Firebase Emulator Suite',
      },
      {
        ref: 'code-agent',
        note: { pt: 'Telemetria com OpenTelemetry', en: 'Telemetry with OpenTelemetry' },
        cites: 'telemetria OpenTelemetry',
      },
      {
        ref: 'ISPer',
        note: { pt: '25 versões publicadas', en: '25 releases shipped' },
        cites: 'ao longo de 25 releases',
      },
    ],
  },
  {
    id: 'agents',
    group: 'ai',
    title: { pt: 'Agentes', en: 'Agents' },
    summary: {
      pt: 'IA que age nos sistemas da empresa por ferramentas definidas (MCP).',
      en: 'AI that acts on company systems through defined tools (MCP).',
    },
    proof: [
      {
        ref: 'code-agent',
        note: { pt: 'Agentes Claude revisando pull requests', en: 'Claude agents reviewing pull requests' },
        cites: 'piloto de revisão automática de PRs em uso',
      },
      {
        ref: 'OptTime',
        note: { pt: '16 ferramentas para agentes apontarem horas', en: '16 tools for agents to work with timesheets' },
        cites: 'servidor MCP (16 ferramentas) para agentes de IA',
      },
      {
        ref: 'cidade-engenharia',
        note: { pt: 'Agentes no Microsoft Foundry ligados à operação', en: 'Microsoft Foundry agents wired to operations' },
        cites: 'com agentes no Microsoft Foundry',
      },
    ],
  },
  {
    id: 'rag',
    group: 'ai',
    title: { pt: 'RAG', en: 'RAG' },
    summary: {
      pt: 'A IA consulta os documentos certos antes de responder.',
      en: 'The AI looks up the right documents before it answers.',
    },
    proof: [
      {
        ref: 'Meeting Copilot',
        note: { pt: 'Toda resposta cita o trecho da reunião', en: 'Every answer cites the meeting it came from' },
        cites: 'com citações obrigatórias das fontes',
      },
      {
        ref: 'shopping-vitoria',
        note: { pt: 'Base de conhecimento no atendimento por WhatsApp', en: 'Knowledge base behind WhatsApp support' },
        cites: 'base de conhecimento RAG com Azure AI Search',
      },
    ],
  },
  {
    id: 'evaluation',
    group: 'ai',
    title: { pt: 'Avaliação', en: 'Evaluation' },
    summary: {
      pt: 'IA medida contra casos conhecidos, com revisão humana e teto de custo.',
      en: 'AI measured against known cases, with human review and a cost ceiling.',
    },
    proof: [
      {
        ref: 'Opt Suporte',
        note: { pt: 'IA avaliada contra um conjunto rotulado', en: 'AI evaluated against a labelled set' },
        cites: 'avaliada contra um conjunto rotulado',
      },
      {
        ref: 'painel-estrategico',
        note: { pt: 'Uma pessoa revisa cada sugestão', en: 'A person reviews every suggestion' },
        cites: 'revisão humana de cada sugestão',
      },
      {
        ref: 'code-agent',
        note: { pt: 'Teto de custo por repositório', en: 'Cost ceiling per repository' },
        cites: 'teto de custo por repositório',
      },
    ],
  },
]
