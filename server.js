const path = require("path");
const fs = require("fs");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const playersPath = path.join(__dirname, "data", "players.json");
const rawPlayers = JSON.parse(fs.readFileSync(playersPath, "utf-8"));

const teams = [
  { id: "CSK", name: "Chennai Super Kings", logoUrl: "/assets/logos/csk.avif" },
  { id: "MI", name: "Mumbai Indians", logoUrl: "/assets/logos/mi.jpg" },
  { id: "RCB", name: "Royal Challengers Bangalore", logoUrl: "/assets/logos/rcb.jpg" },
  { id: "KKR", name: "Kolkata Knight Riders", logoUrl: "/assets/logos/kkr.jpg" },
  { id: "SRH", name: "Sunrisers Hyderabad", logoUrl: "/assets/logos/srh.jpg" },
  { id: "RR", name: "Rajasthan Royals", logoUrl: "/assets/logos/rr.png" },
  { id: "DC", name: "Delhi Capitals", logoUrl: "/assets/logos/dc.jpg" },
  { id: "PBKS", name: "Punjab Kings", logoUrl: "/assets/logos/pbks.png" },
  { id: "GT", name: "Gujarat Titans", logoUrl: "/assets/logos/gt.webp" },
  { id: "LSG", name: "Lucknow Super Giants", logoUrl: "/assets/logos/lsg.jpeg" }
].map((team) => ({
  ...team,
  totalPurseCr: 100,
  remainingPurseCr: 100,
  squad: []
}));

const players = rawPlayers.map((player) => ({
  ...player,
  status: "PENDING",
  soldToTeamId: null,
  soldPriceCr: null
}));

const state = {
  players,
  teams,
  currentPlayerId: null,
  currentBidCr: 0,
  currentBidTeamId: null,
  biddingTeamIds: [],
  status: "IDLE",
  countdown: {
    active: false,
    remaining: 0
  },
  lastResult: null
};

let countdownInterval = null;

const getPlayerById = (id) => state.players.find((p) => p.id === id) || null;
const getTeamById = (id) => state.teams.find((t) => t.id === id) || null;

const buildPublicState = () => ({
  players: state.players,
  teams: state.teams,
  currentPlayerId: state.currentPlayerId,
  currentBidCr: state.currentBidCr,
  currentBidTeamId: state.currentBidTeamId,
  biddingTeamIds: state.biddingTeamIds,
  status: state.status,
  countdown: state.countdown,
  lastResult: state.lastResult
});

const emitState = () => {
  io.emit("state:update", buildPublicState());
};

const resetAuctionState = (playerId) => {
  const player = getPlayerById(playerId);
  state.currentPlayerId = player ? player.id : null;
  state.currentBidCr = player ? player.basePriceCr : 0;
  state.currentBidTeamId = null;
  state.biddingTeamIds = [];
  state.status = player ? "READY" : "IDLE";
  state.countdown.active = false;
  state.countdown.remaining = 0;
};

const getNextPendingPlayerId = (fromPlayerId) => {
  const startIndex = fromPlayerId
    ? state.players.findIndex((p) => p.id === fromPlayerId)
    : -1;
  for (let i = startIndex + 1; i < state.players.length; i += 1) {
    if (state.players[i].status === "PENDING") {
      return state.players[i].id;
    }
  }
  for (let i = 0; i <= startIndex; i += 1) {
    if (state.players[i].status === "PENDING") {
      return state.players[i].id;
    }
  }
  return null;
};

const startCountdown = () => {
  if (state.countdown.active) {
    return;
  }
  state.countdown.active = true;
  state.countdown.remaining = 5;
  emitState();

  countdownInterval = setInterval(() => {
    state.countdown.remaining -= 1;
    if (state.countdown.remaining <= 0) {
      state.countdown.active = false;
      state.countdown.remaining = 0;
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    emitState();
  }, 1000);
};

const stopCountdown = () => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  state.countdown.active = false;
  state.countdown.remaining = 0;
};

const applyBidIncrement = () => {
  if (state.currentBidCr >= 1) {
    state.currentBidCr = Number((state.currentBidCr + 0.25).toFixed(2));
  } else {
    state.currentBidCr = Number((state.currentBidCr + 0.2).toFixed(2));
  }
};

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.redirect("/admin");
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("/display", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "display.html"));
});

io.on("connection", (socket) => {
  socket.emit("state:update", buildPublicState());

  socket.on("admin:selectPlayer", (playerId) => {
    const player = getPlayerById(playerId);
    if (!player || player.status !== "PENDING") {
      return;
    }
    resetAuctionState(player.id);
    emitState();
  });

  socket.on("admin:startAuction", () => {
    if (!state.currentPlayerId) {
      const nextId = getNextPendingPlayerId(null);
      resetAuctionState(nextId);
    }
    if (state.currentPlayerId) {
      state.status = "IN_PROGRESS";
    }
    emitState();
  });

  socket.on("admin:selectTeam", (teamId) => {
    const team = getTeamById(teamId);
    if (!team || !state.currentPlayerId) {
      return;
    }
    if (state.status === "IDLE") {
      return;
    }
    if (!state.currentBidTeamId) {
      state.currentBidTeamId = teamId;
      if (!state.biddingTeamIds.includes(teamId)) {
        state.biddingTeamIds.push(teamId);
      }
      emitState();
      return;
    }
    if (state.currentBidTeamId !== teamId) {
      applyBidIncrement();
      state.currentBidTeamId = teamId;
      if (!state.biddingTeamIds.includes(teamId)) {
        state.biddingTeamIds.push(teamId);
      }
      emitState();
    }
  });

  socket.on("admin:startCountdown", () => {
    if (!state.currentPlayerId) {
      return;
    }
    startCountdown();
  });

  socket.on("admin:sold", () => {
    const player = getPlayerById(state.currentPlayerId);
    const team = getTeamById(state.currentBidTeamId);
    if (!player || !team || state.status === "IDLE") {
      return;
    }
    player.status = "SOLD";
    player.soldToTeamId = team.id;
    player.soldPriceCr = state.currentBidCr;
    team.remainingPurseCr = Number((team.remainingPurseCr - state.currentBidCr).toFixed(2));
    team.squad.push({
      playerId: player.id,
      name: player.name,
      role: player.role,
      category: player.category,
      priceCr: state.currentBidCr
    });

    state.lastResult = {
      id: `sold-${player.id}-${Date.now()}`,
      type: "SOLD",
      playerId: player.id,
      teamId: team.id,
      priceCr: state.currentBidCr
    };

    stopCountdown();
    const nextId = getNextPendingPlayerId(player.id);
    resetAuctionState(nextId);
    emitState();
  });

  socket.on("admin:unsold", () => {
    const player = getPlayerById(state.currentPlayerId);
    if (!player || state.status === "IDLE") {
      return;
    }
    player.status = "UNSOLD";

    state.lastResult = {
      id: `unsold-${player.id}-${Date.now()}`,
      type: "UNSOLD",
      playerId: player.id
    };

    stopCountdown();
    const nextId = getNextPendingPlayerId(player.id);
    resetAuctionState(nextId);
    emitState();
  });

  socket.on("admin:resetAuction", () => {
    if (!state.currentPlayerId) {
      return;
    }
    resetAuctionState(state.currentPlayerId);
    emitState();
  });
});

server.listen(PORT, () => {
  console.log(`Auction server running on http://localhost:${PORT}`);
});
