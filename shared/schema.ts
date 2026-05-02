import { pgTable, serial, text, integer, doublePrecision, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  company: text("company").notNull(),
  contact: text("contact").notNull(),
  email: text("email").notNull(),
  segment: text("segment").notNull(),
  stage: text("stage").notNull(),
  owner: text("owner").notNull(),
  health: text("health").notNull(),
  nextAction: text("next_action").notNull(),
  value: doublePrecision("value").notNull(),
});

export const proposals = pgTable("proposals", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull(),
  amount: doublePrecision("amount").notNull(),
  margin: doublePrecision("margin").notNull(),
  probability: integer("probability").notNull(),
  dueDate: text("due_date").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const proposalServices = pgTable("proposal_services", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: doublePrecision("price").notNull(),
  deliveryDays: integer("delivery_days").notNull(),
});

export const automations = pgTable("automations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  trigger: text("trigger").notNull(),
  channel: text("channel").notNull(),
  status: text("status").notNull(),
  successRate: integer("success_rate").notNull(),
  lastRun: text("last_run").notNull(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  detail: text("detail").notNull(),
  time: text("time").notNull(),
  type: text("type").notNull(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").notNull(),
  clientId: integer("client_id").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull(), // "em andamento", "em risco", "pausado", "concluído"
  currentStage: text("current_stage").notNull(), // "kickoff" | "discovery" | "design" | "development" | "qa" | "launch"
  progress: integer("progress").notNull(),
  owner: text("owner").notNull(),
  team: text("team").notNull(), // JSON array of {name, role}
  startDate: text("start_date").notNull(),
  targetDate: text("target_date").notNull(),
  sla: text("sla").notNull(),
  health: text("health").notNull(), // "saudável" | "atenção" | "em risco"
  portalToken: text("portal_token").notNull(),
  deliverables: text("deliverables").notNull(), // JSON array of {name, status}
  milestones: text("milestones").notNull(), // JSON array of {name, dueDate, completed}
});

export const projectUpdates = pgTable("project_updates", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  author: text("author").notNull(),
  stage: text("stage").notNull(),
  visibility: text("visibility").notNull(), // "interno" | "cliente"
  createdAt: text("created_at").notNull(),
});

export const projectNotifications = pgTable("project_notifications", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  audience: text("audience").notNull(), // "cliente" | "interno"
  createdAt: text("created_at").notNull(),
  read: boolean("read").notNull().default(false),
});

export const insertClientSchema = createInsertSchema(clients).omit({ id: true });
export const insertProposalSchema = createInsertSchema(proposals).omit({ id: true });
export const insertProposalServiceSchema = createInsertSchema(proposalServices).omit({ id: true });
export const insertAutomationSchema = createInsertSchema(automations).omit({ id: true });
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true });
export const insertProjectSchema = createInsertSchema(projects).omit({ id: true });
export const insertProjectUpdateSchema = createInsertSchema(projectUpdates).omit({ id: true });
export const insertProjectNotificationSchema = createInsertSchema(projectNotifications).omit({ id: true, read: true });

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

export type InsertProposal = z.infer<typeof insertProposalSchema>;
export type Proposal = typeof proposals.$inferSelect;

export type InsertProposalService = z.infer<typeof insertProposalServiceSchema>;
export type ProposalService = typeof proposalServices.$inferSelect;

export type InsertAutomation = z.infer<typeof insertAutomationSchema>;
export type Automation = typeof automations.$inferSelect;

export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activities.$inferSelect;

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type ProjectRow = typeof projects.$inferSelect;

export type InsertProjectUpdate = z.infer<typeof insertProjectUpdateSchema>;
export type ProjectUpdateRow = typeof projectUpdates.$inferSelect;

export type InsertProjectNotification = z.infer<typeof insertProjectNotificationSchema>;
export type ProjectNotificationRow = typeof projectNotifications.$inferSelect;

export type ProjectTeamMember = { name: string; role: string };
export type ProjectDeliverable = { name: string; status: string };
export type ProjectMilestone = { name: string; dueDate: string; completed: boolean };

export type ProjectStageMeta = { stage: string; label: string; order: number };

export const projectStages: ProjectStageMeta[] = [
  { stage: "kickoff", label: "Kickoff", order: 1 },
  { stage: "discovery", label: "Descoberta", order: 2 },
  { stage: "design", label: "Design", order: 3 },
  { stage: "development", label: "Desenvolvimento", order: 4 },
  { stage: "qa", label: "QA", order: 5 },
  { stage: "launch", label: "Go-live", order: 6 },
];

export type Project = Omit<ProjectRow, "team" | "deliverables" | "milestones"> & {
  team: ProjectTeamMember[];
  deliverables: ProjectDeliverable[];
  milestones: ProjectMilestone[];
  client: Client;
  proposal?: Proposal;
};

export type ProjectWithDetails = Project & {
  updates: ProjectUpdateRow[];
  notifications: ProjectNotificationRow[];
};

export type ClientPortalView = {
  project: Project;
  updates: ProjectUpdateRow[];
  notifications: ProjectNotificationRow[];
  stages: ProjectStageMeta[];
};

export type ProposalWithClient = Proposal & {
  client: Client;
  services: ProposalService[];
};

export type StageSummary = {
  stage: string;
  label: string;
  totalValue: number;
  count: number;
  clients: Client[];
};

export type WorkspaceSummary = {
  clients: Client[];
  proposals: ProposalWithClient[];
  automations: Automation[];
  activities: Activity[];
  stages: StageSummary[];
  projects: Project[];
  metrics: {
    openPipeline: number;
    sentProposals: number;
    winRate: number;
    automatedFollowups: number;
    activeProjects: number;
  };
};
