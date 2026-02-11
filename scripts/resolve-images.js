const fs = require("fs");
const path = require("path");

const playersPath = path.join(__dirname, "..", "data", "players.json");
const placeholder = "/assets/players/placeholder.svg";

const resolveImageForName = async (name) => {
  if (typeof fetch !== "function") {
    throw new Error("Global fetch is not available. Use Node.js 18+.");
  }
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`;
  const response = await fetch(url);
  if (!response.ok) {
    return null;
  }
  const data = await response.json();
  return data?.thumbnail?.source || null;
};

const run = async () => {
  const players = JSON.parse(fs.readFileSync(playersPath, "utf-8"));
  for (const player of players) {
    if (!player.imageUrl || player.imageUrl === placeholder) {
      try {
        const imageUrl = await resolveImageForName(player.name);
        if (imageUrl) {
          player.imageUrl = imageUrl;
          console.log(`Resolved image for ${player.name}`);
        } else {
          console.log(`No image found for ${player.name}`);
        }
      } catch (error) {
        console.log(`Failed to resolve ${player.name}: ${error.message}`);
      }
    }
  }
  fs.writeFileSync(playersPath, JSON.stringify(players, null, 2));
};

run();
