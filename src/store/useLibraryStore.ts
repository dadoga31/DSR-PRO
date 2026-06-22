import { create } from 'zustand'
import { nanoid } from 'nanoid'
import {
  collection,
  deleteDoc,
  doc as docRef,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  type CollectionReference,
  type DocumentReference,
} from 'firebase/firestore'
import type { Client, Plan, PlanDoc, Project } from '@/types'
import { DEFAULT_GRID_METERS, DEFAULT_LAYERS, DEFAULT_PPM } from '@/lib/constants'
import { getEditorDoc, loadEditorDocument } from '@/store/useEditorStore'
import { getStage } from '@/lib/stageRegistry'
import { auth, db } from '@/lib/firebase'

function emptyDoc(projectName: string, planName: string): PlanDoc {
  return {
    devices: [],
    wires: [],
    layers: DEFAULT_LAYERS.map((l) => ({ ...l })),
    texts: [],
    shapes: [],
    background: null,
    titleBlock: { projectName, author: '', reference: planName, notes: '' },
    pixelsPerMeter: DEFAULT_PPM,
    gridMeters: DEFAULT_GRID_METERS,
  }
}

/* ── Helpers de Firestore (datos siempre bajo users/{uid}/…) ───────────────
 *  Modelo: los metadatos (ligeros) van en `plans`; el documento completo del
 *  plano (pesado, con la imagen de fondo) va aparte en `plandocs`, para que el
 *  listado del gestor no descargue las imágenes. */

/** uid del usuario actual, o null si no hay sesión. */
const uid = (): string | null => auth?.currentUser?.uid ?? null

/** ¿Hay backend disponible y sesión activa? */
const ready = (): boolean => Boolean(db && uid())

function col(name: string): CollectionReference {
  return collection(db!, 'users', uid()!, name)
}
function ref(name: string, id: string): DocumentReference {
  return docRef(db!, 'users', uid()!, name, id)
}

/** Lanza una escritura sin bloquear la UI (registra el error si lo hay). */
function fire(promise: Promise<unknown>, op: string) {
  promise.catch((e) => console.error(`[biblioteca] ${op}:`, e))
}

interface LibraryState {
  /** Carga inicial desde la nube completada. */
  _hydrated: boolean
  /** Cargando el documento de un plano que se está abriendo. */
  loadingPlan: boolean
  clients: Client[]
  projects: Project[]
  plans: Plan[]
  currentPlanId: string | null

  loadFromCloud: () => Promise<void>
  reset: () => void

  addClient: (name: string) => string
  renameClient: (id: string, name: string) => void
  removeClient: (id: string) => void

  addProject: (clientId: string, name: string) => string
  renameProject: (id: string, name: string) => void
  removeProject: (id: string) => void

  addPlan: (projectId: string, name: string) => string
  renamePlan: (id: string, name: string) => void
  removePlan: (id: string) => void
  duplicatePlan: (id: string) => void

  openPlan: (id: string) => Promise<void>
  saveCurrent: () => Promise<void>
  closePlan: () => Promise<void>
  getCurrentPlan: () => Plan | undefined
}

export const useLibraryStore = create<LibraryState>()((set, get) => ({
  _hydrated: false,
  loadingPlan: false,
  clients: [],
  projects: [],
  plans: [],
  currentPlanId: null,

  loadFromCloud: async () => {
    if (!ready()) return
    try {
      const [cs, ps, pls] = await Promise.all([
        getDocs(query(col('clients'), orderBy('createdAt'))),
        getDocs(query(col('projects'), orderBy('createdAt'))),
        getDocs(query(col('plans'), orderBy('updatedAt', 'desc'))),
      ])
      const clients: Client[] = cs.docs.map((d) => {
        const v = d.data()
        return { id: d.id, name: v.name, createdAt: v.createdAt ?? 0 }
      })
      const projects: Project[] = ps.docs.map((d) => {
        const v = d.data()
        return { id: d.id, clientId: v.clientId, name: v.name, createdAt: v.createdAt ?? 0 }
      })
      const plans: Plan[] = pls.docs.map((d) => {
        const v = d.data()
        return {
          id: d.id,
          projectId: v.projectId,
          name: v.name,
          thumbnail: v.thumbnail ?? undefined,
          deviceCount: v.deviceCount ?? 0,
          createdAt: v.createdAt ?? 0,
          updatedAt: v.updatedAt ?? 0,
        }
      })
      set({ clients, projects, plans, _hydrated: true })
    } catch (e) {
      console.error('[biblioteca] loadFromCloud:', e)
      set({ _hydrated: true }) // no bloquees la app aunque falle la lectura
    }
  },

  reset: () =>
    set({ clients: [], projects: [], plans: [], currentPlanId: null, _hydrated: false }),

  addClient: (name) => {
    const id = nanoid(8)
    const createdAt = Date.now()
    set((s) => ({ clients: [...s.clients, { id, name, createdAt }] }))
    if (ready()) fire(setDoc(ref('clients', id), { name, createdAt }), 'addClient')
    return id
  },
  renameClient: (id, name) => {
    set((s) => ({ clients: s.clients.map((c) => (c.id === id ? { ...c, name } : c)) }))
    if (ready()) fire(setDoc(ref('clients', id), { name }, { merge: true }), 'renameClient')
  },
  removeClient: (id) => {
    const { projects, plans } = get()
    const projIds = projects.filter((p) => p.clientId === id).map((p) => p.id)
    const planIds = plans.filter((pl) => projIds.includes(pl.projectId)).map((pl) => pl.id)
    set((s) => ({
      clients: s.clients.filter((c) => c.id !== id),
      projects: s.projects.filter((p) => p.clientId !== id),
      plans: s.plans.filter((pl) => !projIds.includes(pl.projectId)),
    }))
    // Firestore no tiene borrado en cascada: hay que eliminar los hijos a mano.
    if (ready()) {
      const dels = [
        deleteDoc(ref('clients', id)),
        ...projIds.map((pid) => deleteDoc(ref('projects', pid))),
        ...planIds.flatMap((plid) => [deleteDoc(ref('plans', plid)), deleteDoc(ref('plandocs', plid))]),
      ]
      fire(Promise.all(dels), 'removeClient')
    }
  },

  addProject: (clientId, name) => {
    const id = nanoid(8)
    const createdAt = Date.now()
    set((s) => ({ projects: [...s.projects, { id, clientId, name, createdAt }] }))
    if (ready()) fire(setDoc(ref('projects', id), { clientId, name, createdAt }), 'addProject')
    return id
  },
  renameProject: (id, name) => {
    set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, name } : p)) }))
    if (ready()) fire(setDoc(ref('projects', id), { name }, { merge: true }), 'renameProject')
  },
  removeProject: (id) => {
    const planIds = get().plans.filter((pl) => pl.projectId === id).map((pl) => pl.id)
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      plans: s.plans.filter((pl) => pl.projectId !== id),
    }))
    if (ready()) {
      const dels = [
        deleteDoc(ref('projects', id)),
        ...planIds.flatMap((plid) => [deleteDoc(ref('plans', plid)), deleteDoc(ref('plandocs', plid))]),
      ]
      fire(Promise.all(dels), 'removeProject')
    }
  },

  addPlan: (projectId, name) => {
    const id = nanoid(8)
    const project = get().projects.find((p) => p.id === projectId)
    const now = Date.now()
    const newDoc = emptyDoc(project?.name ?? 'Proyecto', name)
    set((s) => ({
      plans: [...s.plans, { id, projectId, name, createdAt: now, updatedAt: now, deviceCount: 0 }],
    }))
    if (ready()) {
      fire(
        setDoc(ref('plans', id), {
          projectId,
          name,
          createdAt: now,
          updatedAt: now,
          deviceCount: 0,
          thumbnail: null,
        }),
        'addPlan:meta',
      )
      fire(setDoc(ref('plandocs', id), { doc: newDoc }), 'addPlan:doc')
    }
    return id
  },
  renamePlan: (id, name) => {
    set((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, name } : p)) }))
    if (ready()) fire(setDoc(ref('plans', id), { name }, { merge: true }), 'renamePlan')
  },
  removePlan: (id) => {
    set((s) => ({ plans: s.plans.filter((p) => p.id !== id) }))
    if (ready()) fire(Promise.all([deleteDoc(ref('plans', id)), deleteDoc(ref('plandocs', id))]), 'removePlan')
  },
  duplicatePlan: async (id) => {
    const meta = get().plans.find((p) => p.id === id)
    if (!meta || !ready()) return
    const snap = await getDoc(ref('plandocs', id))
    const srcDoc = (snap.data()?.doc as PlanDoc) ?? emptyDoc(meta.name, meta.name)
    const newId = nanoid(8)
    const now = Date.now()
    const name = `${meta.name} (copia)`
    set((s) => ({
      plans: [
        ...s.plans,
        {
          id: newId,
          projectId: meta.projectId,
          name,
          createdAt: now,
          updatedAt: now,
          deviceCount: meta.deviceCount ?? 0,
          thumbnail: meta.thumbnail,
        },
      ],
    }))
    fire(
      setDoc(ref('plans', newId), {
        projectId: meta.projectId,
        name,
        createdAt: now,
        updatedAt: now,
        deviceCount: srcDoc.devices.length,
        thumbnail: meta.thumbnail ?? null,
      }),
      'duplicatePlan:meta',
    )
    fire(setDoc(ref('plandocs', newId), { doc: srcDoc }), 'duplicatePlan:doc')
  },

  openPlan: async (id) => {
    if (!ready()) return
    set({ loadingPlan: true })
    try {
      const snap = await getDoc(ref('plandocs', id))
      if (!snap.exists()) throw new Error('Documento del plano no encontrado.')
      loadEditorDocument(snap.data().doc as PlanDoc)
      set({ currentPlanId: id, loadingPlan: false })
    } catch (e) {
      console.error('[biblioteca] openPlan:', e)
      set({ loadingPlan: false })
    }
  },

  saveCurrent: async () => {
    const id = get().currentPlanId
    if (!id || !ready()) return
    const planDoc = getEditorDoc()
    let thumbnail: string | null = null
    try {
      thumbnail = getStage()?.toDataURL({ pixelRatio: 0.18 }) ?? null
    } catch {
      thumbnail = null
    }
    const now = Date.now()
    set((s) => ({
      plans: s.plans.map((p) =>
        p.id === id
          ? { ...p, updatedAt: now, deviceCount: planDoc.devices.length, thumbnail: thumbnail ?? p.thumbnail }
          : p,
      ),
    }))
    try {
      await Promise.all([
        setDoc(ref('plandocs', id), { doc: planDoc }),
        setDoc(
          ref('plans', id),
          { updatedAt: now, deviceCount: planDoc.devices.length, ...(thumbnail ? { thumbnail } : {}) },
          { merge: true },
        ),
      ])
    } catch (e) {
      console.error('[biblioteca] saveCurrent:', e)
    }
  },

  closePlan: async () => {
    await get().saveCurrent()
    set({ currentPlanId: null })
  },

  getCurrentPlan: () => get().plans.find((p) => p.id === get().currentPlanId),
}))
