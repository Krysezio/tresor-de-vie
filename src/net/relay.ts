import mqtt, { type MqttClient } from 'mqtt';

/**
 * Relais des parties en ligne : un serveur MQTT public, sans compte.
 * Tout ce qui y passe est chiffré (AES-GCM) avec une clé tirée du code de partie :
 * le serveur et les curieux ne voient que du bruit. L'état de la partie est
 * « retenu » par le serveur, si bien qu'un joueur qui (re)vient le reçoit aussitôt.
 */
export const BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

const enc = new TextEncoder();
const dec = new TextDecoder();

export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newRoomCode(): string {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(r, (x) => ROOM_ALPHABET[x % ROOM_ALPHABET.length]).join('');
}
export const cleanRoomCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

async function deriveKey(code: string) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('tresor-de-vie/partie'), iterations: 100000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function topicOf(code: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`tdv:${code}`)));
  return `tresordevie/v1/${Array.from(h.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
async function gzip(data: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
}
async function gunzip(data: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

export type Channel = 'state' | 'act';
export type Status = 'connecting' | 'online' | 'offline';

export interface Relay {
  send(ch: Channel, msg: unknown, retain?: boolean): Promise<void>;
  close(): void;
}

/** Se connecte au relais pour une partie. onMessage reçoit les messages déchiffrés. */
export async function connectRelay(
  code: string,
  onMessage: (ch: Channel, msg: unknown) => void,
  onStatus: (s: Status) => void,
  brokers: string[] = BROKERS,
): Promise<Relay> {
  const key = await deriveKey(code);
  const base = await topicOf(code);
  let client: MqttClient | null = null;
  let closed = false;
  let idx = 0;
  let failures = 0;

  const open = () => {
    if (closed) return;
    const url = brokers[idx % brokers.length];
    onStatus('connecting');
    const c = mqtt.connect(url, { reconnectPeriod: 0, connectTimeout: 8000, clean: true, keepalive: 30 });
    client = c;
    c.on('connect', () => {
      failures = 0;
      onStatus('online');
      c.subscribe([`${base}/state`, `${base}/act`], { qos: 1 });
    });
    c.on('message', async (topic, payload) => {
      try {
        const buf = new Uint8Array(payload);
        const iv = buf.slice(0, 12);
        const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, buf.slice(12)));
        const msg = JSON.parse(dec.decode(await gunzip(plain)));
        onMessage(topic.endsWith('/state') ? 'state' : 'act', msg);
      } catch { /* message illisible : autre partie ou bruit */ }
    });
    const retry = () => {
      if (closed || client !== c) return;
      client = null;
      c.end(true);
      onStatus('offline');
      failures += 1;
      if (failures % 2 === 0) idx += 1; // deux échecs : serveur suivant
      setTimeout(open, Math.min(8000, 1000 * failures));
    };
    c.on('close', retry);
    c.on('error', retry);
  };
  open();

  return {
    async send(ch, msg, retain = false) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = await gzip(enc.encode(JSON.stringify(msg)));
      const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body as BufferSource));
      const out = new Uint8Array(12 + cipher.length);
      out.set(iv); out.set(cipher, 12);
      if (!client?.connected) throw new Error('hors ligne');
      await client.publishAsync(`${base}/${ch}`, out as unknown as Buffer, { qos: 1, retain });
    },
    close() { closed = true; client?.end(true); client = null; },
  };
}
