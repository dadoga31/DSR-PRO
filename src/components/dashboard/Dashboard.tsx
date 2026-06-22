import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Building2,
  ChevronRight,
  Copy,
  Cpu,
  FileText,
  FilePlus2,
  FolderOpen,
  FolderPlus,
  Layers,
  LogOut,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react'
import { useLibraryStore } from '@/store/useLibraryStore'
import { useAuthStore } from '@/store/useAuthStore'
import { APP_NAME } from '@/lib/constants'
import type { Plan } from '@/types'

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })

/* ── Avatares de color deterministas (a partir del nombre) ───────────────── */
const GRADIENTS: [string, string][] = [
  ['#6366f1', '#8b5cf6'],
  ['#3b82f6', '#06b6d4'],
  ['#10b981', '#14b8a6'],
  ['#f59e0b', '#f97316'],
  ['#ec4899', '#f43f5e'],
  ['#8b5cf6', '#d946ef'],
  ['#0ea5e9', '#4f8cff'],
  ['#14b8a6', '#22c55e'],
]
function hashIndex(str: string, mod: number) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h % mod
}
function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
function Avatar({ name, size = 36, rounded = 'rounded-xl' }: { name: string; size?: number; rounded?: string }) {
  const [c1, c2] = GRADIENTS[hashIndex(name, GRADIENTS.length)]
  return (
    <span
      className={`grid shrink-0 place-items-center ${rounded} font-semibold text-white shadow-sm`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        backgroundImage: `linear-gradient(135deg, ${c1}, ${c2})`,
      }}
    >
      {initials(name)}
    </span>
  )
}

/* ── Diálogos modales (sustituyen a window.prompt / confirm) ─────────────── */
type Dialog =
  | { kind: 'prompt'; title: string; label: string; value: string; placeholder?: string; confirmText: string; onConfirm: (v: string) => void }
  | { kind: 'confirm'; title: string; message: string; confirmText: string; onConfirm: () => void }

export function Dashboard() {
  const clients = useLibraryStore((s) => s.clients)
  const projects = useLibraryStore((s) => s.projects)
  const plans = useLibraryStore((s) => s.plans)
  const lib = useLibraryStore()
  const userEmail = useAuthStore((s) => s.user?.email ?? '')

  const [clientId, setClientId] = useState<string | null>(null)
  const [projectId, setProjectId] = useState<string | null>(null)
  const [clientQuery, setClientQuery] = useState('')
  const [planQuery, setPlanQuery] = useState('')
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const clientProjects = projects.filter((p) => p.clientId === clientId)
  const projectPlans = plans.filter((p) => p.projectId === projectId)
  const selectedClient = clients.find((c) => c.id === clientId)
  const selectedProject = projects.find((p) => p.id === projectId)

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase()
    return q ? clients.filter((c) => c.name.toLowerCase().includes(q)) : clients
  }, [clients, clientQuery])
  const filteredPlans = useMemo(() => {
    const q = planQuery.trim().toLowerCase()
    return q ? projectPlans.filter((p) => p.name.toLowerCase().includes(q)) : projectPlans
  }, [projectPlans, planQuery])

  const totalDevices = useMemo(
    () => plans.reduce((sum, p) => sum + (p.deviceCount ?? 0), 0),
    [plans],
  )

  // ── Acciones (vía diálogos) ──────────────────────────
  const newClient = () =>
    setDialog({
      kind: 'prompt',
      title: 'Nuevo cliente',
      label: 'Nombre del cliente',
      value: '',
      placeholder: 'p. ej. Centro Comercial Atlántico',
      confirmText: 'Crear cliente',
      onConfirm: (name) => {
        setClientId(lib.addClient(name))
        setProjectId(null)
      },
    })
  const newProject = () => {
    if (!clientId) return
    setDialog({
      kind: 'prompt',
      title: 'Nuevo proyecto',
      label: 'Nombre del proyecto',
      value: '',
      placeholder: 'p. ej. Instalación CCTV — Fase 1',
      confirmText: 'Crear proyecto',
      onConfirm: (name) => setProjectId(lib.addProject(clientId, name)),
    })
  }
  const newPlan = () => {
    if (!projectId) return
    setDialog({
      kind: 'prompt',
      title: 'Nuevo plano',
      label: 'Nombre del plano',
      value: 'Planta baja',
      placeholder: 'p. ej. Planta baja',
      confirmText: 'Crear y abrir',
      onConfirm: (name) => lib.openPlan(lib.addPlan(projectId, name)),
    })
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-canvas text-zinc-200">
      {/* ── Cabecera ── */}
      <header className="relative flex h-16 shrink-0 items-center gap-3 border-b border-line bg-panel/80 px-5 backdrop-blur">
        <div
          className="grid h-9 w-9 place-items-center rounded-xl shadow-sm ring-1 ring-white/10"
          style={{ backgroundImage: 'linear-gradient(135deg, #4f8cff, #8b5cf6)' }}
        >
          <Shield size={18} className="text-white" />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-zinc-50">{APP_NAME}</div>
          <div className="text-[11px] text-zinc-500">Gestor de proyectos de seguridad</div>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2.5 rounded-full border border-line bg-panelHi/70 py-1 pl-1 pr-3">
          <Avatar name={userEmail || 'Usuario'} size={28} rounded="rounded-full" />
          <div className="hidden text-left text-[11px] leading-tight sm:block">
            <div className="text-zinc-500">Sesión iniciada</div>
            <div className="max-w-[180px] truncate font-medium text-zinc-200">{userEmail}</div>
          </div>
        </div>
        <button
          onClick={() => useAuthStore.getState().signOut()}
          title="Cerrar sesión"
          className="flex items-center gap-1.5 rounded-lg border border-line bg-panelHi px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={15} /> <span className="hidden md:inline">Salir</span>
        </button>
      </header>

      {/* ── Cuerpo ── */}
      <div className="flex min-h-0 flex-1 flex-col gap-5 p-5">
        {/* Métricas */}
        <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={<Building2 size={18} />} tint="#4f8cff" label="Clientes" value={clients.length} />
          <StatCard icon={<FolderOpen size={18} />} tint="#8b5cf6" label="Proyectos" value={projects.length} />
          <StatCard icon={<Layers size={18} />} tint="#10b981" label="Planos" value={plans.length} />
          <StatCard icon={<Cpu size={18} />} tint="#f59e0b" label="Dispositivos" value={totalDevices} />
        </div>

        {/* Navegador de 3 paneles */}
        <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-line bg-panel shadow-panel">
          {/* Clientes */}
          <Pane width="w-[280px]">
            <PaneHeader title="Clientes" count={clients.length} onAdd={newClient} addLabel="Nuevo cliente">
              {clients.length > 3 && (
                <SearchInput value={clientQuery} onChange={setClientQuery} placeholder="Buscar cliente…" />
              )}
            </PaneHeader>
            <PaneBody>
              {clients.length === 0 ? (
                <EmptyMini
                  icon={<FolderPlus size={20} />}
                  text="Crea tu primer cliente"
                  action="Nuevo cliente"
                  onAction={newClient}
                />
              ) : filteredClients.length === 0 ? (
                <NoResults />
              ) : (
                filteredClients.map((c) => {
                  const n = projects.filter((p) => p.clientId === c.id).length
                  return (
                    <Row
                      key={c.id}
                      active={c.id === clientId}
                      avatar={<Avatar name={c.name} size={34} />}
                      title={c.name}
                      meta={`${n} proyecto${n === 1 ? '' : 's'}`}
                      onClick={() => {
                        setClientId(c.id)
                        setProjectId(null)
                        setPlanQuery('')
                      }}
                      onRename={() =>
                        setDialog({
                          kind: 'prompt',
                          title: 'Renombrar cliente',
                          label: 'Nombre del cliente',
                          value: c.name,
                          confirmText: 'Guardar',
                          onConfirm: (name) => lib.renameClient(c.id, name),
                        })
                      }
                      onDelete={() =>
                        setDialog({
                          kind: 'confirm',
                          title: 'Eliminar cliente',
                          message: `Se eliminará "${c.name}" junto con todos sus proyectos y planos. Esta acción no se puede deshacer.`,
                          confirmText: 'Eliminar',
                          onConfirm: () => {
                            lib.removeClient(c.id)
                            if (clientId === c.id) {
                              setClientId(null)
                              setProjectId(null)
                            }
                          },
                        })
                      }
                    />
                  )
                })
              )}
            </PaneBody>
          </Pane>

          {/* Proyectos */}
          <Pane width="w-[300px]">
            <PaneHeader
              title="Proyectos"
              count={clientId ? clientProjects.length : undefined}
              onAdd={clientId ? newProject : undefined}
              addLabel="Nuevo proyecto"
            />
            <PaneBody>
              {!clientId ? (
                <EmptyMini icon={<Building2 size={20} />} text="Selecciona un cliente" />
              ) : clientProjects.length === 0 ? (
                <EmptyMini
                  icon={<FolderPlus size={20} />}
                  text="Sin proyectos todavía"
                  action="Nuevo proyecto"
                  onAction={newProject}
                />
              ) : (
                clientProjects.map((p) => {
                  const n = plans.filter((pl) => pl.projectId === p.id).length
                  return (
                    <Row
                      key={p.id}
                      active={p.id === projectId}
                      avatar={<Avatar name={p.name} size={34} />}
                      title={p.name}
                      meta={`${n} plano${n === 1 ? '' : 's'}`}
                      onClick={() => {
                        setProjectId(p.id)
                        setPlanQuery('')
                      }}
                      onRename={() =>
                        setDialog({
                          kind: 'prompt',
                          title: 'Renombrar proyecto',
                          label: 'Nombre del proyecto',
                          value: p.name,
                          confirmText: 'Guardar',
                          onConfirm: (name) => lib.renameProject(p.id, name),
                        })
                      }
                      onDelete={() =>
                        setDialog({
                          kind: 'confirm',
                          title: 'Eliminar proyecto',
                          message: `Se eliminará "${p.name}" y todos sus planos. Esta acción no se puede deshacer.`,
                          confirmText: 'Eliminar',
                          onConfirm: () => {
                            lib.removeProject(p.id)
                            if (projectId === p.id) setProjectId(null)
                          },
                        })
                      }
                    />
                  )
                })
              )}
            </PaneBody>
          </Pane>

          {/* Planos */}
          <section className="flex min-w-0 flex-1 flex-col bg-canvas/40">
            <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Planos</span>
                {selectedClient && selectedProject && (
                  <span className="flex min-w-0 items-center gap-1 text-[11px] text-zinc-500">
                    <ChevronRight size={12} className="shrink-0" />
                    <span className="truncate">{selectedClient.name}</span>
                    <ChevronRight size={12} className="shrink-0" />
                    <span className="truncate text-zinc-400">{selectedProject.name}</span>
                  </span>
                )}
              </div>
              {projectId && projectPlans.length > 0 && (
                <SearchInput value={planQuery} onChange={setPlanQuery} placeholder="Buscar plano…" />
              )}
              {projectId && (
                <button
                  onClick={newPlan}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-accent/90"
                >
                  <Plus size={15} /> Nuevo plano
                </button>
              )}
            </div>

            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4">
              {!projectId ? (
                <CenterHint
                  icon={<FileText size={30} />}
                  title="Selecciona un proyecto"
                  text="Elige un cliente y un proyecto para ver y crear sus planos."
                />
              ) : projectPlans.length === 0 ? (
                <CenterHint
                  icon={<FilePlus2 size={30} />}
                  title="Sin planos todavía"
                  text="Crea tu primer plano para empezar a diseñar."
                  action="Nuevo plano"
                  onAction={newPlan}
                />
              ) : filteredPlans.length === 0 ? (
                <CenterHint icon={<Search size={28} />} title="Sin resultados" text={`Ningún plano coincide con "${planQuery}".`} />
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                  {filteredPlans.map((plan, i) => (
                    <PlanCard
                      key={plan.id}
                      plan={plan}
                      index={i}
                      onOpen={() => lib.openPlan(plan.id)}
                      onRename={() =>
                        setDialog({
                          kind: 'prompt',
                          title: 'Renombrar plano',
                          label: 'Nombre del plano',
                          value: plan.name,
                          confirmText: 'Guardar',
                          onConfirm: (name) => lib.renamePlan(plan.id, name),
                        })
                      }
                      onDuplicate={() => lib.duplicatePlan(plan.id)}
                      onDelete={() =>
                        setDialog({
                          kind: 'confirm',
                          title: 'Eliminar plano',
                          message: `Se eliminará el plano "${plan.name}". Esta acción no se puede deshacer.`,
                          confirmText: 'Eliminar',
                          onConfirm: () => lib.removePlan(plan.id),
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {dialog && <ModalDialog dialog={dialog} onClose={() => setDialog(null)} />}
    </div>
  )
}

/* ── Subcomponentes ──────────────────────────────────────── */

function StatCard({ icon, tint, label, value }: { icon: React.ReactNode; tint: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-gradient-to-b from-panelHi/60 to-panel px-4 py-3">
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg"
        style={{ backgroundColor: `${tint}1f`, color: tint }}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-xl font-semibold tabular-nums leading-none text-zinc-50">{value}</div>
        <div className="mt-1 truncate text-[11px] uppercase tracking-wider text-zinc-500">{label}</div>
      </div>
    </div>
  )
}

function Pane({ width, children }: { width: string; children: React.ReactNode }) {
  return <section className={`flex ${width} shrink-0 flex-col border-r border-line`}>{children}</section>
}

function PaneHeader({
  title,
  count,
  onAdd,
  addLabel,
  children,
}: {
  title: string
  count?: number
  onAdd?: () => void
  addLabel: string
  children?: React.ReactNode
}) {
  return (
    <div className="shrink-0 border-b border-line px-3 pt-3">
      <div className="flex h-7 items-center justify-between">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
          {title}
          {count !== undefined && (
            <span className="rounded-full bg-panelHi px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-400">
              {count}
            </span>
          )}
        </h2>
        {onAdd && (
          <button
            onClick={onAdd}
            title={addLabel}
            className="grid h-6 w-6 place-items-center rounded-md text-zinc-400 transition hover:bg-accent hover:text-white"
          >
            <Plus size={15} />
          </button>
        )}
      </div>
      <div className="pb-2.5 pt-1 empty:hidden">{children}</div>
    </div>
  )
}

function PaneBody({ children }: { children: React.ReactNode }) {
  return <div className="scrollbar-thin min-h-0 flex-1 space-y-1 overflow-y-auto p-2">{children}</div>
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-line bg-canvas/60 py-1.5 pl-8 pr-2 text-xs text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-accent/60"
      />
    </div>
  )
}

function Row({
  active,
  avatar,
  title,
  meta,
  onClick,
  onRename,
  onDelete,
}: {
  active: boolean
  avatar: React.ReactNode
  title: string
  meta: string
  onClick: () => void
  onRename: () => void
  onDelete: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={`group relative flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 transition ${
        active ? 'bg-accent/10 ring-1 ring-inset ring-accent/30' : 'hover:bg-panelHi'
      }`}
    >
      {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-accent" />}
      {avatar}
      <div className="min-w-0 flex-1">
        <div className={`truncate text-[13px] font-medium ${active ? 'text-zinc-50' : 'text-zinc-200'}`}>{title}</div>
        <div className="text-[11px] text-zinc-500">{meta}</div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
        <IconBtn title="Renombrar" onClick={onRename}>
          <Pencil size={13} />
        </IconBtn>
        <IconBtn title="Eliminar" danger onClick={onDelete}>
          <Trash2 size={13} />
        </IconBtn>
      </div>
      {!active && <ChevronRight size={14} className="shrink-0 text-zinc-600 transition group-hover:text-zinc-400" />}
    </div>
  )
}

function PlanCard({
  plan,
  index,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
}: {
  plan: Plan
  index: number
  onOpen: () => void
  onRename: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const devCount = plan.deviceCount ?? 0
  const [g1, g2] = GRADIENTS[hashIndex(plan.id, GRADIENTS.length)]
  return (
    <div
      className="group animate-card-in overflow-hidden rounded-xl border border-line bg-panel transition duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
      style={{ animationDelay: `${Math.min(index, 12) * 22}ms` }}
    >
      <button onClick={onOpen} className="block aspect-[4/3] w-full overflow-hidden bg-canvas" title="Abrir plano">
        {plan.thumbnail ? (
          <img
            src={plan.thumbnail}
            alt={plan.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="relative grid h-full w-full place-items-center" style={{ backgroundImage: `linear-gradient(135deg, ${g1}22, ${g2}22)` }}>
            <FileText size={30} className="text-zinc-600" />
            <span className="absolute inset-0 ring-1 ring-inset ring-white/5" />
          </div>
        )}
      </button>
      <div className="flex items-center gap-2 border-t border-line/70 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-zinc-100">{plan.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-zinc-500">
            <Cpu size={11} className="text-zinc-600" />
            <span className="tabular-nums">{devCount}</span>
            <span className="text-zinc-700">·</span>
            <span>{fmtDate(plan.updatedAt)}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
          <IconBtn title="Renombrar" onClick={onRename}>
            <Pencil size={13} />
          </IconBtn>
          <IconBtn title="Duplicar" onClick={onDuplicate}>
            <Copy size={13} />
          </IconBtn>
          <IconBtn title="Eliminar" danger onClick={onDelete}>
            <Trash2 size={13} />
          </IconBtn>
        </div>
      </div>
    </div>
  )
}

function IconBtn({ title, danger, onClick, children }: { title: string; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      title={title}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`grid h-7 w-7 place-items-center rounded-md transition ${
        danger
          ? 'text-zinc-500 hover:bg-red-500/15 hover:text-red-300'
          : 'text-zinc-500 hover:bg-panelHi hover:text-zinc-100'
      }`}
    >
      {children}
    </button>
  )
}

function EmptyMini({
  icon,
  text,
  action,
  onAction,
}: {
  icon: React.ReactNode
  text: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-panelHi text-zinc-500 ring-1 ring-line">{icon}</div>
      <div className="text-[12px] text-zinc-500">{text}</div>
      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-1 flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-[11px] font-medium text-accent transition hover:bg-accent/20"
        >
          <Plus size={13} /> {action}
        </button>
      )}
    </div>
  )
}

function NoResults() {
  return <div className="px-3 py-8 text-center text-[11px] text-zinc-600">Sin resultados.</div>
}

function CenterHint({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: React.ReactNode
  title: string
  text: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-panel text-zinc-600 ring-1 ring-line">{icon}</div>
      <div className="text-sm font-semibold text-zinc-200">{title}</div>
      <div className="mt-1 max-w-xs text-xs text-zinc-500">{text}</div>
      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-4 flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-accent/90"
        >
          <Plus size={15} /> {action}
        </button>
      )}
    </div>
  )
}

/* ── Modal ───────────────────────────────────────────────── */
function ModalDialog({ dialog, onClose }: { dialog: Dialog; onClose: () => void }) {
  const [value, setValue] = useState(dialog.kind === 'prompt' ? dialog.value : '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (dialog.kind === 'prompt') {
      const el = inputRef.current
      el?.focus()
      el?.select()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog, onClose])

  const confirm = () => {
    if (dialog.kind === 'prompt') {
      const v = value.trim()
      if (!v) return
      dialog.onConfirm(v)
    } else {
      dialog.onConfirm()
    }
    onClose()
  }

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="animate-panel-in w-full max-w-sm overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <h2 className="text-sm font-semibold text-zinc-50">{dialog.title}</h2>
          <button onClick={onClose} className="grid h-7 w-7 place-items-center rounded-md text-zinc-500 transition hover:bg-panelHi hover:text-zinc-200">
            <X size={15} />
          </button>
        </div>

        <div className="px-5 py-4">
          {dialog.kind === 'prompt' ? (
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">{dialog.label}</span>
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && confirm()}
                placeholder={dialog.placeholder}
                className="w-full rounded-lg border border-line bg-canvas/60 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-accent/60"
              />
            </label>
          ) : (
            <p className="text-[13px] leading-relaxed text-zinc-400">{dialog.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-line bg-panelHi/40 px-5 py-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-line bg-panel px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-600"
          >
            Cancelar
          </button>
          <button
            onClick={confirm}
            disabled={dialog.kind === 'prompt' && !value.trim()}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50 ${
              dialog.kind === 'confirm'
                ? 'bg-red-500 hover:bg-red-500/90'
                : 'bg-accent hover:bg-accent/90'
            }`}
          >
            {dialog.confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
