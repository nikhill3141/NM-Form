"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { RouterOutputs } from "@repo/trpc/client";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Copy,
  Download,
  Eye,
  FileText,
  Leaf,
  Link2,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  QrCode,
  Search,
  Send,
  Trash2,
  UserRound,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { trpc } from "~/trpc/client";
import { GlassPanel } from "./ui-blocks";
import { getFormTheme } from "./themes";

const chartConfig = {
  responses: {
    label: "Responses",
    color: "#86efac",
  },
} satisfies ChartConfig;

const formsPageSize = 10;
const responsesPageSize = 5;

/* Shared class tokens so every panel speaks the same visual language */
const eyebrowCls =
  "text-[11px] font-medium tracking-wide text-emerald-700/70 dark:text-emerald-200/65";
const innerCls =
  "rounded-lg border border-emerald-900/10 bg-white/70 dark:border-white/10 dark:bg-white/[0.06]";
const mutedCls = "text-emerald-900/60 dark:text-emerald-50/60";
const scrollCls = "[scrollbar-width:thin]";
const primaryBtnCls = "bg-emerald-300 text-emerald-950 hover:bg-emerald-200";

function buildFormUrl(slug: string) {
  if (typeof window === "undefined") {
    return `/form/${slug}`;
  }

  return `${window.location.origin}/form/${slug}`;
}

function buildQrCodeUrl(slug: string) {
  const url = buildFormUrl(slug);
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&data=${encodeURIComponent(url)}`;
}

function escapeCsv(value: string | number | null | undefined) {
  const normalized = String(value ?? "");
  return `"${normalized.replace(/"/g, '""')}"`;
}

function getInitials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "NM"
  );
}

function getExpiryLabel(expiresAt?: string | null) {
  if (!expiresAt) return "No expiry set";

  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";

  const minutes = Math.ceil(diff / (1000 * 60));
  if (minutes < 60) return `Expires in ${minutes} min`;

  const hours = Math.ceil(minutes / 60);
  if (hours < 48) return `Expires in ${hours} hr`;

  const days = Math.ceil(hours / 24);
  return `Expires in ${days} days`;
}

function formatDate(value?: string | null) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function normalizeSearchText(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[-_/.,:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type DashboardTab = "overview" | "forms" | "responses" | "share";
type VisibilityTab = "unlisted" | "public";
type UserForm = RouterOutputs["form"]["getAllFormsByUserId"][number];

const navItems: {
  id: DashboardTab;
  label: string;
  hint: string;
  icon: typeof FileText;
}[] = [
  { id: "overview", label: "Overview", hint: "Your forms at a glance", icon: BarChart3 },
  { id: "forms", label: "Forms", hint: "Manage, publish and delete", icon: FileText },
  { id: "responses", label: "Responses", hint: "Analyze and export answers", icon: MessageSquare },
  { id: "share", label: "Share", hint: "Links and QR codes", icon: Link2 },
];

export function FunctionalDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const utils = trpc.useUtils();
  const me = trpc.auth.getLogedInUser.useQuery({}, { retry: false });
  const formsQuery = trpc.form.getAllFormsByUserId.useQuery(
    {},
    { enabled: Boolean(me.data), retry: false },
  );
  const forms = useMemo(
    () =>
      [...(formsQuery.data ?? [])].sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt).getTime() -
          new Date(a.updatedAt ?? a.createdAt).getTime(),
      ),
    [formsQuery.data],
  );
  const [activeFormId, setActiveFormId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [visibilityTab, setVisibilityTab] = useState<VisibilityTab>("unlisted");
  const [formsPage, setFormsPage] = useState(1);
  const [responsesPage, setResponsesPage] = useState(1);
  const [formPendingDelete, setFormPendingDelete] = useState<UserForm | null>(null);
  const [formsSearch, setFormsSearch] = useState("");
  const [responseFormSearch, setResponseFormSearch] = useState("");
  const [responsePickerOpen, setResponsePickerOpen] = useState(false);
  const [shareSearch, setShareSearch] = useState("");

  const activeForm = forms.find((form) => form.id === activeFormId) ?? forms[0];
  const publicForms = useMemo(() => forms.filter((form) => form.visibility === "public"), [forms]);
  const unlistedForms = useMemo(
    () => forms.filter((form) => form.visibility === "unlisted"),
    [forms],
  );
  const publishedUnlistedForms = useMemo(
    () =>
      forms.filter(
        (form) => form.visibility === "unlisted" && form.status === "published" && form.isPublished,
      ),
    [forms],
  );
  const recentForms = useMemo(() => forms.slice(0, 5), [forms]);
  const getSearchableFormText = (form: UserForm) => {
    const theme = getFormTheme(form.theme);
    const publishState = form.isPublished ? "published live" : "draft unpublished";

    return normalizeSearchText(
      [
        form.title,
        form.slug,
        form.description,
        form.status,
        form.visibility,
        publishState,
        theme.label,
        theme.description,
        `${form.responseCount} response responses`,
        getExpiryLabel(form.expiresAt),
        formatDate(form.expiresAt),
        formatDate(form.createdAt),
        formatDate(form.updatedAt),
      ].join(" "),
    );
  };
  const matchesSearch = (form: UserForm, search: string) => {
    const query = normalizeSearchText(search);
    if (!query) return true;

    const haystack = getSearchableFormText(form);
    return query.split(" ").every((token) => haystack.includes(token));
  };
  const listedForms = (visibilityTab === "public" ? publicForms : unlistedForms).filter((form) =>
    matchesSearch(form, formsSearch),
  );
  const allFormsSearchMatches = forms.filter((form) => matchesSearch(form, formsSearch)).length;
  const responsePickerForms = forms.filter((form) => matchesSearch(form, responseFormSearch));
  const filteredPublishedUnlistedForms = publishedUnlistedForms.filter((form) =>
    matchesSearch(form, shareSearch),
  );
  const totalFormPages = Math.max(1, Math.ceil(listedForms.length / formsPageSize));
  const paginatedForms = listedForms.slice(
    (formsPage - 1) * formsPageSize,
    formsPage * formsPageSize,
  );

  useEffect(() => {
    const queryFormId = searchParams.get("formId");
    if (queryFormId && forms.some((form) => form.id === queryFormId)) {
      setActiveFormId(queryFormId);
      return;
    }

    if (!activeFormId && forms[0]) {
      setActiveFormId(forms[0].id);
    }
  }, [activeFormId, forms, searchParams]);

  useEffect(() => {
    if (formsPage > totalFormPages) {
      setFormsPage(totalFormPages);
    }
  }, [formsPage, totalFormPages]);

  useEffect(() => {
    setFormsPage(1);
  }, [formsSearch]);

  useEffect(() => {
    setResponsesPage(1);
  }, [activeForm?.id]);

  const responsesQuery = trpc.response.getResponsesByFormId.useQuery(
    { formId: activeForm?.id ?? "" },
    { enabled: Boolean(me.data && activeForm?.id), retry: false },
  );
  const responseDetailsQuery = trpc.response.getResponseDetailsByFormId.useQuery(
    { formId: activeForm?.id ?? "" },
    { enabled: Boolean(me.data && activeForm?.id), retry: false },
  );

  const publishForm = trpc.form.editForm.useMutation();
  const deleteForm = trpc.form.deleteForm.useMutation();
  const createLink = trpc.formLink.createFormLink.useMutation();
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.auth.getLogedInUser.invalidate();
      toast.success("Logged out successfully.", {
        className: "nm-toast",
        description: "Your session has been closed.",
      });
      router.replace("/login");
    },
    onError: (error) => {
      toast.error("Could not log out.", {
        className: "nm-toast",
        description: error.message,
      });
    },
  });

  const responses = useMemo(() => responsesQuery.data ?? [], [responsesQuery.data]);
  const responseDetails = responseDetailsQuery.data;
  const responseTrend = useMemo(() => {
    const counts = new Map<string, number>();

    for (const response of responses) {
      const day = new Date(response.submittedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }

    return Array.from(counts.entries()).map(([day, total]) => ({
      day,
      responses: total,
    }));
  }, [responses]);

  const formBars = useMemo(
    () =>
      forms.slice(0, 8).map((form) => ({
        title: form.title.length > 12 ? `${form.title.slice(0, 12)}…` : form.title,
        responses: form.responseCount,
      })),
    [forms],
  );
  const responseRows = useMemo(() => {
    if (!responseDetails) return [];

    return responseDetails.responses.map((item) => {
      const answers = new Map(item.answers.map((answer) => [answer.fieldId, answer.value]));
      return {
        response: item.response,
        answers,
      };
    });
  }, [responseDetails]);
  const totalResponsePages = Math.max(1, Math.ceil(responseRows.length / responsesPageSize));
  const paginatedResponseRows = responseRows.slice(
    (responsesPage - 1) * responsesPageSize,
    responsesPage * responsesPageSize,
  );

  useEffect(() => {
    if (responsesPage > totalResponsePages) {
      setResponsesPage(totalResponsePages);
    }
  }, [responsesPage, totalResponsePages]);

  const totalResponses = forms.reduce((sum, form) => sum + form.responseCount, 0);
  const publishedCount = forms.filter((form) => form.isPublished).length;
  const stats: {
    label: string;
    value: number;
    hint: string;
    icon: typeof FileText;
    tab: DashboardTab;
  }[] = [
    {
      label: "Total forms",
      value: forms.length,
      hint: `${publicForms.length} public · ${unlistedForms.length} unlisted`,
      icon: FileText,
      tab: "forms",
    },
    {
      label: "Responses",
      value: totalResponses,
      hint: forms.length
        ? `${(totalResponses / forms.length).toFixed(1)} avg per form`
        : "No forms yet",
      icon: MessageSquare,
      tab: "responses",
    },
    {
      label: "Published",
      value: publishedCount,
      hint: `${forms.length - publishedCount} still in draft`,
      icon: Send,
      tab: "forms",
    },
    {
      label: "Unlisted links",
      value: publishedUnlistedForms.length,
      hint: "Ready to share",
      icon: Link2,
      tab: "share",
    },
  ];

  async function copyFormLink(form: UserForm) {
    try {
      if (form.visibility === "unlisted") {
        await createLink.mutateAsync({ formId: form.id });
      }

      await navigator.clipboard.writeText(buildFormUrl(form.slug));
      toast.success("Link copied.", {
        className: "nm-toast",
        description: `${form.title} is ready to share.`,
      });
    } catch (error) {
      toast.error("Could not copy link.", {
        className: "nm-toast",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  async function publishSelectedForm(form: UserForm) {
    try {
      const updated = await publishForm.mutateAsync({
        id: form.id,
        status: "published",
        isPublished: true,
      });
      setActiveFormId(updated.id);
      await utils.form.getAllFormsByUserId.invalidate();
      await utils.explore.explorePublicForms.invalidate();
      toast.success("Form published.", {
        className: "nm-toast",
        description: `${updated.title} is now live.`,
      });
    } catch (error) {
      toast.error("Could not publish form.", {
        className: "nm-toast",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  async function unpublishSelectedForm(form: UserForm) {
    try {
      const updated = await publishForm.mutateAsync({
        id: form.id,
        status: "draft",
        isPublished: false,
      });
      setActiveFormId(updated.id);
      await utils.form.getAllFormsByUserId.invalidate();
      await utils.explore.explorePublicForms.invalidate();
      toast.success("Form unpublished.", {
        className: "nm-toast",
        description: `${updated.title} is no longer accepting public responses.`,
      });
    } catch (error) {
      toast.error("Could not unpublish form.", {
        className: "nm-toast",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  async function deleteSelectedForm(form: UserForm) {
    try {
      await deleteForm.mutateAsync({ id: form.id });
      setActiveFormId("");
      await utils.form.getAllFormsByUserId.invalidate();
      toast.success("Form deleted.", {
        className: "nm-toast",
        description: `${form.title} was removed from your dashboard.`,
      });
    } catch (error) {
      toast.error("Could not delete form.", {
        className: "nm-toast",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  function exportCsv() {
    const details = responseDetailsQuery.data;
    if (!details || !activeForm) return;

    const headers = ["response_id", "submitted_at", ...details.fields.map((field) => field.label)];
    const rows = details.responses.map((item) => {
      const answers = new Map(item.answers.map((answer) => [answer.fieldId, answer.value]));
      return [
        item.response.id,
        item.response.submittedAt,
        ...details.fields.map((field) => answers.get(field.id) ?? ""),
      ];
    });
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeForm.slug}-responses.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported.", {
      className: "nm-toast",
      description: `${activeForm.title} responses were downloaded.`,
    });
  }

  /* ---------- Small reusable pieces ---------- */

  /* Panels carry no titles: the sidebar already says where you are. Only actions remain. */
  function renderPanelHeader(action?: React.ReactNode) {
    if (!action) return null;
    return <div className="flex shrink-0 items-center justify-end">{action}</div>;
  }

  function renderQrPopover(form: UserForm, withLabel = false) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            aria-label={`Show QR code for ${form.title}`}
            className={withLabel ? "nm-button-glass" : "nm-button-glass size-8"}
            size={withLabel ? "default" : "icon"}
            title="QR code"
            type="button"
            variant="outline"
          >
            <QrCode className="size-4" />
            {withLabel && "QR"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-72 border-emerald-900/10 bg-white/96 p-4 text-emerald-950 shadow-2xl dark:border-white/10 dark:bg-[#07140d]/96 dark:text-emerald-50"
        >
          <p className="font-semibold">Share QR code</p>
          <p className="mt-1 break-all text-xs text-emerald-900/56 dark:text-emerald-50/56">
            {buildFormUrl(form.slug)}
          </p>
          <object
            aria-label={`QR code for ${form.title}`}
            className="mx-auto mt-4 size-48 rounded-lg border border-emerald-900/10 bg-white p-2"
            data={buildQrCodeUrl(form.slug)}
            type="image/png"
          >
            <a className="text-sm text-emerald-700" href={buildQrCodeUrl(form.slug)}>
              Open QR code
            </a>
          </object>
        </PopoverContent>
      </Popover>
    );
  }

  function renderStatusPill(form: UserForm) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
          form.isPublished
            ? "border-emerald-500/30 bg-emerald-300/20 text-emerald-800 dark:text-emerald-100"
            : "border-emerald-900/10 bg-white/60 text-emerald-900/60 dark:border-white/10 dark:bg-white/[0.06] dark:text-emerald-50/60"
        }`}
      >
        <span
          className={`size-1.5 rounded-full ${form.isPublished ? "bg-emerald-500" : "bg-emerald-900/30 dark:bg-emerald-50/30"}`}
        />
        {form.isPublished ? "Live" : "Draft"}
      </span>
    );
  }

  /* Compact row used on the Overview "Recently updated" list */
  function renderRecentFormRow(form: UserForm) {
    const theme = getFormTheme(form.theme);
    const ThemeIcon = theme.icon;
    const isExpired = getExpiryLabel(form.expiresAt) === "Expired";

    return (
      <button
        className="group flex w-full items-center gap-3 rounded-lg border border-emerald-900/10 bg-white/70 px-3 py-2 text-left transition hover:border-emerald-500/40 hover:bg-white/90 dark:border-white/10 dark:bg-white/[0.06] dark:hover:border-emerald-300/35 dark:hover:bg-white/[0.09]"
        key={form.id}
        onClick={() => {
          setActiveFormId(form.id);
          setVisibilityTab(form.visibility);
          setActiveTab("forms");
        }}
        type="button"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-300/16 text-emerald-700 dark:text-emerald-200">
          <ThemeIcon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-emerald-950 dark:text-white">
            {form.title}
          </span>
          <span
            className={`block truncate text-xs ${isExpired ? "text-red-600 dark:text-red-200" : "text-emerald-900/55 dark:text-emerald-50/55"}`}
          >
            {form.responseCount} responses · {getExpiryLabel(form.expiresAt)}
          </span>
        </span>
        <span className="hidden sm:block">{renderStatusPill(form)}</span>
        <ChevronRight className="size-4 shrink-0 text-emerald-900/30 transition group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:text-emerald-50/30 dark:group-hover:text-emerald-200" />
      </button>
    );
  }

  const formsGridCols =
    "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.7fr)_minmax(0,0.6fr)_minmax(0,0.7fr)_minmax(0,0.9fr)_auto]";

  /* Full row used on the Forms tab: every action lives in one icon cluster */
  function renderFormRow(form: UserForm) {
    const theme = getFormTheme(form.theme);
    const isActive = activeForm?.id === form.id;
    const isExpired = getExpiryLabel(form.expiresAt) === "Expired";

    return (
      <div
        className={`grid grid-cols-2 items-center gap-x-3 gap-y-2 rounded-lg border p-3 transition ${formsGridCols} ${
          isActive
            ? "border-emerald-500/45 bg-emerald-300/16 dark:border-emerald-300/45 dark:bg-emerald-300/10"
            : "border-emerald-900/10 bg-white/70 dark:border-white/10 dark:bg-white/[0.06]"
        }`}
        key={form.id}
      >
        <button
          className="col-span-2 min-w-0 text-left lg:col-span-1"
          onClick={() => setActiveFormId(form.id)}
          type="button"
        >
          <p className="truncate text-sm font-semibold text-emerald-950 dark:text-white">
            {form.title}
          </p>
          <p className="truncate text-xs text-emerald-900/55 dark:text-emerald-50/55">
            {form.slug}
          </p>
        </button>
        <p className="truncate text-sm text-emerald-900/70 dark:text-emerald-50/70">
          {theme.label}
        </p>
        <div>{renderStatusPill(form)}</div>
        <p className="text-sm text-emerald-900/70 dark:text-emerald-50/70">
          {form.responseCount} responses
        </p>
        <div className="min-w-0">
          <p
            className={`truncate text-sm ${isExpired ? "text-red-600 dark:text-red-200" : "text-emerald-900/70 dark:text-emerald-50/70"}`}
          >
            {getExpiryLabel(form.expiresAt)}
          </p>
          <p className="truncate text-xs text-emerald-900/45 dark:text-emerald-50/45">
            {formatDate(form.expiresAt)}
          </p>
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-1.5 lg:col-span-1 lg:justify-end">
          <Button
            aria-label="Copy link"
            className="nm-button-glass size-8"
            onClick={() => void copyFormLink(form)}
            size="icon"
            title="Copy link"
            type="button"
            variant="outline"
          >
            <Copy className="size-4" />
          </Button>
          <Button
            aria-label="Open form"
            className="nm-button-glass size-8"
            asChild
            size="icon"
            title="Open form"
            variant="outline"
          >
            <Link href={`/form/${form.slug}`}>
              <Eye className="size-4" />
            </Link>
          </Button>
          <Button
            aria-label="Edit in builder"
            className="nm-button-glass size-8"
            asChild
            size="icon"
            title="Edit in builder"
            variant="outline"
          >
            <Link href={`/builder?formId=${form.id}`}>
              <Pencil className="size-4" />
            </Link>
          </Button>
          {renderQrPopover(form)}
          <span className="mx-1 hidden h-5 w-px bg-emerald-900/10 dark:bg-white/10 lg:block" />
          {form.isPublished ? (
            <Button
              aria-label="Unpublish"
              className="nm-button-glass size-8"
              disabled={publishForm.isPending}
              onClick={() => void unpublishSelectedForm(form)}
              size="icon"
              title="Unpublish"
              type="button"
              variant="outline"
            >
              <Send className="size-4" />
            </Button>
          ) : (
            <Button
              aria-label="Publish"
              className={`size-8 ${primaryBtnCls}`}
              disabled={publishForm.isPending}
              onClick={() => void publishSelectedForm(form)}
              size="icon"
              title="Publish"
              type="button"
            >
              <Send className="size-4" />
            </Button>
          )}
          <Button
            aria-label="Delete form"
            className="size-8 border-red-300/30 bg-red-500/10 text-red-700 hover:bg-red-500/15 dark:text-red-100"
            disabled={deleteForm.isPending}
            onClick={() => setFormPendingDelete(form)}
            size="icon"
            title="Delete form"
            type="button"
            variant="outline"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    );
  }

  function renderSearchInput(
    value: string,
    onChange: (next: string) => void,
    placeholder: string,
    className = "",
  ) {
    return (
      <div
        className={`flex min-w-0 items-center gap-2 rounded-lg border border-emerald-900/10 bg-white/72 px-3 dark:border-white/10 dark:bg-white/[0.06] ${className}`}
      >
        <Search className="size-4 shrink-0 text-emerald-700/60 dark:text-emerald-200/60" />
        <input
          className="min-h-10 min-w-0 flex-1 bg-transparent text-sm text-emerald-950 outline-none placeholder:text-emerald-900/42 dark:text-white dark:placeholder:text-emerald-50/42"
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          value={value}
        />
        {value && (
          <Button
            className="h-7 px-2 text-xs"
            onClick={() => onChange("")}
            type="button"
            variant="ghost"
          >
            Clear
          </Button>
        )}
      </div>
    );
  }

  function renderPager(
    page: number,
    totalPages: number,
    label: string,
    onChange: (updater: (page: number) => number) => void,
  ) {
    return (
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-emerald-900/10 pt-3 dark:border-white/10">
        <p className={`text-xs ${mutedCls}`}>{label}</p>
        <div className="flex gap-2">
          <Button
            className="nm-button-glass h-8"
            disabled={page <= 1}
            onClick={() => onChange((current) => Math.max(1, current - 1))}
            size="sm"
            variant="outline"
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>
          <Button
            className="nm-button-glass h-8"
            disabled={page >= totalPages}
            onClick={() => onChange((current) => Math.min(totalPages, current + 1))}
            size="sm"
            variant="outline"
          >
            Next
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    );
  }

  function renderUserMenu(variant: "sidebar" | "header") {
    if (!me.data) return null;
    const user = me.data;

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {variant === "sidebar" ? (
            <button
              className="flex w-full items-center gap-3 rounded-lg border border-emerald-900/10 bg-white/70 p-2 text-left transition hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/[0.06] md:justify-center xl:justify-start"
              type="button"
            >
              <Avatar className="size-9 shrink-0">
                <AvatarImage src={user.profileImageUrl ?? undefined} alt={user.fullName} />
                <AvatarFallback className="bg-emerald-300 text-xs font-semibold text-emerald-950">
                  {getInitials(user.fullName)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden min-w-0 flex-1 xl:block">
                <span className="block truncate text-sm font-semibold">{user.fullName}</span>
                <span className="block truncate text-xs text-emerald-900/55 dark:text-emerald-50/55">
                  {user.email}
                </span>
              </span>
              <ChevronsUpDown className="hidden size-4 shrink-0 opacity-50 xl:block" />
            </button>
          ) : (
            <button
              className="rounded-full border border-emerald-900/10 bg-white/70 p-0.5 transition hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/[0.08]"
              type="button"
            >
              <Avatar className="size-9">
                <AvatarImage src={user.profileImageUrl ?? undefined} alt={user.fullName} />
                <AvatarFallback className="bg-emerald-300 text-xs font-semibold text-emerald-950">
                  {getInitials(user.fullName)}
                </AvatarFallback>
              </Avatar>
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={variant === "sidebar" ? "start" : "end"}
          side={variant === "sidebar" ? "right" : "bottom"}
          className="w-72 border-emerald-900/10 bg-white/95 p-2 text-emerald-950 shadow-2xl shadow-emerald-950/10 backdrop-blur-xl dark:border-white/10 dark:bg-[#07140d]/95 dark:text-emerald-50"
        >
          <DropdownMenuLabel className="p-2">
            <div className="flex items-center gap-3">
              <Avatar className="size-10">
                <AvatarImage src={user.profileImageUrl ?? undefined} alt={user.fullName} />
                <AvatarFallback className="bg-emerald-300 font-semibold text-emerald-950">
                  {getInitials(user.fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.fullName}</p>
                <p className="flex items-center gap-1 truncate text-xs font-normal text-emerald-900/58 dark:text-emerald-50/58">
                  <Mail className="size-3 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </p>
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className="cursor-pointer gap-3 p-2.5">
            <Link href="/profile">
              <UserRound className="size-4 text-emerald-600 dark:text-emerald-200" />
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer gap-3 p-2.5 text-red-700 focus:bg-red-50 focus:text-red-800 dark:text-red-200 dark:focus:bg-red-500/12 dark:focus:text-red-100"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            {logout.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  /* ---------- Charts (shared between Overview and Responses) ---------- */

  const trendChart = (
    <ChartContainer className="aspect-auto h-full w-full" config={chartConfig}>
      <LineChart
        data={responseTrend.length ? responseTrend : [{ day: "No data", responses: 0 }]}
        margin={{ left: -16, right: 8, top: 8 }}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line dataKey="responses" stroke="var(--color-responses)" strokeWidth={3} type="monotone" />
      </LineChart>
    </ChartContainer>
  );

  const csvButton = (
    <Button
      className="nm-button-glass h-8 shrink-0"
      disabled={!responseDetails?.responses.length}
      onClick={exportCsv}
      size="sm"
      variant="outline"
    >
      <Download className="size-4" />
      CSV
    </Button>
  );

  /* ---------- Guards ---------- */

  if (me.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-emerald-200" />
      </div>
    );
  }

  if (!me.data) {
    return (
      <GlassPanel className="p-6">
        <p className="text-sm text-emerald-900/72 dark:text-emerald-50/72">
          Sign in to open your protected dashboard.
        </p>
      </GlassPanel>
    );
  }

  /* ---------- Layout ----------
     fixed inset-0  -> the dashboard owns the viewport, the page itself never scrolls.
     Mobile  : content on top (scrolls inside its own area), glass tab bar at the bottom (thumb reach).
     md      : slim icon-only glass sidebar on the left.
     xl      : full sidebar with labels, counts and user card.
  */
  return (
    <div className="fixed inset-0 flex flex-col-reverse gap-3 p-3 md:flex-row">
      {/* ===== Left glass navigation ===== */}
      <GlassPanel className="flex shrink-0 items-center md:w-[76px] md:flex-col md:items-stretch md:p-3 xl:w-64"> 
        <Link
          className="hidden items-center justify-center md:flex"
          href="/"
          aria-label="NM Forms home"
        >
          <span className="hidden h-24 w-full items-center justify-center xl:flex">
            <img
              src="/Forest_form_text_dark_mode-removebg-preview.png"
              alt="NM Forms"
              className="h-full w-full scale-[1.6] object-contain"
            />
          </span>
        </Link>

        <Button asChild className={`${primaryBtnCls} mt-4 hidden h-11 w-full md:inline-flex`}>
          <Link href="/builder?new=1" title="New form">
            <Plus className="size-5" />
            <span className="md:sr-only xl:not-sr-only">New form</span>
          </Link>
        </Button>

        <nav
          aria-label="Dashboard sections"
          className="flex flex-1 items-center justify-around gap-1 p-1.5 md:mt-4 md:flex-col md:items-stretch md:justify-start md:gap-1.5 md:p-0"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            const count =
              item.id === "forms"
                ? forms.length
                : item.id === "share"
                  ? publishedUnlistedForms.length
                  : null;

            return (
              <button
                aria-current={isActive ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium transition md:flex-none md:flex-row md:justify-center md:py-3 xl:justify-start xl:gap-3 xl:px-3 xl:text-sm ${
                  isActive
                    ? "bg-emerald-300/25 text-emerald-950 dark:bg-emerald-300/15 dark:text-emerald-100"
                    : "text-emerald-900/65 hover:bg-emerald-50 dark:text-emerald-50/65 dark:hover:bg-white/[0.06]"
                }`}
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={item.label}
                type="button"
              >
                {isActive && (
                  <span className="absolute -left-3 top-1/2 hidden h-6 w-1 -translate-y-1/2 rounded-r-full bg-emerald-500 md:block" />
                )}
                <Icon className="size-5 shrink-0" />
                <span className="md:sr-only xl:not-sr-only">{item.label}</span>
                {count !== null && (
                  <span className="ml-auto hidden rounded-full bg-emerald-900/8 px-2 py-0.5 text-[11px] xl:inline dark:bg-white/10">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block">{renderUserMenu("sidebar")}</div>
      </GlassPanel>

      {/* ===== Main column ===== */}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <header className="flex shrink-0 items-center justify-between gap-3 px-1 md:hidden">
          <Link className="flex h-12 min-w-0 items-center" href="/" aria-label="NM Forms home">
            <img
              src="/Forest_form_text_dark_mode-removebg-preview.png"
              alt="NM Forms"
              className="ml-3 h-full w-auto max-w-[160px] origin-left scale-150 object-contain"
            />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Button className={primaryBtnCls} asChild>
              <Link href="/builder?new=1">
                <Plus className="size-4" />
                New form
              </Link>
            </Button>
            {renderUserMenu("header")}
          </div>
        </header>

        {/* Mobile: this area scrolls. lg+: everything fits, only inner lists scroll. */}
        <div className={`min-h-0 flex-1 overflow-y-auto lg:overflow-hidden ${scrollCls}`}>
          {/* ===== OVERVIEW ===== */}
          {activeTab === "overview" && (
            <div className="grid gap-3 lg:h-full lg:grid-rows-[auto_minmax(0,1fr)]">
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <GlassPanel
                      className="transition hover:ring-1 hover:ring-emerald-400/40"
                      key={stat.label}
                    >
                      <button
                        className="group flex h-full w-full flex-col justify-between gap-5 rounded-xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:min-h-[140px] sm:p-5 xl:min-h-[156px] xl:p-6"
                        onClick={() => setActiveTab(stat.tab)}
                        type="button"
                      >
                        <span className="flex items-center justify-between">
                          <span className="flex size-11 items-center justify-center rounded-xl bg-emerald-300/20 text-emerald-600 sm:size-12 dark:text-emerald-200">
                            <Icon className="size-5 sm:size-6" />
                          </span>
                          <ChevronRight className="size-4 text-emerald-900/30 transition group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:text-emerald-50/30 dark:group-hover:text-emerald-200" />
                        </span>
                        <span className="block">
                          <span className="block text-4xl font-semibold leading-none tabular-nums xl:text-5xl">
                            {stat.value}
                          </span>
                          <span className="mt-2 block text-sm font-medium text-emerald-950 dark:text-white">
                            {stat.label}
                          </span>
                          <span className={`mt-0.5 block truncate text-xs ${mutedCls}`}>
                            {stat.hint}
                          </span>
                        </span>
                      </button>
                    </GlassPanel>
                  );
                })}
              </div>

              <div className="grid gap-3 lg:min-h-0 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                <GlassPanel className="flex flex-col gap-3 p-4 lg:min-h-0">
                  <div
                    className={`grid flex-1 content-start gap-2 lg:min-h-0 lg:overflow-y-auto ${scrollCls}`}
                  >
                    {recentForms.length ? (
                      recentForms.map((form) => renderRecentFormRow(form))
                    ) : (
                      <p className={`${innerCls} p-4 text-sm ${mutedCls}`}>
                        You have no forms yet. Create your first form to see it here.
                      </p>
                    )}
                  </div>
                  <Button
                    className="nm-button-glass w-full shrink-0"
                    onClick={() => setActiveTab("forms")}
                    variant="outline"
                  >
                    View all forms
                    <ChevronRight className="size-4" />
                  </Button>
                </GlassPanel>

                <GlassPanel className="flex flex-col gap-3 p-4 lg:min-h-0">
                  {renderPanelHeader(csvButton)}
                  <div className="h-56 lg:h-auto lg:min-h-0 lg:flex-1">{trendChart}</div>
                </GlassPanel>
              </div>
            </div>
          )}

          {/* ===== FORMS ===== */}
          {activeTab === "forms" && (
            <GlassPanel className="flex flex-col gap-3 p-4 lg:h-full lg:min-h-0">
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                {renderSearchInput(
                  formsSearch,
                  setFormsSearch,
                  "Search title, slug, status, theme, date or responses…",
                  "min-w-[220px] flex-1",
                )}
                <Tabs
                  value={visibilityTab}
                  onValueChange={(value) => {
                    setVisibilityTab(value as VisibilityTab);
                    setFormsPage(1);
                  }}
                >
                  <TabsList className="bg-emerald-50/70 dark:bg-white/[0.06]">
                    <TabsTrigger value="unlisted">Unlisted ({unlistedForms.length})</TabsTrigger>
                    <TabsTrigger value="public">Public ({publicForms.length})</TabsTrigger>
                  </TabsList>
                </Tabs>
                {formsQuery.isFetching && (
                  <Loader2 className="size-5 animate-spin text-emerald-500 dark:text-emerald-200" />
                )}
              </div>
              {formsSearch && (
                <p className={`shrink-0 text-xs ${mutedCls}`}>
                  Showing {listedForms.length} {visibilityTab} forms from {allFormsSearchMatches}{" "}
                  total matches.
                </p>
              )}

              <div
                className={`hidden shrink-0 gap-x-3 px-3 text-[11px] font-medium text-emerald-900/50 dark:text-emerald-50/50 lg:grid ${formsGridCols}`}
              >
                <span>Form</span>
                <span>Theme</span>
                <span>Status</span>
                <span>Responses</span>
                <span>Expiry</span>
                <span className="w-[260px] text-right">Actions</span>
              </div>

              <div
                className={`grid flex-1 content-start gap-2 lg:min-h-0 lg:overflow-y-auto ${scrollCls}`}
              >
                {paginatedForms.length ? (
                  paginatedForms.map((form) => renderFormRow(form))
                ) : (
                  <div className={`${innerCls} p-4 text-sm ${mutedCls}`}>
                    {formsSearch
                      ? `No ${visibilityTab} forms match your search.`
                      : `No ${visibilityTab} forms yet.`}
                  </div>
                )}
              </div>

              {renderPager(
                formsPage,
                totalFormPages,
                `Page ${formsPage} of ${totalFormPages} · ${listedForms.length} forms`,
                setFormsPage,
              )}
            </GlassPanel>
          )}

          {/* ===== RESPONSES ===== */}
          {activeTab === "responses" && (
            <div className="grid gap-3 lg:h-full lg:grid-rows-[auto_minmax(0,1fr)]">
              <GlassPanel className="flex flex-wrap items-center gap-3 p-3">
                <Popover open={responsePickerOpen} onOpenChange={setResponsePickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      className="nm-input h-auto min-h-11 w-full min-w-[220px] flex-1 justify-between bg-white/78 px-3 py-1.5 text-left font-normal text-emerald-950 hover:bg-white/90 sm:max-w-sm dark:bg-black/28 dark:text-white dark:hover:bg-black/34"
                      type="button"
                      variant="outline"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">
                          {activeForm?.title ?? "Choose a form"}
                        </span>
                        <span className="block truncate text-xs text-emerald-900/52 dark:text-emerald-50/52">
                          {activeForm
                            ? `${activeForm.visibility} · ${getFormTheme(activeForm.theme).label}`
                            : "Search by title, slug, status or theme"}
                        </span>
                      </span>
                      <ChevronsUpDown className="size-4 shrink-0 opacity-55" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    className="w-[min(92vw,520px)] border-emerald-900/10 bg-white/96 p-0 text-emerald-950 shadow-2xl shadow-emerald-950/12 backdrop-blur-xl dark:border-white/10 dark:bg-[#07140d]/96 dark:text-emerald-50"
                  >
                    <div className="border-b border-emerald-900/10 p-3 dark:border-white/10">
                      {renderSearchInput(
                        responseFormSearch,
                        setResponseFormSearch,
                        "Search forms…",
                      )}
                      <p className="mt-2 text-xs text-emerald-900/52 dark:text-emerald-50/52">
                        {responsePickerForms.length} of {forms.length} forms match
                      </p>
                    </div>
                    <div className={`max-h-72 overflow-y-auto p-2 ${scrollCls}`}>
                      {responsePickerForms.length ? (
                        responsePickerForms.map((form) => {
                          const theme = getFormTheme(form.theme);
                          const isSelected = activeForm?.id === form.id;

                          return (
                            <button
                              className={`grid w-full gap-0.5 rounded-lg px-3 py-2.5 text-left transition ${
                                isSelected
                                  ? "bg-emerald-300/20 text-emerald-950 dark:bg-emerald-300/14 dark:text-white"
                                  : "hover:bg-emerald-50 dark:hover:bg-white/[0.06]"
                              }`}
                              key={form.id}
                              onClick={() => {
                                setActiveFormId(form.id);
                                setResponseFormSearch("");
                                setResponsePickerOpen(false);
                              }}
                              type="button"
                            >
                              <span className="flex min-w-0 items-center justify-between gap-3">
                                <span className="truncate text-sm font-semibold">{form.title}</span>
                                {isSelected && (
                                  <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-200" />
                                )}
                              </span>
                              <span className="truncate text-xs text-emerald-900/56 dark:text-emerald-50/56">
                                {form.slug} · {theme.label} · {form.responseCount} responses
                              </span>
                            </button>
                          );
                        })
                      ) : (
                        <div className={`${innerCls} p-4 text-sm ${mutedCls}`}>
                          No matching forms. Try a title, slug, theme or status.
                        </div>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                {activeForm && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`${innerCls} px-3 py-1.5`}>
                      <b className="text-sm">{responses.length}</b> responses
                    </span>
                    <span className={`${innerCls} px-3 py-1.5`}>
                      <b className="text-sm">{responseDetails?.fields.length ?? 0}</b> fields
                    </span>
                    <span className={`${innerCls} px-3 py-1.5`}>
                      {getExpiryLabel(activeForm.expiresAt)}
                    </span>
                  </div>
                )}

                <Button
                  className={`ml-auto ${primaryBtnCls}`}
                  disabled={!responseDetails?.responses.length}
                  onClick={exportCsv}
                >
                  <Download className="size-4" />
                  Download CSV
                </Button>
              </GlassPanel>

              <div className="grid gap-3 lg:min-h-0 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                <div className="grid gap-3 lg:min-h-0 lg:grid-rows-2">
                  <GlassPanel className="flex flex-col gap-3 p-4 lg:min-h-0">
                    <div className="h-52 lg:h-auto lg:min-h-0 lg:flex-1">{trendChart}</div>
                  </GlassPanel>
                  <GlassPanel className="flex flex-col gap-3 p-4 lg:min-h-0">
                    <div className="h-52 lg:h-auto lg:min-h-0 lg:flex-1">
                      <ChartContainer className="aspect-auto h-full w-full" config={chartConfig}>
                        <BarChart
                          data={formBars.length ? formBars : [{ title: "No forms", responses: 0 }]}
                          margin={{ left: -16, right: 8, top: 8 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="title" tickLine={false} axisLine={false} />
                          <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar
                            dataKey="responses"
                            fill="var(--color-responses)"
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ChartContainer>
                    </div>
                  </GlassPanel>
                </div>

                <GlassPanel className="flex flex-col gap-3 p-4 lg:min-h-0">
                  {renderPanelHeader(
                    responseDetailsQuery.isFetching ? (
                      <Loader2 className="size-5 animate-spin text-emerald-500 dark:text-emerald-200" />
                    ) : undefined,
                  )}

                  {responseRows.length && responseDetails?.fields.length ? (
                    <>
                      <div
                        className={`grid flex-1 content-start gap-3 lg:min-h-0 lg:overflow-y-auto ${scrollCls}`}
                      >
                        {paginatedResponseRows.map((row, index) => (
                          <article className={`${innerCls} p-3`} key={row.response.id}>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/10 pb-2 dark:border-white/10">
                              <p className="text-sm font-semibold text-emerald-950 dark:text-white">
                                Response {(responsesPage - 1) * responsesPageSize + index + 1}
                              </p>
                              <p className="text-xs text-emerald-900/55 dark:text-emerald-50/55">
                                {new Date(row.response.submittedAt).toLocaleString()}
                              </p>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {responseDetails.fields.map((field) => (
                                <div
                                  className="min-w-0 rounded-lg border border-emerald-900/10 bg-emerald-50/70 p-2.5 dark:border-white/10 dark:bg-black/20"
                                  key={field.id}
                                >
                                  <p className="truncate text-[11px] font-semibold text-emerald-800/62 dark:text-emerald-100/62">
                                    {field.label}
                                  </p>
                                  <p className="mt-1 max-h-16 overflow-y-auto break-words text-sm leading-5 text-emerald-950 dark:text-white">
                                    {row.answers.get(field.id) || "Skipped"}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </article>
                        ))}
                      </div>
                      {renderPager(
                        responsesPage,
                        totalResponsePages,
                        `Page ${responsesPage} of ${totalResponsePages} · ${responseRows.length} responses`,
                        setResponsesPage,
                      )}
                    </>
                  ) : (
                    <div className={`${innerCls} p-4 text-sm ${mutedCls}`}>
                      No responses for this form yet. Once people submit, their answers appear here
                      and in the CSV export.
                    </div>
                  )}
                </GlassPanel>
              </div>
            </div>
          )}

          {/* ===== SHARE ===== */}
          {activeTab === "share" && (
            <GlassPanel className="flex flex-col gap-3 p-4 lg:h-full lg:min-h-0">
              {renderSearchInput(
                shareSearch,
                setShareSearch,
                "Search published unlisted links…",
                "shrink-0",
              )}

              <div
                className={`grid flex-1 content-start gap-2 lg:min-h-0 lg:overflow-y-auto ${scrollCls}`}
              >
                {filteredPublishedUnlistedForms.length ? (
                  filteredPublishedUnlistedForms.map((form) => (
                    <div
                      className={`${innerCls} grid gap-3 p-3 md:grid-cols-[1fr_auto] md:items-center`}
                      key={form.id}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-emerald-950 dark:text-white">
                            {form.title}
                          </p>
                          <span className="rounded-full border border-emerald-900/10 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-900/62 dark:border-white/10 dark:bg-black/20 dark:text-emerald-50/62">
                            {getExpiryLabel(form.expiresAt)}
                          </span>
                        </div>
                        <p className="mt-1 break-all text-xs text-emerald-900/68 dark:text-emerald-50/68">
                          {buildFormUrl(form.slug)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 md:justify-end">
                        <Button
                          className="nm-button-glass"
                          onClick={() => void copyFormLink(form)}
                          variant="outline"
                        >
                          <Copy className="size-4" />
                          Copy
                        </Button>
                        {renderQrPopover(form, true)}
                        <Button className={primaryBtnCls} asChild>
                          <Link href={`/form/${form.slug}`}>
                            <Eye className="size-4" />
                            Open form
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={`${innerCls} p-4 text-sm ${mutedCls}`}>
                    {shareSearch
                      ? "No published unlisted links match your search."
                      : "Publish an unlisted form to see its share link here."}
                  </div>
                )}
              </div>
            </GlassPanel>
          )}
        </div>
      </main>

      <AlertDialog
        open={Boolean(formPendingDelete)}
        onOpenChange={(open) => {
          if (!open) setFormPendingDelete(null);
        }}
      >
        <AlertDialogContent className="border-emerald-900/10 bg-white text-emerald-950 dark:border-white/10 dark:bg-[#07140d] dark:text-emerald-50">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this form?</AlertDialogTitle>
            <AlertDialogDescription className="text-emerald-900/62 dark:text-emerald-50/62">
              {formPendingDelete
                ? `"${formPendingDelete.title}" will be removed from your dashboard. This action cannot be undone from here.`
                : "This form will be removed from your dashboard."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="nm-button-glass">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              disabled={deleteForm.isPending}
              onClick={() => {
                if (formPendingDelete) {
                  void deleteSelectedForm(formPendingDelete);
                }
                setFormPendingDelete(null);
              }}
            >
              {deleteForm.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              Delete form
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
