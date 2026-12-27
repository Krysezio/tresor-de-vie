import type { GameConfig } from '../engine';
import { connectRelay, newRoomCode, type Relay, type Status } from './relay';
import { createRoom, reduce, type Action, type Room } from './room';
import { familyCode } from '../ui/family';

/** Distribue une action sans son appareil (il est ajouté par le contrôleur). */
type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;
export type Act = DistributiveOmit<Action, 'device'>;

const DEVICE = 'tdv-appareil';
const HOST = 'tdv-hote';
const GUEST = 'tdv-invite';

const store = {
  get<T>(k: string): T | null { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein ou indisponible */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* idem */ } },
};

export function deviceId(): string {
  let id = store.get<string>(DEVICE);
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join(''); store.set(DEVICE, id); }
  return id;
}

/** Brokers forcés par l'adresse (?broker=ws://…) : pour les tests. */
function brokersFromUrl(): string[] | undefined {
  try { const b = new URL(location.href).searchParams.get('broker'); return b ? [b] : undefined; } catch { return undefined; }
}

export interface Saved { code: string; name: string; host: boolean }
export const savedOnline = (): Saved | null => {
  const h = store.get<{ room: Room; name: string }>(HOST);
  if (h) return { code: h.room.code, name: h.name, host: true };
  return store.get<Saved>(GUEST);
};
export const forgetOnline = () => { store.del(HOST); store.del(GUEST); };

/** Le lien d'invitation, à envoyer par WhatsApp. */
export const PUBLIC_URL = 'https://krysezio.github.io/tresor-de-vie/';
export const inviteLink = (code: string) => {
  // Dans l'appli Android, la page est servie depuis le téléphone : on invite vers le site public
  const local = 'Capacitor' in window || !/^https?:$/.test(location.protocol) || /claude\.ai|claudeusercontent/.test(location.hostname);
  const u = new URL(local ? PUBLIC_URL : location.href);
  u.search = ''; u.hash = '';
  u.searchParams.set('partie', code);
  const b = brokersFromUrl(); if (b) u.searchParams.set('broker', b[0]);
  // Le lien emporte le code famille : les invités voient directement les personnages de la famille
  const f = familyCode();
  if (f) u.hash = `famille=${encodeURIComponent(f)}`;
  return u.toString();
};

export class Online {
  readonly device = deviceId();
  room: Room | null = null;
  status: Status = 'connecting';
  private relay: Relay | null = null;
  private seq = 0;
  private pending: { seq: number; a: Action }[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<() => void>();

  readonly code: string;
  readonly name: string;
  readonly isHost: boolean;
  private constructor(code: string, name: string, isHost: boolean) { this.code = code; this.name = name; this.isHost = isHost; }

  /** Crée une partie : cet appareil devient l'hôte. */
  static async host(name: string, config: GameConfig): Promise<Online> {
    const o = new Online(newRoomCode(), name, true);
    o.room = createRoom(o.code, o.device, name, config);
    o.saveHost();
    await o.connect();
    return o;
  }

  /** Reprend la partie qu'on hébergeait sur cet appareil. */
  static async resumeHost(): Promise<Online | null> {
    const h = store.get<{ room: Room; name: string }>(HOST);
    if (!h) return null;
    const o = new Online(h.room.code, h.name, true);
    o.room = h.room;
    await o.connect();
    return o;
  }

  /** Rejoint une partie avec son code. */
  static async join(code: string, name: string): Promise<Online> {
    const o = new Online(code, name, false);
    o.seq = store.get<{ seq: number }>(`${GUEST}-seq-${code}`)?.seq ?? 0;
    store.set(GUEST, { code, name, host: false } satisfies Saved);
    await o.connect();
    o.act({ kind: 'hello', name });
    return o;
  }

  subscribe(f: () => void) { this.listeners.add(f); return () => { this.listeners.delete(f); }; }
  private emit() { this.listeners.forEach((f) => f()); }

  private async connect() {
    this.relay = await connectRelay(this.code, (ch, msg) => this.onMessage(ch, msg), (s) => {
      this.status = s;
      if (s === 'online') { if (this.isHost) void this.publish(); else void this.flush(); }
      this.emit();
    }, brokersFromUrl());
    this.timer = setInterval(() => { if (!this.isHost) void this.flush(); }, 4000);
  }

  private onMessage(ch: 'state' | 'act', msg: unknown) {
    if (this.isHost && ch === 'act') {
      const { seq, a } = msg as { seq: number; a: Action };
      const r = this.room!;
      if (!a?.device || seq <= (r.acks[a.device] ?? 0)) { void this.publish(); return; } // déjà traité : on rediffuse l'état
      r.acks[a.device] = seq;
      reduce(r, a);
      this.commit();
    } else if (!this.isHost && ch === 'state') {
      const r = msg as Room;
      if (r.code !== this.code || (this.room && r.rev < this.room.rev && r.host === this.room.host)) return;
      this.room = r;
      const ack = r.acks[this.device] ?? 0;
      this.pending = this.pending.filter((p) => p.seq > ack);
      if (!r.devices[this.device] && !this.pending.some((p) => p.a.kind === 'hello')) this.act({ kind: 'hello', name: this.name });
      this.emit();
    }
  }

  /** Joue une action : appliquée tout de suite chez l'hôte, envoyée à l'hôte sinon. */
  act(a: Act) {
    const full = { ...a, device: this.device } as Action;
    if (this.isHost) {
      reduce(this.room!, full);
      this.commit();
      return;
    }
    this.seq += 1;
    store.set(`${GUEST}-seq-${this.code}`, { seq: this.seq });
    this.pending.push({ seq: this.seq, a: full });
    void this.flush();
    this.emit();
  }

  /** Actions envoyées mais pas encore prises en compte par l'hôte. */
  get waitingAck() { return this.pending.length > 0; }

  private async flush() {
    for (const p of this.pending) {
      try { await this.relay?.send('act', p); } catch { return; }
    }
  }

  private commit() {
    this.room!.rev += 1;
    this.saveHost();
    void this.publish();
    this.emit();
  }

  private saveHost() { if (this.isHost) store.set(HOST, { room: this.room, name: this.name }); }

  private async publish() {
    if (!this.isHost || !this.room) return;
    try { await this.relay?.send('state', this.room, true); } catch { /* hors ligne : republié à la reconnexion */ }
  }

  /** Quitte la partie sur cet appareil. */
  leave() {
    this.relay?.close();
    if (this.timer) clearInterval(this.timer);
    if (this.isHost) store.del(HOST); else store.del(GUEST);
  }

  /** Ferme la connexion sans oublier la partie (quand on revient à l'accueil). */
  close() {
    this.relay?.close();
    if (this.timer) clearInterval(this.timer);
  }
}
