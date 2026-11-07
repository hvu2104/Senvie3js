// Duo link over WebRTC via PeerJS (free public broker, no backend). Host gets a 4-digit room code; guest dials it.
// Messages are small JSON objects; callers attach handlers with onMessage/onClose.
const PEERJS = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
const PREFIX = "senquest-giaima-";
let lib;
const load = () => lib ??= new Promise((ok, fail) => {
  if (window.Peer) return ok(window.Peer);
  const s = document.createElement("script"); s.src = PEERJS; s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; fail(new Error("Không tải được thư viện kết nối")); }; document.head.append(s);
});

const MSG = { "unavailable-id": "Mã phòng bị trùng, thử tạo lại", "peer-unavailable": "Không tìm thấy phòng này. Kiểm tra lại mã", "network": "Mạng đang chặn kết nối", "browser-incompatible": "Trình duyệt không hỗ trợ chơi Duo" };
const why = (e) => MSG[e?.type] || e?.message || "Lỗi kết nối";

export function createLink() {
  let peer = null, conn = null, onMsg = () => {}, onClose = () => {};
  const wire = (c) => {
    conn = c;
    c.on("data", (d) => onMsg(d));
    c.on("close", () => { conn = null; onClose(); });
    c.on("error", () => {});
  };
  return {
    get open() { return !!conn?.open; },
    onMessage(f) { onMsg = f; }, onClose(f) { onClose = f; },
    send(m) { if (conn?.open) conn.send(m); },
    // host: resolves with the room code once registered; onGuest fires when someone joins
    async host(onGuest) {
      const Peer = await load();
      for (let tries = 0; tries < 4; tries++) {
        const code = String(Math.floor(1000 + Math.random() * 9000));
        try {
          peer = await new Promise((ok, fail) => { const p = new Peer(PREFIX + code); p.on("open", () => ok(p)); p.on("error", (e) => { p.destroy(); fail(e); }); });
          peer.on("connection", (c) => { if (conn) return c.close(); c.on("open", () => { wire(c); onGuest(); }); });
          return code;
        } catch (e) { if (e.type !== "unavailable-id") throw new Error(why(e)); }
      }
      throw new Error(why({ type: "unavailable-id" }));
    },
    async join(code) {
      const Peer = await load();
      peer = await new Promise((ok, fail) => { const p = new Peer(); p.on("open", () => ok(p)); p.on("error", (e) => fail(new Error(why(e)))); });
      await new Promise((ok, fail) => {
        const c = peer.connect(PREFIX + code.trim(), { reliable: true });
        const t = setTimeout(() => fail(new Error("Hết thời gian chờ. Kiểm tra lại mã phòng")), 12000);
        peer.on("error", (e) => { clearTimeout(t); fail(new Error(why(e))); });
        c.on("open", () => { clearTimeout(t); wire(c); ok(); });
      });
    },
    close() { try { conn?.close(); peer?.destroy(); } catch {} conn = peer = null; },
  };
}
