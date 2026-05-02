import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { QueryClientProvider, useMutation, useQuery } from "@tanstack/react-query";
import { Router, Route, Switch, Link, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Activity,
  ArrowUpRight,
  Bell,
  Bot,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Flag,
  Gauge,
  Info,
  KanbanSquare,
  LayoutGrid,
  Link2,
  List as ListIcon,
  Mail,
  Megaphone,
  Moon,
  Pause,
  Phone,
  Play,
  Plus,
  Rocket,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  Timer,
  Users,
  UserRound,
  Workflow,
  X,
} from "lucide-react";
import { queryClient, apiRequest } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/hooks/use-toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch as UiSwitch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import NotFound from "@/pages/not-found";
import type {
  Automation,
  Client,
  ClientPortalView,
  Project,
  ProjectWithDetails,
  ProposalWithClient,
  WorkspaceSummary,
} from "@shared/schema";
import { projectStages } from "@shared/schema";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const proposalFormSchema = z.object({
  clientId: z.coerce.number({ required_error: "Selecione um cliente." }),
  title: z.string().min(4, "Informe um título claro."),
  amount: z.coerce.number().positive("Informe um valor positivo."),
  margin: z.coerce.number().min(0).max(100),
  probability: z.coerce.number().min(0).max(100),
  dueDate: z.string().min(2, "Informe o prazo."),
  notes: z.string().optional(),
});

type ProposalFormValues = z.infer<typeof proposalFormSchema>;

const stageLabels: Record<string, string> = {
  lead: "Lead",
  discovery: "Diagnóstico",
  proposal: "Proposta",
  negotiation: "Negociação",
  won: "Fechado",
};

function FlowLogo() {
  return (
    <svg
      aria-label="Flow Tech"
      viewBox="0 0 40 40"
      className="size-9 text-sidebar-primary"
      fill="none"
    >
      <path
        d="M8 10.5h13.5c5.8 0 10.5 4.7 10.5 10.5S27.3 31.5 21.5 31.5H8V10.5Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 16.5h8a4.5 4.5 0 0 1 0 9h-8v-9Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M8 20.5h13.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      data-testid="button-theme-toggle"
      onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}

const navItems = [
  { title: "Dashboard", icon: Gauge, href: "/" },
  { title: "Clientes", icon: UserRound, href: "/clientes" },
  { title: "Pipeline", icon: KanbanSquare, href: "/pipeline" },
  { title: "Propostas", icon: FileText, href: "/propostas" },
  { title: "Projetos", icon: Rocket, href: "/projetos" },
  { title: "Automações", icon: Workflow, href: "/automacoes" },
];

const projectStageLabels: Record<string, string> = projectStages.reduce(
  (acc, stage) => ({ ...acc, [stage.stage]: stage.label }),
  {} as Record<string, string>
);

function SectionExplainer({
  title,
  description,
  bullets,
}: {
  title: string;
  description: string;
  bullets?: string[];
}) {
  return (
    <Card className="border-dashed bg-accent/35" data-testid={`explainer-${title.toLowerCase().replace(/\s+/g, "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`}>
      <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-start md:gap-4 md:p-5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Info className="size-4" />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs leading-5 text-muted-foreground">{description}</p>
          {bullets && bullets.length > 0 && (
            <ul className="grid gap-1.5 text-xs text-muted-foreground md:grid-cols-2">
              {bullets.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AppSidebar() {
  const { isMobile, setOpenMobile } = useSidebar();
  const [location] = useLocation();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <div className="flex items-center justify-between gap-3 rounded-md px-1 py-2">
          <div className="flex min-w-0 items-center gap-3">
            <FlowLogo />
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="text-sm font-semibold leading-tight text-sidebar-foreground">Flow Tech</p>
              <p className="text-xs text-sidebar-foreground/60">Propostas em fluxo</p>
            </div>
          </div>
          {isMobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Fechar menu"
              data-testid="button-close-mobile-sidebar"
              onClick={() => setOpenMobile(false)}
            >
              <X />
            </Button>
          ) : null}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      data-active={isActive}
                      data-testid={`button-nav-${item.title.toLowerCase().replace(/\s+/g, "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`}
                      tooltip={item.title}
                    >
                      <Link href={item.href} onClick={() => isMobile && setOpenMobile(false)}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="rounded-md border border-sidebar-border bg-sidebar-accent/55 p-3 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-sidebar-primary" />
            <span className="text-xs font-medium">Motor ativo</span>
          </div>
          <p className="mt-2 text-xs text-sidebar-foreground/65">
            Follow-ups e alertas prontos para propostas abertas.
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function MetricCard({
  title,
  value,
  delta,
  icon: Icon,
}: {
  title: string;
  value: string;
  delta: string;
  icon: typeof Gauge;
}) {
  return (
    <Card data-testid={`card-metric-${title.toLowerCase().replace(/\s+/g, "-")}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
          </div>
          <Icon className="size-5 text-muted-foreground" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <ArrowUpRight className="size-3.5 text-primary" />
          <span>{delta}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const className =
    normalized.includes("aprovada") || normalized.includes("ativa") || normalized.includes("quente") || normalized.includes("fechado")
      ? "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900"
      : normalized.includes("atenção") || normalized.includes("negociação") || normalized.includes("pausada")
        ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900"
        : "bg-secondary text-secondary-foreground border-secondary-border";

  return (
    <Badge variant="outline" className={className} data-testid={`badge-status-${normalized}`}>
      {status}
    </Badge>
  );
}

function PipelineColumn({ stage }: { stage: WorkspaceSummary["stages"][number] }) {
  return (
    <div className="min-w-[210px] flex-1 rounded-lg bg-muted/60 p-3" data-testid={`column-${stage.stage}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{stage.label}</h3>
          <p className="text-xs text-muted-foreground">{stage.count} clientes</p>
        </div>
        <span className="text-xs font-medium text-muted-foreground">{currency.format(stage.totalValue)}</span>
      </div>
      <div className="mt-3 space-y-2">
        {stage.clients.map((client) => (
          <article
            key={client.id}
            className="rounded-md border border-card-border bg-card p-3"
            data-testid={`card-client-${client.id}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="truncate text-sm font-medium">{client.company}</h4>
                <p className="truncate text-xs text-muted-foreground">{client.contact}</p>
              </div>
              <StatusBadge status={client.health} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{client.nextAction}</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{client.segment}</span>
              <span className="text-xs font-semibold">{currency.format(client.value)}</span>
            </div>
          </article>
        ))}
        {stage.clients.length === 0 && (
          <p className="px-1 py-4 text-center text-xs text-muted-foreground">Nenhum cliente nesta etapa.</p>
        )}
      </div>
    </div>
  );
}

function isProposalAccepted(status: string) {
  const normalized = status.toLowerCase();
  return normalized.includes("aprovada") || normalized.includes("aceita");
}

function ProposalRow({
  proposal,
  onOpen,
  projectsByProposalId,
}: {
  proposal: ProposalWithClient;
  onOpen: (proposal: ProposalWithClient) => void;
  projectsByProposalId?: Record<number, Project>;
}) {
  const accepted = isProposalAccepted(proposal.status);
  const project = projectsByProposalId?.[proposal.id];
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const convert = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/proposals/${proposal.id}/convert`, {});
      return res.json() as Promise<Project>;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Projeto criado",
        description: `${created.name} entrou na esteira de execução.`,
      });
      setLocation(`/projetos/${created.id}`);
    },
    onError: () => {
      toast({
        title: "Não foi possível criar o projeto",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    },
  });

  return (
    <article
      className="grid gap-3 rounded-lg border border-card-border bg-card p-4 md:grid-cols-[1.2fr_.7fr_.6fr_.5fr_auto] md:items-center"
      data-testid={`row-proposal-${proposal.id}`}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{proposal.title}</p>
        <p className="text-xs text-muted-foreground">{proposal.client.company}</p>
      </div>
      <StatusBadge status={proposal.status} />
      <div>
        <p className="text-sm font-semibold">{currency.format(proposal.amount)}</p>
        <p className="text-xs text-muted-foreground">{proposal.margin}% margem</p>
      </div>
      <div>
        <p className="text-sm font-medium">{proposal.probability}%</p>
        <div className="mt-2 h-1.5 rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${proposal.probability}%` }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {accepted && project && (
          <Button
            variant="default"
            size="sm"
            data-testid={`button-view-project-${proposal.id}`}
            onClick={() => setLocation(`/projetos/${project.id}`)}
          >
            <Rocket />
            Ver projeto
          </Button>
        )}
        {accepted && !project && (
          <Button
            variant="default"
            size="sm"
            data-testid={`button-create-project-${proposal.id}`}
            disabled={convert.isPending}
            onClick={() => convert.mutate()}
          >
            <Rocket />
            {convert.isPending ? "Criando..." : "Abrir projeto"}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          data-testid={`button-open-proposal-${proposal.id}`}
          onClick={() => onOpen(proposal)}
        >
          Abrir
          <ChevronRight />
        </Button>
      </div>
    </article>
  );
}

function ProposalDialog({
  clients,
  trigger,
}: {
  clients: Client[];
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const form = useForm<ProposalFormValues>({
    resolver: zodResolver(proposalFormSchema),
    defaultValues: {
      title: "",
      amount: 48000,
      margin: 32,
      probability: 55,
      dueDate: "15 mai",
      notes: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: ProposalFormValues) => {
      const response = await apiRequest("POST", "/api/proposals", {
        clientId: values.clientId,
        title: values.title,
        status: "rascunho",
        amount: values.amount,
        margin: values.margin,
        probability: values.probability,
        dueDate: values.dueDate,
        updatedAt: "agora",
      });

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      form.reset();
      setOpen(false);
      toast({
        title: "Proposta criada",
        description: "O rascunho foi adicionado ao pipeline.",
      });
    },
    onError: () => {
      toast({
        title: "Não foi possível criar",
        description: "Revise os dados e tente novamente.",
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button data-testid="button-new-proposal">
            <Plus />
            Nova proposta
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        className="z-[60] max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto bg-card text-card-foreground"
        data-testid="dialog-new-proposal"
      >
        <DialogHeader>
          <DialogTitle>Criar proposta automatizada</DialogTitle>
          <DialogDescription>
            Defina o cliente, valor e probabilidade. O Flow Tech já prepara o rascunho no pipeline.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className="grid gap-4"
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cliente</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger data-testid="select-client">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id.toString()}>
                            {client.company}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Automação de propostas enterprise"
                        data-testid="input-proposal-title"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor</FormLabel>
                    <FormControl>
                      <Input type="number" data-testid="input-proposal-amount" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="margin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Margem</FormLabel>
                    <FormControl>
                      <Input type="number" data-testid="input-proposal-margin" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="probability"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chance</FormLabel>
                    <FormControl>
                      <Input type="number" data-testid="input-proposal-probability" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo</FormLabel>
                    <FormControl>
                      <Input data-testid="input-proposal-due-date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notas para automação</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Inclua restrições, serviços ou próximos passos."
                      data-testid="textarea-proposal-notes"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                data-testid="button-cancel-proposal"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={mutation.isPending} data-testid="button-submit-proposal">
                {mutation.isPending ? "Criando..." : "Criar rascunho"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// CSV download helper that works without localStorage/cookies.
function downloadCsv(filename: string, rows: (string | number)[][]) {
  const escape = (value: string | number) => {
    const str = String(value ?? "");
    if (/[",\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = rows.map((row) => row.map(escape).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function useWorkspace() {
  return useQuery<WorkspaceSummary>({ queryKey: ["/api/workspace"] });
}

function PageShell({
  title,
  description,
  actions,
  children,
  testId,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  testId: string;
}) {
  return (
    <div className="space-y-6 p-4 md:p-6" data-testid={testId}>
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6 p-6" data-testid="state-loading">
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 md:grid-cols-4">
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="flex h-full items-center justify-center p-6" data-testid="state-error">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle className="text-lg">Não foi possível carregar</CardTitle>
          <CardDescription>Revise a conexão do backend e tente novamente.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

/* ----------------------- Dashboard ----------------------- */

function DashboardPage({ search }: { search: string }) {
  const { data, isLoading, isError } = useWorkspace();
  const topProposal = useMemo(() => data?.proposals[0], [data]);
  const projectsByProposalId = useMemo(() => {
    const map: Record<number, Project> = {};
    data?.projects.forEach((p) => {
      map[p.proposalId] = p;
    });
    return map;
  }, [data]);

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const filter = search.trim().toLowerCase();
  const filteredProposals = filter
    ? data.proposals.filter(
        (p) =>
          p.title.toLowerCase().includes(filter) ||
          p.client.company.toLowerCase().includes(filter) ||
          p.status.toLowerCase().includes(filter)
      )
    : data.proposals;

  return (
    <div className="space-y-6 p-4 md:p-6" data-testid="page-dashboard">
      <SectionExplainer
        title="Dashboard"
        description="Visão executiva do funil e dos alertas críticos. Use esta tela para identificar onde focar antes de abrir cada área especializada."
        bullets={[
          "Indicadores chave: pipeline aberto, propostas enviadas, taxa de ganho e follow-ups.",
          "Cartões de revisão, aprovação pendente e automações ativas em destaque.",
          "Atalhos para pipeline e propostas para aprofundar a análise.",
          "Atividades recentes consolidadas em um só lugar.",
        ]}
      />
      <section className="grid gap-4 xl:grid-cols-[1.5fr_.8fr]">
        <Card className="bg-card">
          <CardContent className="p-5 md:p-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <Badge variant="outline" className="mb-4 bg-accent text-accent-foreground">
                  CRM de propostas
                </Badge>
                <h1 className="text-xl font-semibold tracking-tight">
                  Transforme oportunidades em propostas rastreáveis.
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                  O Flow Tech centraliza clientes, valores, aprovações e automações de follow-up
                  para reduzir retrabalho no ciclo comercial.
                </p>
              </div>
              <ProposalDialog clients={data.clients} />
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              <div className="rounded-lg bg-muted/70 p-4" data-testid="text-hero-sla">
                <p className="text-xs text-muted-foreground">Próxima revisão</p>
                <p className="mt-1 text-sm font-semibold">Kronos Energia, hoje</p>
              </div>
              <div className="rounded-lg bg-muted/70 p-4" data-testid="text-hero-approval">
                <p className="text-xs text-muted-foreground">Aprovação pendente</p>
                <p className="mt-1 text-sm font-semibold">2 propostas acima de R$ 90k</p>
              </div>
              <div className="rounded-lg bg-muted/70 p-4" data-testid="text-hero-automation">
                <p className="text-xs text-muted-foreground">Automações rodando</p>
                <p className="mt-1 text-sm font-semibold">{data.metrics.automatedFollowups} ações no mês</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Proposta em foco</CardTitle>
            <CardDescription>Maior impacto aberto</CardDescription>
          </CardHeader>
          <CardContent>
            {topProposal && (
              <div data-testid="card-featured-proposal">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{topProposal.client.company}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{topProposal.title}</p>
                  </div>
                  <StatusBadge status={topProposal.status} />
                </div>
                <p className="mt-5 text-xl font-semibold">{currency.format(topProposal.amount)}</p>
                <div className="mt-5 space-y-3">
                  {topProposal.services.slice(0, 3).map((service) => (
                    <div key={service.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">{service.name}</span>
                      <span className="font-medium">{service.deliveryDays}d</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Pipeline aberto"
          value={currency.format(data.metrics.openPipeline)}
          delta="+18% vs. mês anterior"
          icon={CircleDollarSign}
        />
        <MetricCard
          title="Propostas enviadas"
          value={data.metrics.sentProposals.toString()}
          delta="3 revisões aguardando cliente"
          icon={FileText}
        />
        <MetricCard
          title="Taxa de ganho"
          value={`${data.metrics.winRate}%`}
          delta="+6 pontos no trimestre"
          icon={CheckCircle2}
        />
        <MetricCard
          title="Follow-ups automáticos"
          value={data.metrics.automatedFollowups.toString()}
          delta="86% com resposta registrada"
          icon={Bot}
        />
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,.8fr)]">
        <Card className="min-w-0">
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-lg">Pipeline de clientes</CardTitle>
              <CardDescription>Etapas comerciais com valor estimado e próxima ação.</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild data-testid="button-go-pipeline">
              <Link href="/pipeline">
                Abrir pipeline
                <ChevronRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="max-w-full overflow-x-auto pb-2" data-testid="pipeline-kanban">
              <div className="flex min-w-max gap-3">
                {data.stages.map((stage) => (
                  <PipelineColumn key={stage.stage} stage={stage} />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="text-lg">Automações</CardTitle>
            <CardDescription>Gatilhos ativos para propostas e aprovações.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.automations.map((automation) => (
              <article
                key={automation.id}
                className="rounded-lg border border-card-border p-4"
                data-testid={`card-automation-${automation.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{automation.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{automation.trigger}</p>
                  </div>
                  <StatusBadge status={automation.status} />
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <span>{automation.channel}</span>
                  <span>{automation.successRate}% sucesso</span>
                  <span>{automation.lastRun}</span>
                </div>
              </article>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,.7fr)]">
        <Card className="min-w-0">
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-lg">Propostas recentes</CardTitle>
              <CardDescription>Valores, margem e probabilidade de fechamento.</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild data-testid="button-go-proposals">
              <Link href="/propostas">
                Ver todas
                <ChevronRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredProposals.length === 0 ? (
              <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nenhuma proposta corresponde a "{search}".
              </p>
            ) : (
              filteredProposals.map((proposal) => (
                <ProposalRow
                  key={proposal.id}
                  proposal={proposal}
                  projectsByProposalId={projectsByProposalId}
                  onOpen={() => (window.location.hash = "/propostas")}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="text-lg">Atividades</CardTitle>
            <CardDescription>Eventos mais recentes do fluxo comercial.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.activities.map((item) => (
              <div key={item.id} className="flex gap-3" data-testid={`item-activity-${item.id}`}>
                <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  {item.type === "automation" ? (
                    <Bot className="size-4" />
                  ) : item.type === "client" ? (
                    <BriefcaseBusiness className="size-4" />
                  ) : (
                    <Activity className="size-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{item.label}</p>
                    <span className="text-xs text-muted-foreground">{item.time}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.detail}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

/* ----------------------- Clientes ----------------------- */

function ClientesPage({ search }: { search: string }) {
  const { data, isLoading, isError } = useWorkspace();
  const [view, setView] = useState<"table" | "cards">("table");
  const [localQuery, setLocalQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const query = (search || localQuery).trim().toLowerCase();
  const filtered = data.clients.filter((client) => {
    const matchesQuery =
      !query ||
      client.company.toLowerCase().includes(query) ||
      client.contact.toLowerCase().includes(query) ||
      client.email.toLowerCase().includes(query) ||
      client.segment.toLowerCase().includes(query);
    const matchesStage = stageFilter === "all" || client.stage === stageFilter;
    return matchesQuery && matchesStage;
  });

  const totalValue = filtered.reduce((sum, c) => sum + c.value, 0);

  return (
    <PageShell
      testId="page-clientes"
      title="Clientes"
      description="Base comercial completa com etapa, próxima ação, owner e valor estimado por conta."
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-export-clients"
            onClick={() =>
              downloadCsv(
                "flow-tech-clientes.csv",
                [
                  ["Empresa", "Contato", "E-mail", "Segmento", "Etapa", "Owner", "Saúde", "Próxima ação", "Valor (R$)"],
                  ...filtered.map((c) => [
                    c.company,
                    c.contact,
                    c.email,
                    c.segment,
                    stageLabels[c.stage] ?? c.stage,
                    c.owner,
                    c.health,
                    c.nextAction,
                    c.value,
                  ]),
                ]
              )
            }
          >
            <Download />
            Exportar CSV
          </Button>
        </>
      }
    >
      <SectionExplainer
        title="Como usar Clientes"
        description="Este é o cadastro mestre de contas. Organize quem está com quem, em qual etapa e qual o próximo passo."
        bullets={[
          "Filtre por etapa para isolar leads, diagnóstico, proposta, negociação ou fechado.",
          "Use o status de saúde (novo, quente, atenção, fechado) como sinal de prioridade.",
          "Próxima ação documenta o próximo passo combinado.",
          "Exporte CSV para reuniões comerciais e distúdo de targets.",
        ]}
      />
      <Card>
        <CardContent className="space-y-4 p-4 md:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2 md:flex-row md:items-center">
              <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-2">
                <Search className="size-4 text-muted-foreground" />
                <input
                  className="w-64 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  placeholder="Buscar por empresa, contato, segmento"
                  data-testid="input-clients-search"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                />
              </div>
              <Select value={stageFilter} onValueChange={setStageFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-stage-filter">
                  <SelectValue placeholder="Etapa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as etapas</SelectItem>
                  {Object.entries(stageLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <p className="text-xs text-muted-foreground" data-testid="text-clients-total">
                {filtered.length} clientes • {currency.format(totalValue)} em pipeline
              </p>
              <div className="flex items-center rounded-md border p-0.5">
                <Button
                  variant={view === "table" ? "secondary" : "ghost"}
                  size="icon"
                  className="size-8"
                  aria-label="Visualizar como tabela"
                  data-testid="button-view-table"
                  onClick={() => setView("table")}
                >
                  <ListIcon className="size-4" />
                </Button>
                <Button
                  variant={view === "cards" ? "secondary" : "ghost"}
                  size="icon"
                  className="size-8"
                  aria-label="Visualizar como cards"
                  data-testid="button-view-cards"
                  onClick={() => setView("cards")}
                >
                  <LayoutGrid className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Nenhum cliente encontrado para os filtros atuais.
            </p>
          ) : view === "table" ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Contato</TableHead>
                    <TableHead>Segmento</TableHead>
                    <TableHead>Etapa</TableHead>
                    <TableHead>Saúde</TableHead>
                    <TableHead>Próxima ação</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((client) => (
                    <TableRow key={client.id} data-testid={`row-client-${client.id}`}>
                      <TableCell className="font-medium">{client.company}</TableCell>
                      <TableCell>
                        <div className="text-sm">{client.contact}</div>
                        <div className="text-xs text-muted-foreground">{client.email}</div>
                      </TableCell>
                      <TableCell>{client.segment}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{stageLabels[client.stage] ?? client.stage}</Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={client.health} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{client.nextAction}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {currency.format(client.value)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((client) => (
                <article
                  key={client.id}
                  className="rounded-lg border border-card-border bg-card p-4"
                  data-testid={`card-client-detail-${client.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">{client.company}</h3>
                      <p className="truncate text-xs text-muted-foreground">{client.contact}</p>
                    </div>
                    <StatusBadge status={client.health} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{client.email}</p>
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <Badge variant="outline">{stageLabels[client.stage] ?? client.stage}</Badge>
                    <span className="text-muted-foreground">{client.segment}</span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">{client.nextAction}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Owner: {client.owner}</span>
                    <span className="text-sm font-semibold">{currency.format(client.value)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}

/* ----------------------- Pipeline ----------------------- */

function PipelinePage({ search }: { search: string }) {
  const { data, isLoading, isError } = useWorkspace();
  const { toast } = useToast();

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const filter = search.trim().toLowerCase();
  const stagesFiltered = data.stages.map((stage) => ({
    ...stage,
    clients: filter
      ? stage.clients.filter(
          (c) =>
            c.company.toLowerCase().includes(filter) ||
            c.contact.toLowerCase().includes(filter)
        )
      : stage.clients,
  }));

  const exportPipeline = () => {
    const rows: (string | number)[][] = [
      ["Etapa", "Empresa", "Contato", "Segmento", "Saúde", "Próxima ação", "Valor (R$)"],
    ];
    data.stages.forEach((stage) => {
      stage.clients.forEach((c) => {
        rows.push([stage.label, c.company, c.contact, c.segment, c.health, c.nextAction, c.value]);
      });
    });
    try {
      downloadCsv("flow-tech-pipeline.csv", rows);
      toast({
        title: "CSV exportado",
        description: "O arquivo do pipeline foi gerado.",
      });
    } catch {
      toast({
        title: "Falha ao exportar",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    }
  };

  return (
    <PageShell
      testId="page-pipeline"
      title="Pipeline comercial"
      description="Visualize as etapas de venda e o valor por fase. É onde você decide priorização e foco semanal."
      actions={
        <Button variant="outline" size="sm" data-testid="button-export-pipeline" onClick={exportPipeline}>
          <Download />
          Exportar CSV
        </Button>
      }
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Pipeline aberto"
          value={currency.format(data.metrics.openPipeline)}
          delta={`${data.clients.filter((c) => c.stage !== "won").length} oportunidades`}
          icon={CircleDollarSign}
        />
        <MetricCard
          title="Em negociação"
          value={data.stages.find((s) => s.stage === "negotiation")?.count.toString() ?? "0"}
          delta="Foco na semana"
          icon={KanbanSquare}
        />
        <MetricCard
          title="Fechados"
          value={data.stages.find((s) => s.stage === "won")?.count.toString() ?? "0"}
          delta="Conversão consolidada"
          icon={CheckCircle2}
        />
        <MetricCard
          title="Taxa de ganho"
          value={`${data.metrics.winRate}%`}
          delta="+6 pontos no trimestre"
          icon={Gauge}
        />
      </section>

      <SectionExplainer
        title="Como ler o Pipeline"
        description="Cada coluna representa uma etapa do ciclo comercial. O total mostra valor agregado em cada fase."
        bullets={[
          "Lead: contato qualificado, ainda sem diagnóstico.",
          "Diagnóstico: descoberta de dores e mapeamento.",
          "Proposta: documento enviado, aguardando devolutiva.",
          "Negociação: ajustes finais; foco em margem e prazo.",
          "Fechado: contas convertidas em projeto na esteira.",
        ]}
      />

      <Card>
        <CardContent className="p-4 md:p-5">
          <div className="max-w-full overflow-x-auto pb-2" data-testid="pipeline-kanban-full">
            <div className="flex min-w-max gap-3">
              {stagesFiltered.map((stage) => (
                <PipelineColumn key={stage.stage} stage={stage} />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}

/* ----------------------- Propostas ----------------------- */

function ProposalDetailSheet({
  proposal,
  open,
  onOpenChange,
  project,
}: {
  proposal: ProposalWithClient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
}) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const accepted = proposal ? isProposalAccepted(proposal.status) : false;

  const convert = useMutation({
    mutationFn: async () => {
      if (!proposal) throw new Error("missing");
      const res = await apiRequest("POST", `/api/proposals/${proposal.id}/convert`, {});
      return res.json() as Promise<Project>;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Projeto criado",
        description: `${created.name} foi adicionado à esteira de execução.`,
      });
      onOpenChange(false);
      setLocation(`/projetos/${created.id}`);
    },
    onError: () =>
      toast({
        title: "Não foi possível criar o projeto",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      }),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full max-w-xl flex-col overflow-y-auto sm:max-w-xl" data-testid="sheet-proposal-detail">
        {proposal && (
          <>
            <SheetHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <SheetTitle>{proposal.title}</SheetTitle>
                  <SheetDescription>
                    {proposal.client.company} • {proposal.client.contact}
                  </SheetDescription>
                </div>
                <StatusBadge status={proposal.status} />
              </div>
            </SheetHeader>
            <div className="mt-6 grid gap-4">
              <section className="grid grid-cols-3 gap-3">
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Valor</p>
                  <p className="mt-1 text-base font-semibold">{currency.format(proposal.amount)}</p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Margem</p>
                  <p className="mt-1 text-base font-semibold">{proposal.margin}%</p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Chance</p>
                  <p className="mt-1 text-base font-semibold">{proposal.probability}%</p>
                </div>
              </section>
              <section className="rounded-md border p-4">
                <h3 className="text-sm font-semibold">Cliente</h3>
                <div className="mt-2 grid gap-1 text-xs text-muted-foreground">
                  <span>Segmento: {proposal.client.segment}</span>
                  <span>Etapa: {stageLabels[proposal.client.stage] ?? proposal.client.stage}</span>
                  <span>Próxima ação: {proposal.client.nextAction}</span>
                  <span>E-mail: {proposal.client.email}</span>
                </div>
              </section>
              <section>
                <h3 className="text-sm font-semibold">Serviços</h3>
                <div className="mt-2 space-y-2">
                  {proposal.services.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Nenhum serviço cadastrado nesta proposta.</p>
                  ) : (
                    proposal.services.map((service) => (
                      <div
                        key={service.id}
                        className="rounded-md border p-3"
                        data-testid={`item-service-${service.id}`}
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">{service.name}</p>
                          <p className="text-sm font-semibold">{currency.format(service.price)}</p>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{service.description}</p>
                        <p className="mt-2 text-xs text-muted-foreground">Entrega: {service.deliveryDays} dias</p>
                      </div>
                    ))
                  )}
                </div>
              </section>
              <section className="grid gap-2 rounded-md bg-muted/50 p-4 text-xs text-muted-foreground">
                <span>Prazo: {proposal.dueDate}</span>
                <span>Atualizada: {proposal.updatedAt}</span>
              </section>
              {accepted && (
                <section className="flex flex-col gap-2 rounded-md border border-primary/30 bg-primary/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                    <Rocket className="size-4" /> Proposta aprovada
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {project
                      ? "O projeto já está em execução. Acompanhe a evolução em Projetos ou compartilhe o portal do cliente."
                      : "Converta esta proposta em projeto para iniciar o kickoff e habilitar o portal do cliente."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {project ? (
                      <>
                        <Button
                          size="sm"
                          data-testid={`button-detail-view-project-${proposal.id}`}
                          onClick={() => {
                            onOpenChange(false);
                            setLocation(`/projetos/${project.id}`);
                          }}
                        >
                          <Rocket /> Ver projeto
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          data-testid={`button-detail-portal-${proposal.id}`}
                          onClick={() => {
                            onOpenChange(false);
                            window.location.hash = `/portal-cliente/${project.portalToken}`;
                          }}
                        >
                          <Link2 /> Abrir portal do cliente
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        data-testid={`button-detail-create-project-${proposal.id}`}
                        disabled={convert.isPending}
                        onClick={() => convert.mutate()}
                      >
                        <Rocket />
                        {convert.isPending ? "Criando..." : "Abrir projeto"}
                      </Button>
                    )}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function PropostasPage({ search }: { search: string }) {
  const { data, isLoading, isError } = useWorkspace();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selected, setSelected] = useState<ProposalWithClient | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const projectsByProposalId = useMemo(() => {
    const map: Record<number, Project> = {};
    data?.projects.forEach((p) => {
      map[p.proposalId] = p;
    });
    return map;
  }, [data]);

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const query = search.trim().toLowerCase();
  const statuses = Array.from(new Set(data.proposals.map((p) => p.status)));
  const filtered = data.proposals.filter((p) => {
    const matchesQuery =
      !query ||
      p.title.toLowerCase().includes(query) ||
      p.client.company.toLowerCase().includes(query) ||
      p.status.toLowerCase().includes(query);
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const open = (proposal: ProposalWithClient) => {
    setSelected(proposal);
    setSheetOpen(true);
  };

  return (
    <PageShell
      testId="page-propostas"
      title="Propostas"
      description="Criação, envio, aceite e conversão em projeto. Cada proposta aprovada gera um projeto na esteira."
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-export-proposals"
            onClick={() =>
              downloadCsv(
                "flow-tech-propostas.csv",
                [
                  ["Título", "Cliente", "Status", "Valor (R$)", "Margem (%)", "Chance (%)", "Prazo", "Atualizada"],
                  ...filtered.map((p) => [
                    p.title,
                    p.client.company,
                    p.status,
                    p.amount,
                    p.margin,
                    p.probability,
                    p.dueDate,
                    p.updatedAt,
                  ]),
                ]
              )
            }
          >
            <Download />
            Exportar CSV
          </Button>
          <ProposalDialog clients={data.clients} />
        </>
      }
    >
      <SectionExplainer
        title="Como usar Propostas"
        description="Acompanhe o ciclo de cada proposta. Quando aprovada, converta em projeto para iniciar a entrega."
        bullets={[
          "Status típicos: rascunho, em revisão, negociação e aprovada.",
          "Margem e probabilidade ajudam a priorizar revisões.",
          "Em propostas aprovadas, use “Abrir projeto” para iniciar a esteira.",
          "Exporte CSV para revisões comerciais ou financeiras.",
        ]}
      />
      <Card>
        <CardContent className="space-y-4 p-4 md:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[200px]" data-testid="select-status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {statuses.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground" data-testid="text-proposals-total">
              {filtered.length} propostas • {currency.format(filtered.reduce((sum, p) => sum + p.amount, 0))}
            </p>
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Nenhuma proposta encontrada.
            </p>
          ) : (
            <div className="space-y-3">
              {filtered.map((proposal) => (
                <ProposalRow
                  key={proposal.id}
                  proposal={proposal}
                  projectsByProposalId={projectsByProposalId}
                  onOpen={open}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ProposalDetailSheet
        proposal={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        project={selected ? projectsByProposalId[selected.id] : undefined}
      />
    </PageShell>
  );
}

/* ----------------------- Automações ----------------------- */

function AutomationCard({ automation }: { automation: Automation }) {
  const { toast } = useToast();
  const isActive = automation.status === "ativa";

  const toggle = useMutation({
    mutationFn: async (next: boolean) => {
      const res = await apiRequest("PATCH", `/api/automations/${automation.id}`, {
        status: next ? "ativa" : "pausada",
      });
      return res.json();
    },
    onSuccess: (_, next) => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      toast({
        title: next ? "Automação ativada" : "Automação pausada",
        description: automation.name,
      });
    },
    onError: () => {
      toast({
        title: "Não foi possível atualizar",
        description: "Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const run = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/automations/${automation.id}/run`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      toast({
        title: "Automação executada",
        description: `${automation.name} foi disparada manualmente.`,
      });
    },
  });

  return (
    <article
      className="rounded-lg border border-card-border bg-card p-5"
      data-testid={`card-automation-detail-${automation.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{automation.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{automation.trigger}</p>
        </div>
        <StatusBadge status={automation.status} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-xs text-muted-foreground">
        <div>
          <p>Canal</p>
          <p className="mt-1 font-medium text-foreground">{automation.channel}</p>
        </div>
        <div>
          <p>Sucesso</p>
          <p className="mt-1 font-medium text-foreground">{automation.successRate}%</p>
        </div>
        <div>
          <p>Última execução</p>
          <p className="mt-1 font-medium text-foreground">{automation.lastRun}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <UiSwitch
            checked={isActive}
            onCheckedChange={(checked) => toggle.mutate(checked)}
            disabled={toggle.isPending}
            data-testid={`switch-automation-${automation.id}`}
            aria-label={isActive ? "Pausar automação" : "Ativar automação"}
          />
          <span className="text-xs text-muted-foreground">{isActive ? "Ativa" : "Pausada"}</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => run.mutate()}
          disabled={run.isPending}
          data-testid={`button-run-automation-${automation.id}`}
        >
          {isActive ? <Play /> : <Pause />}
          {run.isPending ? "Executando..." : "Executar agora"}
        </Button>
      </div>
    </article>
  );
}

function AutomacoesPage({ search }: { search: string }) {
  const { data, isLoading, isError } = useWorkspace();

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const query = search.trim().toLowerCase();
  const filtered = query
    ? data.automations.filter(
        (a) =>
          a.name.toLowerCase().includes(query) ||
          a.trigger.toLowerCase().includes(query) ||
          a.channel.toLowerCase().includes(query)
      )
    : data.automations;

  const automationActivities = data.activities.filter((a) => a.type === "automation");

  return (
    <PageShell
      testId="page-automacoes"
      title="Automações"
      description="Gatilhos internos de follow-up e atualização que mantêm propostas em movimento sem retrabalho manual."
    >
      <SectionExplainer
        title="Como funcionam as automações"
        description="Cada automação é disparada por um gatilho do CRM. Ative, pause ou execute manualmente conforme a necessidade."
        bullets={[
          "Follow-ups por e-mail após envio de proposta.",
          "Alertas de margem baixa direto no Slack.",
          "Checklists automáticos quando o status muda.",
          "Histórico de execuções e taxa de sucesso por gatilho.",
        ]}
      />
      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Automações ativas"
          value={data.automations.filter((a) => a.status === "ativa").length.toString()}
          delta={`${data.automations.length} configuradas`}
          icon={Workflow}
        />
        <MetricCard
          title="Follow-ups no mês"
          value={data.metrics.automatedFollowups.toString()}
          delta="86% de resposta registrada"
          icon={Bot}
        />
        <MetricCard
          title="Sucesso médio"
          value={`${Math.round(
            data.automations.reduce((sum, a) => sum + a.successRate, 0) /
              Math.max(data.automations.length, 1)
          )}%`}
          delta="Considerando todos os gatilhos"
          icon={CheckCircle2}
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,.8fr)]">
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Nenhuma automação encontrada.
            </p>
          ) : (
            filtered.map((automation) => (
              <AutomationCard key={automation.id} automation={automation} />
            ))
          )}
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Atividade recente</CardTitle>
            <CardDescription>Execuções e mudanças de estado.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {automationActivities.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma execução registrada ainda.</p>
            ) : (
              automationActivities.map((item) => (
                <div key={item.id} className="flex gap-3" data-testid={`item-automation-activity-${item.id}`}>
                  <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Bot className="size-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <span className="text-xs text-muted-foreground">{item.time}</span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.detail}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </PageShell>
  );
}

/* ----------------------- Projetos ----------------------- */

function healthBadgeClass(value: string) {
  const v = value.toLowerCase();
  if (v.includes("risco") || v.includes("atras")) {
    return "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-900";
  }
  if (v.includes("aten")) {
    return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900";
  }
  return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900";
}

function StageProgress({ currentStage }: { currentStage: string }) {
  const currentIdx = projectStages.findIndex((s) => s.stage === currentStage);
  return (
    <ol className="grid gap-2 md:grid-cols-6" data-testid="stage-progress">
      {projectStages.map((stage, idx) => {
        const completed = idx < currentIdx;
        const active = idx === currentIdx;
        return (
          <li
            key={stage.stage}
            className={`rounded-md border px-3 py-2 text-xs ${
              active
                ? "border-primary bg-primary/10 text-primary"
                : completed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-card-border bg-muted/40 text-muted-foreground"
            }`}
            data-testid={`stage-${stage.stage}`}
          >
            <p className="text-[10px] uppercase tracking-wide">Etapa {idx + 1}</p>
            <p className="mt-1 font-semibold">{stage.label}</p>
          </li>
        );
      })}
    </ol>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const [, setLocation] = useLocation();
  return (
    <article
      className="flex flex-col gap-3 rounded-lg border border-card-border bg-card p-4"
      data-testid={`card-project-${project.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{project.name}</p>
          <p className="truncate text-xs text-muted-foreground">{project.client.company}</p>
        </div>
        <Badge variant="outline" className={healthBadgeClass(project.health)}>
          {project.health}
        </Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
        <div>
          <p>Etapa atual</p>
          <p className="mt-1 font-medium text-foreground">
            {projectStageLabels[project.currentStage] ?? project.currentStage}
          </p>
        </div>
        <div>
          <p>Owner</p>
          <p className="mt-1 font-medium text-foreground">{project.owner}</p>
        </div>
        <div>
          <p>SLA</p>
          <p className="mt-1 font-medium text-foreground">{project.sla}</p>
        </div>
        <div>
          <p>Entrega</p>
          <p className="mt-1 font-medium text-foreground">{project.targetDate}</p>
        </div>
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Progresso</span>
          <span className="font-medium text-foreground">{project.progress}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          data-testid={`button-open-project-${project.id}`}
          onClick={() => setLocation(`/projetos/${project.id}`)}
        >
          Abrir projeto
          <ChevronRight />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid={`button-share-portal-${project.id}`}
          onClick={() => {
            window.location.hash = `/portal-cliente/${project.portalToken}`;
          }}
        >
          <Link2 />
          Portal do cliente
        </Button>
      </div>
    </article>
  );
}

function ProjetosPage({ search }: { search: string }) {
  const { data, isLoading, isError } = useWorkspace();

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const query = search.trim().toLowerCase();
  const filtered = query
    ? data.projects.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.client.company.toLowerCase().includes(query) ||
          p.owner.toLowerCase().includes(query) ||
          (projectStageLabels[p.currentStage] ?? "").toLowerCase().includes(query)
      )
    : data.projects;

  return (
    <PageShell
      testId="page-projetos"
      title="Projetos"
      description="Esteira de execução gerada a partir das propostas aprovadas."
    >
      <SectionExplainer
        title="Como usar Projetos"
        description="Cada projeto nasce de uma proposta aprovada. Acompanhe etapa, time, SLA e atualizações para o cliente."
        bullets={[
          "Etapa atual indica em que fase do ciclo de entrega o projeto está.",
          "O portal do cliente é público e mostra apenas atualizações marcadas como visíveis.",
          "Avance etapas e registre updates direto da página de detalhes.",
          "Notificações visíveis ao cliente são emitidas automaticamente a cada update.",
        ]}
      />
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Projetos ativos"
          value={data.metrics.activeProjects.toString()}
          delta={`${data.projects.length} no total`}
          icon={Rocket}
        />
        <MetricCard
          title="Em desenvolvimento"
          value={data.projects.filter((p) => p.currentStage === "development").length.toString()}
          delta="Entregas em sprint"
          icon={Workflow}
        />
        <MetricCard
          title="Em risco"
          value={data.projects
            .filter((p) => p.health.toLowerCase().includes("risco"))
            .length.toString()}
          delta="Requer atenção imediata"
          icon={Flag}
        />
        <MetricCard
          title="Concluídos"
          value={data.projects.filter((p) => p.status === "concluído").length.toString()}
          delta="Histórico de execução"
          icon={CheckCircle2}
        />
      </section>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum projeto encontrado. Aprove uma proposta e converta-a em projeto.
            </p>
          </CardContent>
        </Card>
      ) : (
        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </section>
      )}
    </PageShell>
  );
}

function useProjectDetails(id: number | null) {
  return useQuery<ProjectWithDetails>({
    queryKey: ["/api/projects", id],
    enabled: id !== null && Number.isFinite(id),
  });
}

const updateFormSchema = z.object({
  title: z.string().min(2, "Informe um título."),
  detail: z.string().min(2, "Adicione um detalhe da atualização."),
  visibility: z.enum(["cliente", "interno"]),
});

type UpdateFormValues = z.infer<typeof updateFormSchema>;

function ProjectUpdateDialog({ project }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const form = useForm<UpdateFormValues>({
    resolver: zodResolver(updateFormSchema),
    defaultValues: { title: "", detail: "", visibility: "cliente" },
  });

  const mutation = useMutation({
    mutationFn: async (values: UpdateFormValues) => {
      const res = await apiRequest("POST", `/api/projects/${project.id}/updates`, values);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      form.reset();
      setOpen(false);
      toast({ title: "Atualização registrada", description: project.name });
    },
    onError: () =>
      toast({
        title: "Não foi possível salvar",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" data-testid={`button-add-update-${project.id}`}>
          <Plus />
          Nova atualização
        </Button>
      </DialogTrigger>
      <DialogContent className="z-[60] max-w-lg bg-card text-card-foreground" data-testid="dialog-new-update">
        <DialogHeader>
          <DialogTitle>Registrar atualização</DialogTitle>
          <DialogDescription>
            Atualizações visíveis ao cliente disparam notificação no portal.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className="grid gap-4" onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input data-testid="input-update-title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="detail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Detalhe</FormLabel>
                  <FormControl>
                    <Textarea data-testid="textarea-update-detail" rows={4} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="visibility"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visibilidade</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-update-visibility">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="cliente">Visível ao cliente</SelectItem>
                      <SelectItem value="interno">Apenas equipe interna</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} data-testid="button-cancel-update">
                Cancelar
              </Button>
              <Button type="submit" disabled={mutation.isPending} data-testid="button-submit-update">
                {mutation.isPending ? "Salvando..." : "Registrar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ProjetoDetailPage({ id }: { id: number }) {
  const { data, isLoading, isError } = useProjectDetails(id);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const advance = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/projects/${id}/advance`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/workspace"] });
      toast({ title: "Etapa avançada", description: "O projeto seguiu para a próxima fase." });
    },
    onError: () =>
      toast({
        title: "Não foi possível avançar",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      }),
  });

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState />;

  const portalUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}#/portal-cliente/${data.portalToken}`
      : `#/portal-cliente/${data.portalToken}`;

  return (
    <PageShell
      testId={`page-projeto-${id}`}
      title={data.name}
      description={`${data.client.company} • ${data.client.contact}`}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-back-projetos"
            onClick={() => setLocation("/projetos")}
          >
            <ChevronRight className="rotate-180" />
            Voltar
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-open-portal"
            onClick={() => {
              window.location.hash = `/portal-cliente/${data.portalToken}`;
            }}
          >
            <ExternalLink />
            Abrir portal do cliente
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-copy-portal"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(portalUrl);
                toast({ title: "Link copiado", description: "Compartilhe com o cliente." });
              } catch {
                toast({
                  title: "Não foi possível copiar",
                  description: portalUrl,
                  variant: "destructive",
                });
              }
            }}
          >
            <Link2 />
            Copiar link
          </Button>
          <Button
            size="sm"
            data-testid="button-advance-stage"
            disabled={advance.isPending || data.currentStage === "launch"}
            onClick={() => advance.mutate()}
          >
            <Rocket />
            {advance.isPending ? "Avançando..." : "Avançar etapa"}
          </Button>
          <ProjectUpdateDialog project={data} />
        </>
      }
    >
      <SectionExplainer
        title="Como usar a tela do projeto"
        description="Aqui você acompanha o time, etapa, entregáveis e SLA. Cada atualização marcada como visível ao cliente vai para o portal público."
        bullets={[
          "Avançar etapa registra atualização e notifica o cliente automaticamente.",
          "Atualizações internas não aparecem no portal.",
          "O link do portal pode ser compartilhado sem login (demo pública).",
        ]}
      />
      <section className="grid gap-4 xl:grid-cols-[1.6fr_.8fr]">
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className={healthBadgeClass(data.health)}>
                Saúde: {data.health}
              </Badge>
              <StatusBadge status={data.status} />
              <span className="text-xs text-muted-foreground">
                Início {data.startDate} • Entrega {data.targetDate}
              </span>
              <span className="text-xs text-muted-foreground">SLA: {data.sla}</span>
            </div>
            <StageProgress currentStage={data.currentStage} />
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>Progresso geral</span>
                <span className="font-medium text-foreground">{data.progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${data.progress}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Time responsável</CardTitle>
            <CardDescription>Owner e squad alocados ao projeto.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Owner</p>
              <p className="mt-1 text-sm font-semibold">{data.owner}</p>
            </div>
            <ul className="space-y-2">
              {data.team.map((member) => (
                <li
                  key={member.name}
                  className="flex items-center justify-between rounded-md border p-3"
                  data-testid={`item-team-${member.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <Users className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.role}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.4fr_.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Linha do tempo</CardTitle>
            <CardDescription>Atualizações internas e cliente do projeto.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.updates.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma atualização registrada ainda.</p>
            ) : (
              data.updates.map((u) => (
                <article
                  key={u.id}
                  className="rounded-md border p-3"
                  data-testid={`item-update-${u.id}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{u.title}</span>
                    <Badge variant="outline" className="capitalize">
                      {projectStageLabels[u.stage] ?? u.stage}
                    </Badge>
                    <Badge variant="outline">
                      {u.visibility === "cliente" ? "visível ao cliente" : "interno"}
                    </Badge>
                    <span className="ml-auto text-xs text-muted-foreground">{u.createdAt}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{u.detail}</p>
                  <p className="mt-1 text-[10px] uppercase text-muted-foreground">por {u.author}</p>
                </article>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Entregáveis</CardTitle>
              <CardDescription>O que será produzido nesta esteira.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.deliverables.map((d) => (
                <div
                  key={d.name}
                  className="flex items-center justify-between rounded-md border p-3"
                  data-testid={`item-deliverable-${d.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <span className="text-sm">{d.name}</span>
                  <Badge variant="outline">{d.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Próximos marcos</CardTitle>
              <CardDescription>Datas-chave da execução.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.milestones.map((m) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between rounded-md border p-3"
                  data-testid={`item-milestone-${m.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className="flex items-center gap-2">
                    <CalendarClock
                      className={`size-4 ${m.completed ? "text-emerald-600" : "text-muted-foreground"}`}
                    />
                    <span className="text-sm">{m.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{m.dueDate}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notificações</CardTitle>
              <CardDescription>Histórico recente disparado para o cliente e equipe.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.notifications.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sem notificações ainda.</p>
              ) : (
                data.notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-md border p-3"
                    data-testid={`item-notification-${n.id}`}
                  >
                    <div className="flex items-center gap-2">
                      <Megaphone className="size-3.5 text-primary" />
                      <p className="text-sm font-medium">{n.title}</p>
                      <span className="ml-auto text-xs text-muted-foreground">{n.createdAt}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{n.detail}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </PageShell>
  );
}

function ProjetoDetailRoute({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) return <NotFound />;
  return <ProjetoDetailPage id={id} />;
}

/* ----------------------- Client Portal (public) ----------------------- */

function ClientPortalShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-background text-foreground">{children}</div>;
}

function PortalHeader({
  companyName,
  projectName,
  onShare,
}: {
  companyName: string;
  projectName: string;
  onShare: () => void;
}) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="flex items-center gap-3">
          <FlowLogo />
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Portal Flow Tech</p>
            <p className="text-sm font-semibold" data-testid="portal-project-name">
              {projectName}
            </p>
            <p className="text-xs text-muted-foreground">{companyName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" size="sm" data-testid="button-portal-share" onClick={onShare}>
            <Link2 />
            Compartilhar
          </Button>
        </div>
      </div>
    </header>
  );
}

function PortalCargaPage() {
  return (
    <ClientPortalShell>
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-lg">Portal do cliente</CardTitle>
            <CardDescription>Use o link enviado pela equipe Flow Tech para acessar.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Este é um portal demonstrativo. Cada projeto possui um link único no formato
              <code className="mx-1 rounded bg-muted px-1">/portal-cliente/&lt;token&gt;</code>.
            </p>
          </CardContent>
        </Card>
      </div>
    </ClientPortalShell>
  );
}

function PortalClientePage({ token }: { token: string }) {
  const { data, isLoading, isError } = useQuery<ClientPortalView>({
    queryKey: ["/api/client-portal", token],
  });
  const { toast } = useToast();
  const [readIds, setReadIds] = useState<Set<number>>(new Set());

  const markRead = useMutation({
    mutationFn: async () => {
      const res = await apiRequest(
        "POST",
        `/api/client-portal/${token}/read-notifications`,
        {}
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/client-portal", token] });
      toast({ title: "Notificações marcadas como lidas" });
    },
  });

  if (isLoading) {
    return (
      <ClientPortalShell>
        <LoadingState />
      </ClientPortalShell>
    );
  }

  if (isError || !data) {
    return (
      <ClientPortalShell>
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle className="text-lg">Portal indisponível</CardTitle>
              <CardDescription>O link informado não corresponde a um projeto ativo.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </ClientPortalShell>
    );
  }

  const { project, updates, notifications, stages } = data;
  const currentIdx = stages.findIndex((s) => s.stage === project.currentStage);
  const unreadCount = notifications.filter(
    (n) => !n.read && !readIds.has(n.id)
  ).length;

  const share = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copiado", description: "Encaminhe ao seu time." });
    } catch {
      toast({
        title: "Não foi possível copiar",
        description: url,
        variant: "destructive",
      });
    }
  };

  return (
    <ClientPortalShell>
      <PortalHeader
        companyName={project.client.company}
        projectName={project.name}
        onShare={share}
      />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-6" data-testid="page-portal-cliente">
        <SectionExplainer
          title="Bem-vindo ao seu portal"
          description="Este espaço reúne status, time, entregáveis e novidades do seu projeto. Atualizações chegam automaticamente conforme a equipe avança."
          bullets={[
            "Status do projeto e etapa atual sempre visíveis no topo.",
            "Linha do tempo com tudo o que foi entregue ou comunicado.",
            "Central de notificações por evento relevante.",
            "Equipe responsável e canais para acompanhamento.",
          ]}
        />

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Status</p>
              <p className="mt-1 text-base font-semibold" data-testid="portal-status">
                {project.status}
              </p>
              <Badge variant="outline" className={`mt-2 ${healthBadgeClass(project.health)}`}>
                Saúde: {project.health}
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Etapa atual</p>
              <p className="mt-1 text-base font-semibold" data-testid="portal-current-stage">
                {projectStageLabels[project.currentStage] ?? project.currentStage}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Etapa {currentIdx + 1} de {stages.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Entrega prevista</p>
              <p className="mt-1 text-base font-semibold" data-testid="portal-target-date">
                {project.targetDate}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                <Timer className="mr-1 inline size-3" /> SLA: {project.sla}
              </p>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Evolução do projeto</CardTitle>
            <CardDescription>Acompanhe em qual fase do ciclo de entrega estamos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <StageProgress currentStage={project.currentStage} />
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>Progresso</span>
                <span className="font-medium text-foreground">{project.progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <section className="grid gap-4 xl:grid-cols-[1.4fr_.9fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Linha do tempo</CardTitle>
              <CardDescription>Atualizações publicadas pela equipe.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {updates.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhuma atualização publicada ainda.</p>
              ) : (
                updates.map((u) => (
                  <article
                    key={u.id}
                    className="rounded-md border p-3"
                    data-testid={`portal-update-${u.id}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">
                        {projectStageLabels[u.stage] ?? u.stage}
                      </Badge>
                      <span className="text-sm font-semibold">{u.title}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{u.createdAt}</span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{u.detail}</p>
                    <p className="mt-1 text-[10px] uppercase text-muted-foreground">por {u.author}</p>
                  </article>
                ))
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Equipe responsável</CardTitle>
                <CardDescription>Quem está conduzindo a entrega.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Project lead</p>
                  <p className="mt-1 text-sm font-semibold" data-testid="portal-owner">
                    {project.owner}
                  </p>
                </div>
                {project.team.map((member) => (
                  <div
                    key={member.name}
                    className="flex items-center gap-2 rounded-md border p-3"
                    data-testid={`portal-team-${member.name.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <div className="flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <Users className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.role}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Entregáveis</CardTitle>
                <CardDescription>O que estamos produzindo neste ciclo.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {project.deliverables.map((d) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between rounded-md border p-3"
                    data-testid={`portal-deliverable-${d.name.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <span className="text-sm">{d.name}</span>
                    <Badge variant="outline">{d.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Próximos marcos</CardTitle>
                <CardDescription>Datas-chave previstas para o projeto.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {project.milestones.map((m) => (
                  <div
                    key={m.name}
                    className="flex items-center justify-between rounded-md border p-3"
                    data-testid={`portal-milestone-${m.name.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <div className="flex items-center gap-2">
                      <Target
                        className={`size-4 ${m.completed ? "text-emerald-600" : "text-muted-foreground"}`}
                      />
                      <span className="text-sm">{m.name}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{m.dueDate}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        <Card>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-lg">Central de notificações</CardTitle>
              <CardDescription>
                Avisos disparados a cada novo update do projeto.
                {unreadCount > 0 && (
                  <span className="ml-2 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {unreadCount} novas
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                data-testid="button-portal-mark-all-read"
                onClick={() => {
                  setReadIds(new Set(notifications.map((n) => n.id)));
                  markRead.mutate();
                }}
                disabled={notifications.length === 0 || markRead.isPending}
              >
                <CheckCircle2 />
                Marcar tudo como lido
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {notifications.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sem notificações no momento.</p>
            ) : (
              notifications.map((n) => {
                const isUnread = !n.read && !readIds.has(n.id);
                return (
                  <article
                    key={n.id}
                    className={`flex items-start gap-3 rounded-md border p-3 ${
                      isUnread ? "border-primary/40 bg-primary/5" : "bg-card"
                    }`}
                    data-testid={`portal-notification-${n.id}`}
                  >
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <Megaphone className="size-3.5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{n.title}</p>
                        {isUnread && (
                          <span className="text-[10px] font-medium uppercase text-primary">novo</span>
                        )}
                        <span className="ml-auto text-xs text-muted-foreground">{n.createdAt}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{n.detail}</p>
                    </div>
                  </article>
                );
              })
            )}
          </CardContent>
        </Card>

        <footer className="py-6 text-center text-xs text-muted-foreground">
          Portal demonstrativo Flow Tech • acesso por link, sem autenticação.
        </footer>
      </main>
    </ClientPortalShell>
  );
}

function PortalRoute({ params }: { params: { token: string } }) {
  return <PortalClientePage token={params.token} />;
}

/* ----------------------- Header popovers ----------------------- */

function NotificationsPopover() {
  const { data } = useWorkspace();
  const items = data?.activities.slice(0, 5) ?? [];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Notificações" data-testid="button-notifications">
          <Bell />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" data-testid="popover-notifications">
        <div className="border-b p-3">
          <p className="text-sm font-semibold">Notificações</p>
          <p className="text-xs text-muted-foreground">Eventos recentes do workspace.</p>
        </div>
        <div className="max-h-72 space-y-3 overflow-y-auto p-3">
          {items.length === 0 ? (
            <p className="text-xs text-muted-foreground">Sem notificações no momento.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-3">
                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  {item.type === "automation" ? (
                    <Bot className="size-3.5" />
                  ) : item.type === "client" ? (
                    <BriefcaseBusiness className="size-3.5" />
                  ) : (
                    <Activity className="size-3.5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                  <p className="mt-0.5 text-[10px] uppercase text-muted-foreground">{item.time}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SettingsPopover() {
  const { toast } = useToast();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Configurações" data-testid="button-settings">
          <Settings />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80" data-testid="popover-settings">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold">Workspace Flow Tech</p>
            <p className="text-xs text-muted-foreground">Preferências do CRM</p>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Notificações</p>
                <p className="text-xs text-muted-foreground">Alertas de propostas e automações.</p>
              </div>
              <UiSwitch defaultChecked aria-label="Notificações" data-testid="switch-settings-notifications" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Resumo diário</p>
                <p className="text-xs text-muted-foreground">E-mail às 8h com pipeline aberto.</p>
              </div>
              <UiSwitch defaultChecked aria-label="Resumo diário" data-testid="switch-settings-summary" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Modo compacto</p>
                <p className="text-xs text-muted-foreground">Reduz espaçamento das listas.</p>
              </div>
              <UiSwitch aria-label="Modo compacto" data-testid="switch-settings-compact" />
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full"
            data-testid="button-settings-save"
            onClick={() =>
              toast({
                title: "Preferências salvas",
                description: "As alterações serão aplicadas nesta sessão.",
              })
            }
          >
            Salvar preferências
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ----------------------- AppShell ----------------------- */

function AppShell() {
  const [search, setSearch] = useState("");
  const [location] = useLocation();

  // Reset search when navigating between pages.
  useEffect(() => {
    setSearch("");
  }, [location]);

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "18rem",
          "--sidebar-width-icon": "4rem",
        } as CSSProperties
      }
    >
      <div className="flex h-screen w-full overflow-hidden">
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <div className="hidden min-w-0 items-center gap-2 rounded-md border bg-card px-3 py-2 md:flex">
                <Search className="size-4 text-muted-foreground" />
                <input
                  className="w-72 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  placeholder="Buscar clientes, propostas ou automações"
                  data-testid="input-global-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Limpar busca"
                    data-testid="button-clear-search"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setSearch("")}
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NotificationsPopover />
              <ThemeToggle />
              <SettingsPopover />
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" role="main">
            <Switch>
              <Route path="/" component={() => <DashboardPage search={search} />} />
              <Route path="/clientes" component={() => <ClientesPage search={search} />} />
              <Route path="/pipeline" component={() => <PipelinePage search={search} />} />
              <Route path="/propostas" component={() => <PropostasPage search={search} />} />
              <Route path="/automacoes" component={() => <AutomacoesPage search={search} />} />
              <Route path="/projetos" component={() => <ProjetosPage search={search} />} />
              <Route path="/projetos/:id" component={ProjetoDetailRoute} />
              <Route component={NotFound} />
            </Switch>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router hook={useHashLocation}>
          <Switch>
            <Route path="/portal-cliente" component={PortalCargaPage} />
            <Route path="/portal-cliente/:token" component={PortalRoute} />
            <Route component={AppShell} />
          </Switch>
        </Router>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
