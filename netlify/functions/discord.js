const crypto = require("crypto");

const SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const API = "https://discord.com/api/v10";

function getRawBody(event) {
  return event.isBase64Encoded
    ? Buffer.from(event.body, "base64")
    : Buffer.from(event.body || "");
}

function verify(event, raw) {
  const sig = event.headers["x-signature-ed25519"];
  const ts = event.headers["x-signature-timestamp"];
  if (!sig || !ts) return false;
  const key = crypto.createPublicKey({
    key: Buffer.concat([SPKI_PREFIX, Buffer.from(process.env.DISCORD_PUBLIC_KEY, "hex")]),
    format: "der",
    type: "spki",
  });
  return crypto.verify(null, Buffer.concat([Buffer.from(ts), raw]), key, Buffer.from(sig, "hex"));
}

const reply = (content) => ({
  statusCode: 200,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ type: 4, data: { content, allowed_mentions: { parse: [] } } }),
});

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };

  const raw = getRawBody(event);
  let ok = false;
  try { ok = verify(event, raw); } catch (e) {}
  if (!ok) return { statusCode: 401, body: "invalid request signature" };

  const body = JSON.parse(raw.toString());

  if (body.type === 1) {
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: 1 }) };
  }

  if (body.type === 2) {
    const name = body.data.name;
    const opts = Object.fromEntries((body.data.options || []).map((o) => [o.name, o.value]));

    if (name === "hello") return reply("Xin chào!");

    if (name === "nick") {
      const perms = BigInt(body.member.permissions);
      const canManage = (perms & (1n << 27n)) !== 0n || (perms & (1n << 3n)) !== 0n;
      if (!canManage) return reply("Bạn không có quyền đổi biệt danh.");

      const res = await fetch(`${API}/guilds/${body.guild_id}/members/${opts.user}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ nick: opts.name }),
      });
      if (res.ok) return reply(`Đã đổi biệt danh của <@${opts.user}> thành **${opts.name}**`);
      return reply("Mình không đủ quyền đổi biệt danh người này (kiểm tra role của bot, và chủ server thì không đổi được).");
    }
  }

  return reply("Lệnh không hợp lệ.");
};
