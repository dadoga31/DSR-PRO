import { useState } from 'react'
import {
  Building2,
  ChevronRight,
  Copy,
  FileText,
  FolderOpen,
  LogOut,
  Pencil,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react'
import { useLibraryStore } from '@/store/useLibraryStore'
import { useAuthStore } from '@/store/useAuthStore'
import { APP_NAME } from '@/lib/constants'
import type { Plan } from '@/types'

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })

export function Dashboard() {
  const clients = useLibraryStore((s) => s.clients)
  const projects = useLibraryStore((s) => s.projects)
  const plans = useLibraryStore((s) => s.plans)
  const lib = useLibraryStore()
  const userEmail = useAuthStore((s) => s.user?.email ?? '')

  const [clientId, setClientId] = useState<string | null>(null)
  const [projectId, setProjectId] = useState<string | null>(null)

  const clientProjects = projects.filter((p) => p.clientId === clientId)
  const projectPlans = plans.filter((p) => p.projectId === projectId)
  const selectedClient = clients.find((c) => c.id === clientId)
  const selectedProject = projects.find((p) => p.id === projectId)

  // ── Acciones ─────────────────────────────────────────
  const newClient = () => {
    const name = window.prompt('Nombre del cliente:')?.trim()
    if (name) {
      setClientId(lib.addClient(name))
      setProjectId(null)
    }
  }
  const newProject = () => {
    if (!clientId) return
    const name = window.prompt('Nombre del proyecto:')?.trim()
    if (name) setProjectId(lib.addProject(clientId, name))
  }
  const newPlan = () => {
    if (!projectId) return
    const name = window.prompt('Nombre del plano:', 'Planta baja')?.trim()
    if (name) lib.openPlan(lib.addPlan(projectId, name))
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-canvas text-zinc-200">
      {/* Cabecera */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-panel px-5">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent/15 ring-1 ring-accent/30">
          <Shield size={17} className="text-accent" />
        </div>
        <div className="leading-none">
          <div className="text-[15px] font-semibold tracking-tight text-zinc-100">{APP_NAME}</div>
          <div className="text-[11px] text-zinc-500">Gestor de Proyectos de Seguridad</div>
        </div>
        <div className="ml-4 hidden items-center gap-1 text-[11px] text-zinc-600 md:flex">
          <span>{clients.length} clientes</span>
          <span>·</span>
          <span>{projects.length} proyectos</span>
          <span>·</span>
          <span>{plans.length} planos</span>
        </div>

        <div className="flex-1" />

        {/* Usuario + cerrar sesión */}
        <div className="hidden text-right text-[11px] leading-tight sm:block">
          <div className="text-zinc-500">Sesión</div>
          <div className="max-w-[180px] truncate text-zinc-300">{userEmail}</div>
        </div>
        <button
          onClick={() => useAuthStore.getState().signOut()}
          title="Cerrar sesión"
          className="flex items-center gap-1.5 rounded-md border border-line bg-panelHi px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-600"
        >
          <LogOut size={15} /> Salir
        </button>
      </header>

      {/* Cuerpo: 3 columnas */}
      <div className="flex min-h-0 flex-1">
        {/* Clientes */}
        <Column title="Clientes" width="w-64" onAdd={newClient} addLabel="Nuevo cliente">
          {clients.length === 0 && <Empty text="Crea tu primer cliente para empezar." />}
          {clients.map((c) => {
            const n = projects.filter((p) => p.clientId === c.id).length
            return (
              <Row
                key={c.id}
                active={c.id === clientId}
                icon={<Building2 size={15} />}
                title={c.name}
                meta={`${n} proyecto${n === 1 ? '' : 's'}`}
                onClick={() => {
                  setClientId(c.id)
                  setProjectId(null)
                }}
                onRename={() => {
                  const name = window.prompt('Renombrar cliente:', c.name)?.trim()
                  if (name) lib.renameClient(c.id, name)
                }}
                onDelete={() => {
                  if (window.confirm(`¿Eliminar "${c.name}" y todos sus proyectos y planos?`)) {
                    lib.removeClient(c.id)
                    if (clientId === c.id) {
                      setClientId(null)
                      setProjectId(null)
                    }
                  }
                }}
              />
            )
          })}
        </Column>

        {/* Proyectos */}
        <Column
          title="Proyectos"
          width="w-72"
          onAdd={clientId ? newProject : undefined}
          addLabel="Nuevo proyecto"
        >
          {!clientId && <Empty text="Selecciona un cliente." />}
          {clientId && clientProjects.length === 0 && (
            <Empty text="Sin proyectos. Crea el primero." />
          )}
          {clientProjects.map((p) => {
            const n = plans.filter((pl) => pl.projectId === p.id).length
            return (
              <Row
                key={p.id}
                active={p.id === projectId}
                icon={<FolderOpen size={15} />}
                title={p.name}
                meta={`${n} plano${n === 1 ? '' : 's'}`}
                onClick={() => setProjectId(p.id)}
                onRename={() => {
                  const name = window.prompt('Renombrar proyecto:', p.name)?.trim()
                  if (name) lib.renameProject(p.id, name)
                }}
                onDelete={() => {
                  if (window.confirm(`¿Eliminar el proyecto "${p.name}" y sus planos?`)) {
                    lib.removeProject(p.id)
                    if (projectId === p.id) setProjectId(null)
                  }
                }}
              />
            )
          })}
        </Column>

        {/* Planos */}
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Planos</span>
              {selectedClient && selectedProject && (
                <span className="flex items-center gap-1 text-[11px] font-normal normal-case text-zinc-600">
                  <ChevronRight size={12} /> {selectedClient.name}
                  <ChevronRight size={12} /> {selectedProject.name}
                </span>
              )}
            </div>
            {projectId && (
              <button
                onClick={newPlan}
                className="flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-accent/90"
              >
                <Plus size={14} /> Nuevo plano
              </button>
            )}
          </div>

          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4">
            {!projectId && (
              <CenterHint
                icon={<FileText size={28} />}
                title="Selecciona un proyecto"
                text="Elige un cliente y un proyecto para ver y crear sus planos."
              />
            )}
            {projectId && projectPlans.length === 0 && (
              <CenterHint
                icon={<Plus size={28} />}
                title="Sin planos todavía"
                text='Pulsa "Nuevo plano" para empezar a diseñar.'
              />
            )}
            {projectId && projectPlans.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4">
                {projectPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    onOpen={() => lib.openPlan(plan.id)}
                    onRename={() => {
                      const name = window.prompt('Renombrar plano:', plan.name)?.trim()
                      if (name) lib.renamePlan(plan.id, name)
                    }}
                    onDuplicate={() => lib.duplicatePlan(plan.id)}
                    onDelete={() => {
                      if (window.confirm(`¿Eliminar el plano "${plan.name}"?`)) lib.removePlan(plan.id)
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

/* ── Subcomponentes ──────────────────────────────────────── */

function Column({
  title,
  width,
  onAdd,
  addLabel,
  children,
}: {
  title: string
  width: string
  onAdd?: () => void
  addLabel: string
  children: React.ReactNode
}) {
  return (
    <section className={`flex ${width} shrink-0 flex-col border-r border-line bg-panel`}>
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</h2>
        {onAdd && (
          <button
            onClick={onAdd}
            title={addLabel}
            className="grid h-6 w-6 place-items-center rounded text-zinc-400 hover:bg-panelHi hover:text-accent"
          >
            <Plus size={15} />
          </button>
        )}
      </div>
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-2">{children}</div>
    </section>
  )
}

function Row({
  active,
  icon,
  title,
  meta,
  onClick,
  onRename,
  onDelete,
}: {
  active: boolean
  icon: React.ReactNode
  title: string
  meta: string
  onClick: () => void
  onRename: () => void
  onDelete: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={`group flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 transition ${
        active ? 'bg-accent/15 ring-1 ring-accent/30' : 'hover:bg-panelHi'
      }`}
    >
      <span className={active ? 'text-accent' : 'text-zinc-500'}>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] text-zinc-100">{title}</div>
        <div className="text-[10px] text-zinc-500">{meta}</div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
        <IconBtn title="Renombrar" onClick={onRename}>
          <Pencil size={12} />
        </IconBtn>
        <IconBtn title="Eliminar" danger onClick={onDelete}>
          <Trash2 size={12} />
        </IconBtn>
      </div>
    </div>
  )
}

function PlanCard({
  plan,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
}: {
  plan: Plan
  onOpen: () => void
  onRename: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const devCount = plan.deviceCount ?? 0
  return (
    <div className="group overflow-hidden rounded-lg border border-line bg-panel transition hover:border-zinc-600">
      <button
        onClick={onOpen}
        className="block aspect-[4/3] w-full overflow-hidden bg-canvas"
        title="Abrir plano"
      >
        {plan.thumbnail ? (
          <img src={plan.thumbnail} alt={plan.name} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-zinc-700">
            <FileText size={30} />
          </div>
        )}
      </button>
      <div className="flex items-center gap-2 px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-zinc-100">{plan.name}</div>
          <div className="text-[10px] text-zinc-500">
            {devCount} disp. · {fmtDate(plan.updatedAt)}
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

function IconBtn({
  title,
  danger,
  onClick,
  children,
}: {
  title: string
  danger?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      title={title}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`grid h-6 w-6 place-items-center rounded ${
        danger
          ? 'text-zinc-500 hover:bg-red-500/15 hover:text-red-300'
          : 'text-zinc-500 hover:bg-panelHi hover:text-zinc-200'
      }`}
    >
      {children}
    </button>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="px-2 py-6 text-center text-[11px] text-zinc-600">{text}</div>
}

function CenterHint({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode
  title: string
  text: string
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-panel text-zinc-600 ring-1 ring-line">
        {icon}
      </div>
      <div className="text-sm font-medium text-zinc-300">{title}</div>
      <div className="mt-1 max-w-xs text-xs text-zinc-500">{text}</div>
    </div>
  )
}
