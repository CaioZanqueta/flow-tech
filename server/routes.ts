import type { Express } from "express";
import type { Server } from "node:http";
import { z } from "zod";
import { insertProposalSchema } from "@shared/schema";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/workspace", async (_req, res) => {
    const summary = await storage.getWorkspaceSummary();
    res.json(summary);
  });

  app.post("/api/proposals", async (req, res) => {
    const payload = insertProposalSchema.extend({
      amount: z.coerce.number().positive(),
      margin: z.coerce.number().min(0).max(100),
      probability: z.coerce.number().min(0).max(100),
    }).parse(req.body);

    const proposal = await storage.createProposal(payload);
    await storage.createActivity({
      label: "Proposta criada",
      detail: `${proposal.title} foi adicionada ao pipeline.`,
      time: "agora",
      type: "proposal",
    });

    res.status(201).json(proposal);
  });

  app.patch("/api/automations/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const body = z
      .object({ status: z.enum(["ativa", "pausada"]) })
      .parse(req.body);
    const updated = await storage.updateAutomationStatus(id, body.status);
    if (!updated) {
      return res.status(404).json({ error: "Automação não encontrada" });
    }
    await storage.createActivity({
      label: body.status === "ativa" ? "Automação ativada" : "Automação pausada",
      detail: `${updated.name} agora está ${body.status === "ativa" ? "ativa" : "pausada"}.`,
      time: "agora",
      type: "automation",
    });
    res.json(updated);
  });

  app.post("/api/automations/:id/run", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const updated = await storage.markAutomationRun(id);
    if (!updated) {
      return res.status(404).json({ error: "Automação não encontrada" });
    }
    await storage.createActivity({
      label: "Automação executada",
      detail: `${updated.name} foi executada manualmente.`,
      time: "agora",
      type: "automation",
    });
    res.json(updated);
  });

  // Projects
  app.get("/api/projects", async (_req, res) => {
    const list = await storage.getProjects();
    res.json(list);
  });

  app.get("/api/projects/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const project = await storage.getProjectById(id);
    if (!project) return res.status(404).json({ error: "Projeto não encontrado" });
    const updates = await storage.getProjectUpdates(id);
    const notifications = await storage.getProjectNotifications(id);
    res.json({ ...project, updates, notifications });
  });

  app.post("/api/projects/:id/advance", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const project = await storage.advanceProjectStage(id);
    if (!project) return res.status(404).json({ error: "Projeto não encontrado" });
    await storage.createActivity({
      label: "Projeto avançou de etapa",
      detail: `${project.name} agora está em ${project.currentStage}.`,
      time: "agora",
      type: "client",
    });
    res.json(project);
  });

  app.post("/api/projects/:id/updates", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const project = await storage.getProjectById(id);
    if (!project) return res.status(404).json({ error: "Projeto não encontrado" });

    const body = z
      .object({
        title: z.string().min(2),
        detail: z.string().min(2),
        author: z.string().min(1).default(project.owner),
        visibility: z.enum(["interno", "cliente"]).default("cliente"),
      })
      .parse(req.body);

    const update = await storage.addProjectUpdate({
      projectId: id,
      title: body.title,
      detail: body.detail,
      author: body.author,
      stage: project.currentStage,
      visibility: body.visibility,
      createdAt: "agora",
    });

    if (body.visibility === "cliente") {
      await storage.addProjectNotification({
        projectId: id,
        title: body.title,
        detail: body.detail,
        audience: "cliente",
        createdAt: "agora",
      });
    }

    await storage.createActivity({
      label: "Atualização de projeto",
      detail: `${project.name}: ${body.title}`,
      time: "agora",
      type: "client",
    });

    res.status(201).json(update);
  });

  app.post("/api/projects/:id/read-notifications", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    await storage.markNotificationsRead(id);
    res.json({ ok: true });
  });

  app.post("/api/proposals/:id/convert", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const project = await storage.createProjectFromProposal(id);
    if (!project) {
      return res.status(404).json({ error: "Proposta não encontrada" });
    }
    res.status(201).json(project);
  });

  app.get("/api/proposals/:id/project", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const project = await storage.getProjectByProposalId(id);
    if (!project) return res.status(404).json({ error: "Projeto não encontrado" });
    res.json(project);
  });

  // Public client portal — token only, no auth (demo)
  app.get("/api/client-portal/:token", async (req, res) => {
    const view = await storage.getClientPortalView(req.params.token);
    if (!view) return res.status(404).json({ error: "Portal não encontrado" });
    res.json(view);
  });

  app.post("/api/client-portal/:token/read-notifications", async (req, res) => {
    const project = await storage.getProjectByToken(req.params.token);
    if (!project) return res.status(404).json({ error: "Portal não encontrado" });
    await storage.markNotificationsRead(project.id);
    res.json({ ok: true });
  });

  return httpServer;
}
