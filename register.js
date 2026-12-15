const url = `https://discord.com/api/v10/applications/${process.env.DISCORD_APP_ID}/guilds/${process.env.DISCORD_GUILD_ID}/commands`;

const commands = [
  { name: "hello", description: "Chào bot", type: 1 },
  {
    name: "nick",
    description: "Đổi biệt danh của một người",
    type: 1,
    options: [
      { name: "user", description: "Người cần đổi", type: 6, required: true },
      { name: "name", description: "Biệt danh mới", type: 3, required: true },
    ],
  },
];

fetch(url, {
  method: "PUT",
  headers: {
    Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(commands),
})
  .then(async (r) => console.log(r.status, await r.text()))
  .catch(console.error);
