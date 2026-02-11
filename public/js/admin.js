const socket = io();

const playersContainer = document.getElementById("playersContainer");
const currentPlayerCard = document.getElementById("currentPlayerCard");
const currentBid = document.getElementById("currentBid");
const currentTeam = document.getElementById("currentTeam");
const countdown = document.getElementById("countdown");
const teamsContainer = document.getElementById("teamsContainer");
const auctionStatus = document.getElementById("auctionStatus");

const startAuctionBtn = document.getElementById("startAuctionBtn");
const startCountdownBtn = document.getElementById("startCountdownBtn");
const soldBtn = document.getElementById("soldBtn");
const unsoldBtn = document.getElementById("unsoldBtn");
const resetBtn = document.getElementById("resetBtn");

let latestState = null;

const formatPrice = (priceCr) => {
  if (priceCr === null || priceCr === undefined) {
    return "-";
  }
  if (priceCr < 1) {
    return `₹${Math.round(priceCr * 100)} Lakhs`;
  }
  return `₹${priceCr.toFixed(2)} Cr`;
};

const getTeamName = (teamId) => {
  if (!latestState) {
    return "None";
  }
  const team = latestState.teams.find((t) => t.id === teamId);
  return team ? team.name : "None";
};

const renderPlayers = () => {
  if (!latestState) {
    return;
  }
  playersContainer.innerHTML = "";
  latestState.players.forEach((player) => {
    const item = document.createElement("div");
    item.className = `player-item ${player.status.toLowerCase()}`;
    item.innerHTML = `
      <strong>${player.name}</strong>
      <div class="player-meta">
        <span>${player.role}</span>
        <span>${player.category}</span>
      </div>
      <div class="player-meta">
        <span>Base: ${formatPrice(player.basePriceCr)}</span>
        <span>${player.nationality}</span>
      </div>
    `;
    item.addEventListener("click", () => {
      socket.emit("admin:selectPlayer", player.id);
    });
    playersContainer.appendChild(item);
  });
};

const renderCurrentPlayer = () => {
  if (!latestState || !latestState.currentPlayerId) {
    currentPlayerCard.innerHTML = `<div class="player-empty">Select a player to start the auction.</div>`;
    return;
  }
  const player = latestState.players.find((p) => p.id === latestState.currentPlayerId);
  if (!player) {
    return;
  }
  currentPlayerCard.innerHTML = `
    <img src="${player.imageUrl}" alt="${player.name}" onerror="this.onerror=null;this.src='/assets/players/placeholder.svg';" />
    <div class="player-info">
      <h3>${player.name}</h3>
      <div class="player-meta">
        <span>${player.role}</span>
        <span>${player.category}</span>
        <span>${player.nationality}</span>
      </div>
      <div class="player-meta">
        <span>Base Price: ${formatPrice(player.basePriceCr)}</span>
      </div>
    </div>
  `;
};

const renderTeams = () => {
  if (!latestState) {
    return;
  }
  teamsContainer.innerHTML = "";
  latestState.teams.forEach((team) => {
    const teamCard = document.createElement("div");
    const isActive = latestState.currentBidTeamId === team.id;
    teamCard.className = `team-card ${isActive ? "active" : ""}`;
    teamCard.innerHTML = `
      <img src="${team.logoUrl}" alt="${team.name}" />
      <div class="team-meta">
        <strong>${team.name}</strong>
        <span>Remaining: ${formatPrice(team.remainingPurseCr)}</span>
      </div>
    `;
    teamCard.addEventListener("click", () => {
      socket.emit("admin:selectTeam", team.id);
    });
    teamsContainer.appendChild(teamCard);
  });
};

const renderBidInfo = () => {
  if (!latestState) {
    return;
  }
  currentBid.textContent = formatPrice(latestState.currentBidCr);
  currentTeam.textContent = getTeamName(latestState.currentBidTeamId);
  countdown.textContent = latestState.countdown.active
    ? `${latestState.countdown.remaining}s`
    : "-";
  auctionStatus.textContent = latestState.status;
};

const renderAll = () => {
  renderPlayers();
  renderCurrentPlayer();
  renderTeams();
  renderBidInfo();
};

socket.on("state:update", (state) => {
  latestState = state;
  renderAll();
});

startAuctionBtn.addEventListener("click", () => {
  socket.emit("admin:startAuction");
});

startCountdownBtn.addEventListener("click", () => {
  socket.emit("admin:startCountdown");
});

soldBtn.addEventListener("click", () => {
  socket.emit("admin:sold");
});

unsoldBtn.addEventListener("click", () => {
  socket.emit("admin:unsold");
});

resetBtn.addEventListener("click", () => {
  socket.emit("admin:resetAuction");
});
