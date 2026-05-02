import {
  activities,
  automations,
  clients,
  proposalServices,
  proposals,
  projects,
  projectUpdates,
  projectNotifications,
} from "@shared/schema";
import type {
  Activity,
  Automation,
  Client,
  InsertActivity,
  InsertAutomation,
  InsertClient,
  InsertProposal,
  InsertProposalService,
  InsertProjectUpdate,
  InsertProjectNotification,
  Proposal,
  ProposalService,
  ProposalWithClient,
  Project,
  ProjectRow,
  ProjectUpdateRow,
  ProjectNotificationRow,
  ProjectTeamMember,
  ProjectDeliverable,
  ProjectMilestone,
  ClientPortalView,
  StageSummary,
  WorkspaceSummary,
} from "@shared/schema";
import { projectStages } from "@shared/schema";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq, desc } from "drizzle-orm";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is not set. Configure it in your environment (see .env.example)."
  );
}

export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle(pool);

export interface IStorage {
  getWorkspaceSummary(): Promise<WorkspaceSummary>;
  createProposal(proposal: InsertProposal): Promise<Proposal>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateAutomationStatus(id: number, status: string): Promise<Automation | undefined>;
  markAutomationRun(id: number): Promise<Automation | undefined>;
  getProjects(): Promise<Project[]>;
  getProjectById(id: number): Promise<Project | undefined>;
  getProjectByToken(token: string): Promise<Project | undefined>;
  getProjectByProposalId(proposalId: number): Promise<Project | undefined>;
  createProjectFromProposal(proposalId: number): Promise<Project | undefined>;
  getProjectUpdates(projectId: number): Promise<ProjectUpdateRow[]>;
  getProjectNotifications(projectId: number): Promise<ProjectNotificationRow[]>;
  addProjectUpdate(input: InsertProjectUpdate): Promise<ProjectUpdateRow>;
  addProjectNotification(input: InsertProjectNotification): Promise<ProjectNotificationRow>;
  advanceProjectStage(id: number): Promise<Project | undefined>;
  markNotificationsRead(projectId: number): Promise<void>;
  getClientPortalView(token: string): Promise<ClientPortalView | undefined>;
}

const stageOrder = [
  { stage: "lead", label: "Lead" },
  { stage: "discovery", label: "Diagnóstico" },
  { stage: "proposal", label: "Proposta" },
  { stage: "negotiation", label: "Negociação" },
  { stage: "won", label: "Fechado" },
];

const demoClients: InsertClient[] = [
  {
    company: "Kronos Energia",
    contact: "Marina Couto",
    email: "marina@kronosenergia.com",
    segment: "Energia",
    stage: "proposal",
    owner: "Caio",
    health: "quente",
    nextAction: "Enviar revisão técnica",
    value: 184000,
  },
  {
    company: "Atlas Logística",
    contact: "Rafael Lima",
    email: "rafael@atlaslog.com",
    segment: "Logística",
    stage: "negotiation",
    owner: "Caio",
    health: "atenção",
    nextAction: "Validar escopo financeiro",
    value: 96000,
  },
  {
    company: "Nexa Foods",
    contact: "Bianca Torres",
    email: "bianca@nexafoods.com",
    segment: "Alimentos",
    stage: "discovery",
    owner: "Amanda",
    health: "novo",
    nextAction: "Agendar mapeamento",
    value: 42000,
  },
  {
    company: "VerdePay",
    contact: "Gustavo Neri",
    email: "gustavo@verdepay.com",
    segment: "Fintech",
    stage: "lead",
    owner: "Bruna",
    health: "novo",
    nextAction: "Qualificar dor",
    value: 72000,
  },
  {
    company: "Meridian Health",
    contact: "Clara Reis",
    email: "clara@meridianhealth.com",
    segment: "Saúde",
    stage: "won",
    owner: "Caio",
    health: "fechado",
    nextAction: "Kickoff do projeto",
    value: 128000,
  },
];

// NOTE: clientId values below assume the seed inserts in order and the
// resulting serial IDs are 1..5. We re-resolve them at seed time using the
// company name to be resilient to gaps.
const demoProposals: Array<InsertProposal & { _clientCompany: string }> = [
  {
    _clientCompany: "Kronos Energia",
    clientId: 0,
    title: "Automação CRM + propostas recorrentes",
    status: "em revisão",
    amount: 184000,
    margin: 38,
    probability: 74,
    dueDate: "08 mai",
    updatedAt: "há 18 min",
  },
  {
    _clientCompany: "Atlas Logística",
    clientId: 0,
    title: "Portal comercial e templates por unidade",
    status: "negociação",
    amount: 96000,
    margin: 31,
    probability: 61,
    dueDate: "12 mai",
    updatedAt: "há 1 h",
  },
  {
    _clientCompany: "Meridian Health",
    clientId: 0,
    title: "Implantação assistida de playbooks",
    status: "aprovada",
    amount: 128000,
    margin: 42,
    probability: 100,
    dueDate: "03 mai",
    updatedAt: "ontem",
  },
];

const demoServicesByProposalTitle: Record<string, Omit<InsertProposalService, "proposalId">[]> = {
  "Automação CRM + propostas recorrentes": [
    {
      name: "Mapeamento comercial",
      description: "Diagnóstico de fluxo, critérios de precificação e etapas de aprovação.",
      price: 32000,
      deliveryDays: 10,
    },
    {
      name: "Automação de propostas",
      description: "Templates dinâmicos, geração de valores e trilha de follow-up.",
      price: 98000,
      deliveryDays: 28,
    },
    {
      name: "Integrações CRM",
      description: "Sincronização com e-mail, pipeline e relatórios gerenciais.",
      price: 54000,
      deliveryDays: 18,
    },
  ],
  "Portal comercial e templates por unidade": [
    {
      name: "Portal comercial",
      description: "Área interna para aprovar propostas por filial e região.",
      price: 62000,
      deliveryDays: 24,
    },
    {
      name: "Biblioteca de templates",
      description: "Modelos por segmento, SLA e composição de pacote.",
      price: 34000,
      deliveryDays: 12,
    },
  ],
  "Implantação assistida de playbooks": [
    {
      name: "Playbooks de implantação",
      description: "Fluxos padronizados de kickoff, aceite e evolução de contrato.",
      price: 128000,
      deliveryDays: 30,
    },
  ],
};

const demoAutomations: InsertAutomation[] = [
  {
    name: "Follow-up pós-envio",
    trigger: "2 dias após proposta enviada",
    channel: "E-mail",
    status: "ativa",
    successRate: 86,
    lastRun: "há 12 min",
  },
  {
    name: "Alerta de margem baixa",
    trigger: "Margem abaixo de 28%",
    channel: "Slack",
    status: "ativa",
    successRate: 94,
    lastRun: "há 35 min",
  },
  {
    name: "Checklist de aprovação",
    trigger: "Status muda para negociação",
    channel: "Tarefa CRM",
    status: "pausada",
    successRate: 71,
    lastRun: "ontem",
  },
];

const demoActivities: InsertActivity[] = [
  {
    label: "Proposta atualizada",
    detail: "Kronos Energia recebeu nova versão com escopo técnico.",
    time: "18 min",
    type: "proposal",
  },
  {
    label: "Automação executada",
    detail: "Follow-up enviado para Atlas Logística.",
    time: "35 min",
    type: "automation",
  },
  {
    label: "Cliente avançou",
    detail: "Meridian Health foi marcado como fechado.",
    time: "ontem",
    type: "client",
  },
];

function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    const parsed = JSON.parse(value);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function hydrateProject(
  row: ProjectRow,
  clientRows: Client[],
  proposalRows: Proposal[]
): Project | undefined {
  const client = clientRows.find((c) => c.id === row.clientId);
  if (!client) return undefined;
  const proposal = proposalRows.find((p) => p.id === row.proposalId);
  return {
    ...row,
    team: safeJsonParse<ProjectTeamMember[]>(row.team, []),
    deliverables: safeJsonParse<ProjectDeliverable[]>(row.deliverables, []),
    milestones: safeJsonParse<ProjectMilestone[]>(row.milestones, []),
    client,
    proposal,
  };
}

async function ensureTables(): Promise<void> {
  // Create tables if they do not exist. Using IF NOT EXISTS so this is safe to
  // run repeatedly. For schema migrations, use `npm run db:push` (drizzle-kit).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY,
      company TEXT NOT NULL,
      contact TEXT NOT NULL,
      email TEXT NOT NULL,
      segment TEXT NOT NULL,
      stage TEXT NOT NULL,
      owner TEXT NOT NULL,
      health TEXT NOT NULL,
      next_action TEXT NOT NULL,
      value DOUBLE PRECISION NOT NULL
    );

    CREATE TABLE IF NOT EXISTS proposals (
      id SERIAL PRIMARY KEY,
      client_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      amount DOUBLE PRECISION NOT NULL,
      margin DOUBLE PRECISION NOT NULL,
      probability INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS proposal_services (
      id SERIAL PRIMARY KEY,
      proposal_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price DOUBLE PRECISION NOT NULL,
      delivery_days INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS automations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      trigger TEXT NOT NULL,
      channel TEXT NOT NULL,
      status TEXT NOT NULL,
      success_rate INTEGER NOT NULL,
      last_run TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activities (
      id SERIAL PRIMARY KEY,
      label TEXT NOT NULL,
      detail TEXT NOT NULL,
      time TEXT NOT NULL,
      type TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY,
      proposal_id INTEGER NOT NULL,
      client_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL,
      current_stage TEXT NOT NULL,
      progress INTEGER NOT NULL,
      owner TEXT NOT NULL,
      team TEXT NOT NULL,
      start_date TEXT NOT NULL,
      target_date TEXT NOT NULL,
      sla TEXT NOT NULL,
      health TEXT NOT NULL,
      portal_token TEXT NOT NULL,
      deliverables TEXT NOT NULL,
      milestones TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_updates (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      author TEXT NOT NULL,
      stage TEXT NOT NULL,
      visibility TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_notifications (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      audience TEXT NOT NULL,
      created_at TEXT NOT NULL,
      read BOOLEAN NOT NULL DEFAULT FALSE
    );
  `);
}

async function seedDemoData(): Promise<void> {
  const existingClients = await db.select().from(clients);
  if (existingClients.length === 0) {
    // Insert clients and capture IDs to wire proposals correctly.
    const insertedClients: Client[] = [];
    for (const c of demoClients) {
      const [row] = await db.insert(clients).values(c).returning();
      insertedClients.push(row);
    }

    const insertedProposals: Proposal[] = [];
    for (const dp of demoProposals) {
      const target = insertedClients.find((c) => c.company === dp._clientCompany);
      if (!target) continue;
      const { _clientCompany, ...payload } = dp;
      const [row] = await db.insert(proposals).values({ ...payload, clientId: target.id }).returning();
      insertedProposals.push(row);
    }

    for (const proposal of insertedProposals) {
      const services = demoServicesByProposalTitle[proposal.title];
      if (!services) continue;
      for (const svc of services) {
        await db.insert(proposalServices).values({ ...svc, proposalId: proposal.id });
      }
    }

    for (const automation of demoAutomations) {
      await db.insert(automations).values(automation);
    }
    for (const activity of demoActivities) {
      await db.insert(activities).values(activity);
    }
  }

  const existingProjects = await db.select().from(projects);
  if (existingProjects.length === 0) {
    await seedProjectsFromAcceptedProposals();
  }
}

function makeToken(seed: string) {
  return Buffer.from(`${seed}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)
    .toString("base64")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 18)
    .toLowerCase();
}

async function seedProjectsFromAcceptedProposals(): Promise<void> {
  const allProposals = await db.select().from(proposals);
  const acceptedProposals = allProposals.filter((p) => p.status === "aprovada");

  for (const proposal of acceptedProposals) {
    const [client] = await db.select().from(clients).where(eq(clients.id, proposal.clientId));
    if (!client) continue;

    const team: ProjectTeamMember[] = [
      { name: "Caio Mendes", role: "Project Lead" },
      { name: "Amanda Souza", role: "Designer Sr." },
      { name: "Bruna Pires", role: "Engenheira" },
      { name: "Lívia Castro", role: "QA" },
    ];
    const deliverables: ProjectDeliverable[] = [
      { name: "Documento de descoberta", status: "concluído" },
      { name: "Wireframes navegacionais", status: "em revisão" },
      { name: "Build da automação de propostas", status: "em andamento" },
      { name: "Plano de implantação", status: "planejado" },
    ];
    const milestones: ProjectMilestone[] = [
      { name: "Kickoff concluído", dueDate: "05 mai", completed: true },
      { name: "Aprovação de design", dueDate: "19 mai", completed: true },
      { name: "Demo intermediária", dueDate: "02 jun", completed: false },
      { name: "Go-live assistido", dueDate: "24 jun", completed: false },
    ];

    const [project] = await db
      .insert(projects)
      .values({
        proposalId: proposal.id,
        clientId: client.id,
        name: proposal.title,
        status: "em andamento",
        currentStage: "development",
        progress: 58,
        owner: client.owner ?? "Caio",
        team: JSON.stringify(team),
        startDate: "05 mai",
        targetDate: "24 jun",
        sla: "30 dias úteis",
        health: "saudável",
        portalToken: makeToken(`${client.company}-${proposal.id}`),
        deliverables: JSON.stringify(deliverables),
        milestones: JSON.stringify(milestones),
      })
      .returning();

    const seedUpdates: InsertProjectUpdate[] = [
      {
        projectId: project.id,
        title: "Kickoff realizado",
        detail: "Reunião de abertura com squad e patrocinador, alinhamento de escopo e SLA.",
        author: "Caio Mendes",
        stage: "kickoff",
        visibility: "cliente",
        createdAt: "05 mai",
      },
      {
        projectId: project.id,
        title: "Descoberta finalizada",
        detail: "Mapeamento dos fluxos atuais e priorização de pain points concluda.",
        author: "Amanda Souza",
        stage: "discovery",
        visibility: "cliente",
        createdAt: "12 mai",
      },
      {
        projectId: project.id,
        title: "Wireframes em revisão",
        detail: "Versão 1.2 dos wireframes encaminhada para validação do cliente.",
        author: "Amanda Souza",
        stage: "design",
        visibility: "cliente",
        createdAt: "19 mai",
      },
      {
        projectId: project.id,
        title: "Sprint 1 entregue",
        detail: "Templates dinâmicos e geração automática de valores em ambiente de homologação.",
        author: "Bruna Pires",
        stage: "development",
        visibility: "cliente",
        createdAt: "28 mai",
      },
    ];
    for (const update of seedUpdates) {
      await db.insert(projectUpdates).values(update);
    }

    const seedNotifications: InsertProjectNotification[] = [
      {
        projectId: project.id,
        title: "Sprint 1 disponível para revisão",
        detail: "O ambiente de homologação está liberado para os próximos testes.",
        audience: "cliente",
        createdAt: "28 mai",
      },
      {
        projectId: project.id,
        title: "Novo entregavel encaminhado",
        detail: "Wireframes v1.2 carregados na base de docs do projeto.",
        audience: "cliente",
        createdAt: "19 mai",
      },
      {
        projectId: project.id,
        title: "Alerta interno: aprovação pendente",
        detail: "Aguardando feedback do cliente sobre fluxo de templates.",
        audience: "interno",
        createdAt: "21 mai",
      },
    ];
    for (const notif of seedNotifications) {
      await db.insert(projectNotifications).values(notif);
    }
  }
}

// Initialize database (tables + seed) on module load. Routes should `await
// ready` before serving traffic to avoid race conditions on cold start.
export const ready: Promise<void> = (async () => {
  // Retry connection a few times to allow the Postgres container to come up.
  const maxAttempts = 30;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await pool.query("SELECT 1");
      break;
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  await ensureTables();
  await seedDemoData();
})();

export class DatabaseStorage implements IStorage {
  async getWorkspaceSummary(): Promise<WorkspaceSummary> {
    await ready;
    const clientRows = await db.select().from(clients);
    const proposalRows = await db.select().from(proposals);
    const serviceRows = await db.select().from(proposalServices);
    const automationRows = await db.select().from(automations);
    const activityRows = await db.select().from(activities);
    const projectRows = await db.select().from(projects);

    const proposalsWithClients: ProposalWithClient[] = proposalRows
      .map((proposal) => {
        const client = clientRows.find((item) => item.id === proposal.clientId);
        if (!client) {
          return undefined;
        }

        return {
          ...proposal,
          client,
          services: serviceRows.filter((service) => service.proposalId === proposal.id),
        };
      })
      .filter((proposal): proposal is ProposalWithClient => Boolean(proposal));

    const stages: StageSummary[] = stageOrder.map((stage) => {
      const stageClients = clientRows.filter((client) => client.stage === stage.stage);

      return {
        ...stage,
        clients: stageClients,
        count: stageClients.length,
        totalValue: stageClients.reduce((sum, client) => sum + client.value, 0),
      };
    });

    const openPipeline = clientRows
      .filter((client) => client.stage !== "won")
      .reduce((sum, client) => sum + client.value, 0);

    const projectList = projectRows
      .map((row) => hydrateProject(row, clientRows, proposalRows))
      .filter((p): p is Project => Boolean(p));

    return {
      clients: clientRows,
      proposals: proposalsWithClients,
      automations: automationRows,
      activities: activityRows,
      stages,
      projects: projectList,
      metrics: {
        openPipeline,
        sentProposals: proposalRows.filter((proposal) => proposal.status !== "rascunho").length,
        winRate: 42,
        automatedFollowups: 128,
        activeProjects: projectList.filter((p) => p.status !== "concluído").length,
      },
    };
  }

  async getProjects(): Promise<Project[]> {
    await ready;
    const rows = await db.select().from(projects);
    const clientRows = await db.select().from(clients);
    const proposalRows = await db.select().from(proposals);
    return rows
      .map((row) => hydrateProject(row, clientRows, proposalRows))
      .filter((p): p is Project => Boolean(p));
  }

  async getProjectById(id: number): Promise<Project | undefined> {
    await ready;
    const [row] = await db.select().from(projects).where(eq(projects.id, id));
    if (!row) return undefined;
    const clientRows = await db.select().from(clients);
    const proposalRows = await db.select().from(proposals);
    return hydrateProject(row, clientRows, proposalRows);
  }

  async getProjectByToken(token: string): Promise<Project | undefined> {
    await ready;
    const [row] = await db.select().from(projects).where(eq(projects.portalToken, token));
    if (!row) return undefined;
    const clientRows = await db.select().from(clients);
    const proposalRows = await db.select().from(proposals);
    return hydrateProject(row, clientRows, proposalRows);
  }

  async getProjectByProposalId(proposalId: number): Promise<Project | undefined> {
    await ready;
    const [row] = await db.select().from(projects).where(eq(projects.proposalId, proposalId));
    if (!row) return undefined;
    const clientRows = await db.select().from(clients);
    const proposalRows = await db.select().from(proposals);
    return hydrateProject(row, clientRows, proposalRows);
  }

  async createProjectFromProposal(proposalId: number): Promise<Project | undefined> {
    await ready;
    const [proposal] = await db.select().from(proposals).where(eq(proposals.id, proposalId));
    if (!proposal) return undefined;

    const [existing] = await db
      .select()
      .from(projects)
      .where(eq(projects.proposalId, proposalId));
    if (existing) {
      const clientRows = await db.select().from(clients);
      const proposalRows = await db.select().from(proposals);
      return hydrateProject(existing, clientRows, proposalRows);
    }

    const [client] = await db.select().from(clients).where(eq(clients.id, proposal.clientId));
    if (!client) return undefined;

    const team: ProjectTeamMember[] = [
      { name: "Caio Mendes", role: "Project Lead" },
      { name: "Amanda Souza", role: "Designer Sr." },
      { name: "Bruna Pires", role: "Engenheira" },
    ];
    const deliverables: ProjectDeliverable[] = [
      { name: "Plano de descoberta", status: "planejado" },
      { name: "Roadmap consolidado", status: "planejado" },
      { name: "Build inicial", status: "planejado" },
    ];
    const milestones: ProjectMilestone[] = [
      { name: "Kickoff agendado", dueDate: "em 5 dias", completed: false },
      { name: "Descoberta", dueDate: "em 18 dias", completed: false },
      { name: "Go-live", dueDate: "em 60 dias", completed: false },
    ];

    const [inserted] = await db
      .insert(projects)
      .values({
        proposalId: proposal.id,
        clientId: client.id,
        name: proposal.title,
        status: "em andamento",
        currentStage: "kickoff",
        progress: 8,
        owner: client.owner ?? "Caio",
        team: JSON.stringify(team),
        startDate: "hoje",
        targetDate: proposal.dueDate,
        sla: "30 dias úteis",
        health: "saudável",
        portalToken: makeToken(`${client.company}-${proposal.id}`),
        deliverables: JSON.stringify(deliverables),
        milestones: JSON.stringify(milestones),
      })
      .returning();

    await db.insert(projectUpdates).values({
      projectId: inserted.id,
      title: "Projeto criado",
      detail: `${proposal.title} foi convertido em projeto. Kickoff sendo agendado.`,
      author: client.owner ?? "Caio",
      stage: "kickoff",
      visibility: "cliente",
      createdAt: "agora",
    });

    await db.insert(projectNotifications).values({
      projectId: inserted.id,
      title: "Projeto iniciado",
      detail: `${proposal.title} entrou na esteira de execução.`,
      audience: "cliente",
      createdAt: "agora",
    });

    await db.insert(activities).values({
      label: "Projeto criado",
      detail: `${proposal.title} foi convertido em projeto a partir da proposta aprovada.`,
      time: "agora",
      type: "client",
    });

    const clientRows = await db.select().from(clients);
    const proposalRows = await db.select().from(proposals);
    return hydrateProject(inserted, clientRows, proposalRows);
  }

  async getProjectUpdates(projectId: number): Promise<ProjectUpdateRow[]> {
    await ready;
    return db
      .select()
      .from(projectUpdates)
      .where(eq(projectUpdates.projectId, projectId))
      .orderBy(desc(projectUpdates.id));
  }

  async getProjectNotifications(projectId: number): Promise<ProjectNotificationRow[]> {
    await ready;
    return db
      .select()
      .from(projectNotifications)
      .where(eq(projectNotifications.projectId, projectId))
      .orderBy(desc(projectNotifications.id));
  }

  async addProjectUpdate(input: InsertProjectUpdate): Promise<ProjectUpdateRow> {
    await ready;
    const [row] = await db.insert(projectUpdates).values(input).returning();
    return row;
  }

  async addProjectNotification(
    input: InsertProjectNotification
  ): Promise<ProjectNotificationRow> {
    await ready;
    const [row] = await db.insert(projectNotifications).values(input).returning();
    return row;
  }

  async advanceProjectStage(id: number): Promise<Project | undefined> {
    await ready;
    const [row] = await db.select().from(projects).where(eq(projects.id, id));
    if (!row) return undefined;
    const idx = projectStages.findIndex((s) => s.stage === row.currentStage);
    const next = projectStages[Math.min(idx + 1, projectStages.length - 1)];
    const isFinal = next.stage === "launch" && idx === projectStages.length - 2;
    const stepIncrement = Math.round(100 / projectStages.length);
    const newProgress = Math.min(100, row.progress + stepIncrement);
    const newStatus = next.stage === "launch" && newProgress >= 100 ? "concluído" : row.status;

    await db
      .update(projects)
      .set({
        currentStage: next.stage,
        progress: newProgress,
        status: newStatus,
      })
      .where(eq(projects.id, id));

    await db.insert(projectUpdates).values({
      projectId: id,
      title: `Avançou para ${next.label}`,
      detail: `Etapa atual atualizada para ${next.label}.${isFinal ? " Pre-launch concluido." : ""}`,
      author: row.owner,
      stage: next.stage,
      visibility: "cliente",
      createdAt: "agora",
    });

    await db.insert(projectNotifications).values({
      projectId: id,
      title: `Nova etapa: ${next.label}`,
      detail: `O projeto avançou para ${next.label}.`,
      audience: "cliente",
      createdAt: "agora",
    });

    return this.getProjectById(id);
  }

  async markNotificationsRead(projectId: number): Promise<void> {
    await ready;
    await db
      .update(projectNotifications)
      .set({ read: true })
      .where(eq(projectNotifications.projectId, projectId));
  }

  async getClientPortalView(token: string): Promise<ClientPortalView | undefined> {
    const project = await this.getProjectByToken(token);
    if (!project) return undefined;
    const updates = (await this.getProjectUpdates(project.id)).filter(
      (u) => u.visibility === "cliente"
    );
    const notifications = (await this.getProjectNotifications(project.id)).filter(
      (n) => n.audience === "cliente"
    );
    return { project, updates, notifications, stages: projectStages };
  }

  async createProposal(insertProposal: InsertProposal): Promise<Proposal> {
    await ready;
    const [row] = await db.insert(proposals).values(insertProposal).returning();
    return row;
  }

  async createActivity(insertActivity: InsertActivity): Promise<Activity> {
    await ready;
    const [row] = await db.insert(activities).values(insertActivity).returning();
    return row;
  }

  async updateAutomationStatus(id: number, status: string): Promise<Automation | undefined> {
    await ready;
    const [row] = await db
      .update(automations)
      .set({ status })
      .where(eq(automations.id, id))
      .returning();
    return row;
  }

  async markAutomationRun(id: number): Promise<Automation | undefined> {
    await ready;
    const [row] = await db
      .update(automations)
      .set({ lastRun: "agora" })
      .where(eq(automations.id, id))
      .returning();
    return row;
  }
}

export const storage = new DatabaseStorage();
