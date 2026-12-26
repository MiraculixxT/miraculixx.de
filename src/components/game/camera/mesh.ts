import { gameCall } from "../api";

type Signal =
  | { k: "hello" }
  | { k: "offer" | "answer"; id: string; sdp: string }
  | { k: "ice"; id: string; candidate: RTCIceCandidateInit }
  | { k: "bye"; id: string };
export type SendSignal = (to: string, data: Signal) => void;
type Conn = { id: string; pc: RTCPeerConnection; queue: Promise<unknown> };

// Bits per second. The upload is shared by all viewers, browsers go lower on their own when the line is too slow
const UPLOAD = 6_000_000;
const MAX_BITRATE = 2_500_000;
const VIDEO = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } };
const STUN_ONLY: RTCConfiguration = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };

/**
 * Player cameras straight from browser to browser. Every connection is one-way: whoever has the camera on offers one to each
 * other player. "hello" = (re)joined, forget my old connections and send me your camera.
 */
export class CameraMesh {
  private config: RTCConfiguration | null = null;
  private local: MediaStream | null = null;
  private closed = false;
  private players: string[] = [];
  private viewers = new Map<string, Conn>();
  private feeds = new Map<string, Conn>();

  constructor(private send: SendSignal, private show: (id: string, stream: MediaStream | null) => void, private you: string) {}

  /** Everyone else who is online */
  setPlayers(ids: string[]) {
    this.players = ids;
  }

  /** After every (re)connect of the lobby socket */
  async join() {
    this.closed = false;
    const config = await gameCall("game/ice").then((text) => JSON.parse(text) as RTCConfiguration).catch(() => STUN_ONLY);
    if (this.closed) return;
    this.config = config;
    this.players.forEach((id) => {
      this.send(id, { k: "hello" });
      this.offer(id);
    });
  }

  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: VIDEO });
    if (this.closed) return stream.getTracks().forEach((t) => t.stop());
    const [track] = stream.getVideoTracks();
    track.contentHint = "motion";
    track.onended = () => this.stop();
    this.local = stream;
    this.show(this.you, stream);
    this.players.forEach((id) => this.offer(id));
  }

  stop() {
    this.viewers.forEach(({ id }, peer) => {
      this.send(peer, { k: "bye", id });
      this.drop(this.viewers, peer);
    });
    this.local?.getTracks().forEach((t) => t.stop());
    this.local = null;
    this.show(this.you, null);
  }

  close() {
    this.closed = true;
    this.stop();
    [...this.feeds.keys()].forEach((peer) => this.drop(this.feeds, peer));
  }

  receive(from: string, data: Signal) {
    if (!this.config || this.closed) return;
    if (data.k === "hello") {
      this.drop(this.feeds, from);
      this.offer(from);
    } else if (data.k === "offer") this.answer(from, data.id, data.sdp);
    else {
      const map = [this.viewers, this.feeds].find((m) => m.get(from)?.id === data.id);
      const conn = map?.get(from);
      if (!map || !conn) return;
      if (data.k === "bye") this.drop(map, from);
      else if (data.k === "ice") this.run(conn, () => conn.pc.addIceCandidate(data.candidate));
      else this.run(conn, async () => {
        await conn.pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
        this.limit();
      });
    }
  }

  private offer(to: string) {
    if (!this.local || !this.config) return;
    const conn = this.open(this.viewers, to, crypto.randomUUID());
    const { id, pc } = conn;
    pc.onconnectionstatechange = () => {
      if (pc.connectionState !== "failed") return;
      this.drop(this.viewers, to);
      setTimeout(() => { if (!this.viewers.has(to) && this.players.includes(to)) this.offer(to); }, 2000);
    };
    pc.addTransceiver(this.local.getVideoTracks()[0], { direction: "sendonly", streams: [this.local] });
    this.run(conn, async () => {
      await pc.setLocalDescription();
      this.send(to, { k: "offer", id, sdp: pc.localDescription!.sdp });
    });
  }

  private answer(from: string, id: string, sdp: string) {
    const conn = this.open(this.feeds, from, id);
    const { pc } = conn;
    let stream: MediaStream | null = null;
    pc.ontrack = (e) => { stream = e.streams[0]; };
    pc.onconnectionstatechange = () => this.show(from, pc.connectionState === "connected" ? stream : null);
    this.run(conn, async () => {
      await pc.setRemoteDescription({ type: "offer", sdp });
      await pc.setLocalDescription();
      this.send(from, { k: "answer", id, sdp: pc.localDescription!.sdp });
    });
  }

  private open(map: Map<string, Conn>, peer: string, id: string) {
    this.drop(map, peer);
    const pc = new RTCPeerConnection(this.config!);
    pc.onicecandidate = (e) => { if (e.candidate) this.send(peer, { k: "ice", id, candidate: e.candidate.toJSON() }); };
    const conn: Conn = { id, pc, queue: Promise.resolve() };
    map.set(peer, conn);
    return conn;
  }

  private drop(map: Map<string, Conn>, peer: string) {
    const conn = map.get(peer);
    if (!conn) return;
    map.delete(peer);
    conn.pc.onconnectionstatechange = conn.pc.onicecandidate = null;
    conn.pc.close();
    if (map === this.feeds) this.show(peer, null);
    else this.limit();
  }

  /** One step after the other, candidates must not overtake the description */
  private run(conn: Conn, step: () => Promise<unknown>) {
    conn.queue = conn.queue
      .then(() => (conn.pc.signalingState === "closed" ? undefined : step()))
      .catch((e) => console.warn("Camera connection", e));
  }

  private limit() {
    const maxBitrate = Math.min(MAX_BITRATE, Math.floor(UPLOAD / this.viewers.size));
    this.viewers.forEach(({ pc }) => {
      const sender = pc.getSenders()[0];
      const params = sender?.getParameters();
      if (!params?.encodings?.length) return;
      params.encodings[0].maxBitrate = maxBitrate;
      sender.setParameters(params).catch(() => {});
    });
  }
}
