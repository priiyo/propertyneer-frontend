"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, Columns3, ListTodo, Lock, MessageSquarePlus, Phone, Rows3, UserPlus } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Lead, LeadStage } from "@/lib/types";
import { Badge, Button, Card, CardHeader, Drawer, Notice, Select, StatusPill, Table, Tabs, inputCls } from "@/components/ui";
import { bdtShort, cx, dateTime, num } from "@/lib/format";
import { personaById } from "@/lib/dashboards";
import type { DictKey } from "@/lib/i18n";
import { ExportButton } from "@/components/dashboards/shared";

export const STAGES: LeadStage[] = ["new", "contacted", "qualified", "visit", "negotiation", "won", "lost", "closed"];

/** B2B lead pipeline (FR-CRM-003..010). Organisation-scoped: users only ever see their own org's leads. */
export function CrmPipeline({ orgId }: { orgId: string }) {
  const { state, api, persona, lang, t, b } = useStore();
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [openId, setOpenId] = useState<string | null>(null);
  const [mineOnly, setMineOnly] = useState(false);
  const [drag, setDrag] = useState<string | null>(null);
  const org = state.orgs.find((o) => o.id === orgId);
  const isAdmin = persona.role === "AGENCY_ADMIN" || persona.role === "DEVELOPER_ADMIN" || persona.role === "PRODUCT_OWNER";
  const leads = useMemo(() => state.leads.filter((l) => l.orgId === orgId && (!mineOnly || l.assignee === persona.id)), [state.leads, orgId, mineOnly, persona.id]);
  const open = state.leads.find((l) => l.id === openId) ?? null;
  const members = org?.members.filter((m) => m.status === "active") ?? [];

  const exportRows: (string | number)[][] = [["Lead ID", "Enquiry ref", "Listing", "Name", "Stage", "Assignee", "Created (UTC)", "Source"], ...leads.map((l) => [l.id, l.enquiryRef, l.listingId, l.name, l.stage, l.assignee ?? "", l.createdAt, l.source])];

  return (
    <Card>
      <CardHeader
        title={b("Lead pipeline", "লিড পাইপলাইন")}
        subtitle={`${org?.name ?? orgId} · ${b("organisation-scoped", "প্রতিষ্ঠান-সীমিত")} · ${num(leads.length, lang)} ${b("leads", "লিড")}`}
        icon={<Columns3 className="h-4 w-4" />}
        action={
          <>
            <label className="flex items-center gap-2 text-xs text-ink-600">
              <input type="checkbox" className="accent-brand-600" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} /> {b("Assigned to me", "আমাকে দেওয়া")}
            </label>
            <Tabs
              value={view}
              onChange={setView}
              tabs={[
                { id: "kanban", label: <span className="flex items-center gap-1"><Columns3 className="h-3.5 w-3.5" /> Kanban</span> },
                { id: "table", label: <span className="flex items-center gap-1"><Rows3 className="h-3.5 w-3.5" /> {b("Table", "টেবিল")}</span> }
              ]}
            />
            <ExportButton report={`Leads ${orgId}`} rows={exportRows} allowedRoles={["AGENCY_ADMIN", "DEVELOPER_ADMIN"]} />
          </>
        }
      />
      {view === "kanban" ? (
        <div className="relative overflow-x-auto p-4 scrollbar-thin">
          <div className="flex min-w-max gap-3">
            {STAGES.map((s) => {
              const col = leads.filter((l) => l.stage === s);
              return (
                <div
                  key={s}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (drag) api.moveLead(drag, s);
                    setDrag(null);
                  }}
                  className={cx("w-64 shrink-0 rounded-[20px] border border-ink-100 bg-canvas/70 p-2.5", drag && "ring-2 ring-dashed ring-gold-300")}
                  aria-label={t(`stage.${s}` as DictKey)}
                >
                  <div className="mb-2 flex items-center justify-between px-1">
                    <StatusPill status={s} label={t(`stage.${s}` as DictKey)} />
                    <span className="text-xs font-semibold text-ink-500">{num(col.length, lang)}</span>
                  </div>
                  <ul className="space-y-2">
                    {col.map((l) => (
                      <li key={l.id} draggable onDragStart={() => setDrag(l.id)} onDragEnd={() => setDrag(null)} className="cursor-grab rounded-2xl border border-ink-100 bg-white p-3.5 shadow-card transition hover:border-gold-300 active:cursor-grabbing">
                        <button type="button" onClick={() => setOpenId(l.id)} className="block w-full text-left">
                          <span className="flex items-center gap-2.5">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-100 to-gold-200 text-[11px] font-bold text-gold-600" aria-hidden>{l.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-ink-900">{l.name}</span>
                              <span className="block truncate text-[11px] text-ink-500">
                                {l.listingId} · {l.intent}
                              </span>
                            </span>
                          </span>
                        </button>
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-ink-100 pt-2.5">
                          <span className="text-[11px] text-ink-500">{l.assignee ? personaById(l.assignee).name.split(" ")[0] : b("Unassigned", "অনির্ধারিত")}</span>
                          <label className="sr-only" htmlFor={`mv-${l.id}`}>
                            Move {l.id}
                          </label>
                          <select id={`mv-${l.id}`} value={l.stage} onChange={(e) => api.moveLead(l.id, e.target.value as LeadStage)} className="rounded-full border border-ink-200 bg-canvas px-2 py-0.5 text-[11px]">
                            {STAGES.map((x) => (
                              <option key={x} value={x}>
                                {t(`stage.${x}` as DictKey)}
                              </option>
                            ))}
                          </select>
                        </div>
                        {l.source === "nrb" && <Badge tone="violet" className="mt-2">NRB</Badge>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-ink-500">{b("Drag cards between stages, or use the stage selector on each card (keyboard accessible).", "কার্ড টেনে ধাপ বদলান, অথবা প্রতিটি কার্ডের সিলেক্টর ব্যবহার করুন।")}</p>
        </div>
      ) : (
        <Table
          head={[b("Lead", "লিড"), b("Contact", "যোগাযোগ"), b("Listing", "লিস্টিং"), b("Stage", "ধাপ"), b("Assignee", "দায়িত্বপ্রাপ্ত"), b("Created", "তৈরি"), ""]}
          rows={leads.map((l) => [
            <span key="i" className="font-mono text-[11px]">{l.id}<span className="block text-ink-400">{l.enquiryRef}</span></span>,
            <span key="c"><span className="font-medium text-ink-900">{l.name}</span><span className="block text-[11px] text-ink-500">{l.phone}</span></span>,
            l.listingId,
            <StatusPill key="s" status={l.stage} label={t(`stage.${l.stage}` as DictKey)} />,
            l.assignee ? personaById(l.assignee).name : <Badge key="u" tone="amber">{b("Unassigned", "অনির্ধারিত")}</Badge>,
            <span key="d" className="whitespace-nowrap text-xs">{dateTime(l.createdAt, lang)}</span>,
            <Button key="o" size="sm" variant="secondary" onClick={() => setOpenId(l.id)}>{t("common.view")}</Button>
          ])}
          empty={b("No leads in this organisation yet.", "এই প্রতিষ্ঠানে এখনও লিড নেই।")}
        />
      )}
      <LeadDrawer lead={open} onClose={() => setOpenId(null)} members={members.map((m) => ({ id: m.personaId ?? m.email, name: m.name }))} isAdmin={isAdmin} />
    </Card>
  );
}

function LeadDrawer({ lead, onClose, members, isAdmin }: { lead: Lead | null; onClose: () => void; members: { id: string; name: string }[]; isAdmin: boolean }) {
  const { api, lang, t, b, state } = useStore();
  const [note, setNote] = useState("");
  const [task, setTask] = useState("");
  const [due, setDue] = useState("");
  const [denied, setDenied] = useState(false);
  const listing = lead ? state.listings.find((l) => l.id === lead.listingId) : null;
  return (
    <Drawer open={!!lead} onClose={onClose} title={lead?.name ?? ""} subtitle={lead ? `${lead.id} · ${lead.enquiryRef}` : ""} width="max-w-xl">
      {lead && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-ink-50 p-3">
              <p className="text-xs text-ink-500">{b("Phone", "ফোন")}</p>
              <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1 font-medium text-brand-700"><Phone className="h-3.5 w-3.5" />{lead.phone}</a>
            </div>
            <div className="rounded-xl bg-ink-50 p-3">
              <p className="text-xs text-ink-500">{b("Listing", "লিস্টিং")}</p>
              <p className="truncate font-medium text-ink-900">{listing ? (lang === "bn" ? listing.titleBn : listing.title) : lead.listingId}</p>
            </div>
            <div className="rounded-xl bg-ink-50 p-3">
              <p className="text-xs text-ink-500">{b("Consent", "সম্মতি")}</p>
              <p className="text-xs">
                {b("Share", "শেয়ার")}: <b>{lead.consentShare ? "✓" : "✗"}</b> · {b("Marketing", "মার্কেটিং")}: <b>{lead.consentMarketing ? "✓" : "✗"}</b>
              </p>
            </div>
            <div className="rounded-xl bg-ink-50 p-3">
              <p className="text-xs text-ink-500">{b("Budget", "বাজেট")}</p>
              <p className="font-medium">{lead.budgetBdt ? bdtShort(lead.budgetBdt, lang) : "—"}</p>
            </div>
          </div>
          <blockquote className="rounded-xl border-l-4 border-brand-400 bg-brand-50/50 p-3 text-sm italic text-ink-700">“{lead.message}”</blockquote>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ld-stage" className="mb-1 block text-xs font-medium text-ink-600">{b("Stage", "ধাপ")}</label>
              <Select id="ld-stage" value={lead.stage} onChange={(e) => api.moveLead(lead.id, e.target.value as LeadStage)}>
                {STAGES.map((s) => <option key={s} value={s}>{t(`stage.${s}` as DictKey)}</option>)}
              </Select>
            </div>
            <div>
              <label htmlFor="ld-as" className="mb-1 flex items-center gap-1 text-xs font-medium text-ink-600">{b("Assign to team member", "টিম সদস্যকে দিন")} {!isAdmin && <Lock className="h-3 w-3" />}</label>
              <Select
                id="ld-as"
                value={lead.assignee ?? ""}
                onChange={(e) => {
                  const ok = api.assignLead(lead.id, e.target.value);
                  setDenied(!ok);
                }}
              >
                <option value="" disabled>{b("Choose…", "বাছুন…")}</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </Select>
            </div>
          </div>
          {denied && <Notice tone="danger">{b("Only the organisation admin can assign leads. Attempt logged.", "শুধু প্রতিষ্ঠানের অ্যাডমিন লিড বরাদ্দ করতে পারেন। প্রচেষ্টা লগ হয়েছে।")}</Notice>}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-900"><ListTodo className="h-4 w-4" /> {b("Tasks & follow-ups", "কাজ ও ফলো-আপ")}</p>
            <ul className="space-y-1.5">
              {lead.tasks.map((tk) => (
                <li key={tk.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="accent-brand-600" checked={tk.done} onChange={() => api.toggleLeadTask(lead.id, tk.id)} aria-label={tk.text} />
                  <span className={tk.done ? "text-ink-400 line-through" : "text-ink-800"}>{tk.text}</span>
                  <span className="ml-auto text-[11px] text-ink-500">{dateTime(tk.due, lang)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <input aria-label="Task" className={inputCls} placeholder={b("e.g. Send DCR copy", "যেমন ডিসিআর কপি পাঠান")} value={task} onChange={(e) => setTask(e.target.value)} />
              <input aria-label="Due" type="datetime-local" className={cx(inputCls, "w-52")} value={due} onChange={(e) => setDue(e.target.value)} />
              <Button
                variant="secondary"
                disabled={!task || !due}
                onClick={() => {
                  api.addLeadTask(lead.id, task, new Date(due + ":00+06:00").toISOString());
                  setTask("");
                  setDue("");
                }}
                aria-label="Add task"
              >
                <CalendarPlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-900"><MessageSquarePlus className="h-4 w-4" /> {b("Add note", "নোট যোগ করুন")}</p>
            <div className="flex gap-2">
              <textarea aria-label="Note" rows={2} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
              <Button
                disabled={note.trim().length < 2}
                onClick={() => {
                  api.addLeadNote(lead.id, note.trim());
                  setNote("");
                }}
              >
                {b("Save", "সংরক্ষণ")}
              </Button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-ink-900">{b("Activity history (append-only)", "কার্যক্রমের ইতিহাস (শুধু সংযোজন)")}</p>
            <ol className="relative space-y-3 border-l border-ink-200 pl-4">
              {[...lead.activity].reverse().map((a) => (
                <li key={a.id} className="text-sm">
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                  <p className="text-ink-800">{a.text}</p>
                  <p className="text-[11px] text-ink-500">
                    {dateTime(a.at, lang)} · {a.actor === "system" ? "System" : personaById(a.actor).name} · <code>{a.kind}</code>
                  </p>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-[11px] text-ink-500">{b("Entries cannot be edited or deleted (FR-CRM-007).", "এন্ট্রি সম্পাদনা বা মুছে ফেলা যায় না।")}</p>
          </div>
        </div>
      )}
    </Drawer>
  );
}

/** Organisation team management & invitations (FR-IAM-011/012, UAT-005). */
export function TeamPanel({ orgId }: { orgId: string }) {
  const { state, api, persona, b, lang } = useStore();
  const org = state.orgs.find((o) => o.id === orgId);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("AGENT");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const isAdmin = persona.role === "PRODUCT_OWNER" || ((persona.role === "AGENCY_ADMIN" || persona.role === "DEVELOPER_ADMIN") && persona.orgId === orgId);
  if (!org) return null;
  return (
    <Card>
      <CardHeader title={b("Team & roles", "টিম ও ভূমিকা")} subtitle={b("Admins manage roles only inside their organisation", "অ্যাডমিন শুধু নিজের প্রতিষ্ঠানে ভূমিকা দেন")} icon={<UserPlus className="h-4 w-4" />} />
      <Table
        dense
        head={[b("Member", "সদস্য"), b("Role", "ভূমিকা"), b("Status", "অবস্থা"), ""]}
        rows={org.members.map((m) => [
          <span key="n"><span className="font-medium text-ink-900">{m.name}</span><span className="block text-[11px] text-ink-500">{m.email}</span></span>,
          <Badge key="r">{m.role}</Badge>,
          <span key="s"><StatusPill status={m.status} />{m.invitedAt && m.status === "invited" && <span className="block text-[10px] text-ink-500">{b("expires", "মেয়াদ")} {dateTime(new Date(new Date(m.invitedAt).getTime() + 72 * 3600000).toISOString(), lang)}</span>}</span>,
          isAdmin ? (
            m.status === "invited" ? (
              <Button key="a" size="sm" variant="secondary" onClick={() => api.acceptInvite(orgId, m.email)}>{b("Simulate accept", "গ্রহণ সিমুলেট")}</Button>
            ) : m.status === "active" && m.personaId !== persona.id ? (
              <Button key="a" size="sm" variant="ghost" onClick={() => api.revokeMember(orgId, m.email)}>{b("Revoke", "প্রত্যাহার")}</Button>
            ) : (
              <span key="a" />
            )
          ) : (
            <span key="a" />
          )
        ])}
      />
      <div className="space-y-3 border-t border-ink-100 p-5">
        <p className="text-sm font-semibold text-ink-900">{b("Invite a member", "সদস্য আমন্ত্রণ")}</p>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_150px_auto]">
          <input aria-label="Name" className={inputCls} placeholder={b("Full name", "পূর্ণ নাম")} value={name} onChange={(e) => setName(e.target.value)} />
          <input aria-label="Email" className={inputCls} placeholder="name@company.com.bd" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="AGENT">AGENT</option>
            <option value="AGENCY_ADMIN">AGENCY_ADMIN</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          </Select>
          <Button
            disabled={!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)}
            onClick={() => {
              const r = api.inviteMember(orgId, name, email, role);
              setMsg({ ok: r.ok, text: r.ok ? b(`Invitation sent to ${email} — single-use link, expires in 72h.`, `${email}-এ আমন্ত্রণ পাঠানো হয়েছে — একবার ব্যবহারযোগ্য, ৭২ ঘণ্টায় মেয়াদ শেষ।`) : r.reason ?? "" });
              if (r.ok) {
                setName("");
                setEmail("");
              }
            }}
          >
            {b("Invite", "আমন্ত্রণ")}
          </Button>
        </div>
        {msg && <Notice tone={msg.ok ? "success" : "danger"}>{msg.text}</Notice>}
      </div>
    </Card>
  );
}
