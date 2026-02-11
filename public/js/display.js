const socket = io();

const playerStage = document.getElementById("playerStage");
const displayBid = document.getElementById("displayBid");
const displayCountdown = document.getElementById("displayCountdown");
const displayTeamsLeft = document.getElementById("displayTeamsLeft");
const displayTeamsRight = document.getElementById("displayTeamsRight");
const resultOverlay = document.getElementById("resultOverlay");
const resultTitle = document.getElementById("resultTitle");
const resultSubtitle = document.getElementById("resultSubtitle");

let latestState = null;
let lastResultId = null;
let lastBidValue = null;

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
    return "";
  }
  const team = latestState.teams.find((t) => t.id === teamId);
  return team ? team.name : "";
};

const playTone = (type) => {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.type = type === "SOLD" ? "triangle" : "sawtooth";
  oscillator.frequency.value = type === "SOLD" ? 880 : 220;
  gainNode.gain.value = 0.05;

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);

  oscillator.start();
  oscillator.stop(context.currentTime + 0.4);
};

const showResultOverlay = (result) => {
  if (!result) {
    return;
  }
  if (result.type === "SOLD") {
    resultTitle.textContent = "SOLD";
    resultSubtitle.textContent = `SOLD TO ${getTeamName(result.teamId)} - ${formatPrice(result.priceCr)}`;
  } else {
    resultTitle.textContent = "UNSOLD";
    resultSubtitle.textContent = "No bids received";
  }
  resultOverlay.classList.remove("hidden");
  playTone(result.type);

  setTimeout(() => {
    resultOverlay.classList.add("hidden");
  }, 3000);
};

const renderPlayer = () => {
  if (!latestState || !latestState.currentPlayerId) {
    playerStage.innerHTML = `<div class="player-details"><h2>Waiting for auction...</h2></div>`;
    return;
  }
  const player = latestState.players.find((p) => p.id === latestState.currentPlayerId);
  if (!player) {
    return;
  }
  playerStage.innerHTML = `
    <img src="${player.imageUrl}" alt="${player.name}" onerror="this.onerror=null;this.src='/assets/players/placeholder.svg';" />
    <div class="player-details">
      <h2>${player.name}</h2>
    </div>
  `;
};

const renderBid = () => {
  if (!latestState) {
    return;
  }
  displayBid.textContent = formatPrice(latestState.currentBidCr);
  displayCountdown.textContent = latestState.countdown.active
    ? `${latestState.countdown.remaining}s`
    : "";

  playerStage.classList.add("bid-glow");

  if (lastBidValue !== null && latestState.currentBidCr > lastBidValue) {
    playerStage.classList.add("is-active");
    window.setTimeout(() => playerStage.classList.remove("is-active"), 700);
  }

  lastBidValue = latestState.currentBidCr;
};

const renderTeams = () => {
  if (!latestState) {
    return;
  }
  displayTeamsLeft.innerHTML = "";
  displayTeamsRight.innerHTML = "";

  const midpoint = Math.ceil(latestState.teams.length / 2);

  const renderGroup = (teams, container) => {
    teams.forEach((team) => {
      const tile = document.createElement("div");
      const isActive = latestState.currentBidTeamId === team.id;
      // Only the current highest bidder should glow
      const classes = ["team-tile", `team-${team.id}`];
      if (isActive) {
        classes.push("active", "bidding");
      }
      tile.className = classes.join(" ");
      tile.innerHTML = `
      <div class="team-info">
        <img src="${team.logoUrl}" alt="${team.name}" />
        <div class="team-purse">Purse: ${formatPrice(team.remainingPurseCr)}</div>
      </div>
    `;
      container.appendChild(tile);
    });
  };

  renderGroup(latestState.teams.slice(0, midpoint), displayTeamsLeft);
  renderGroup(latestState.teams.slice(midpoint), displayTeamsRight);
};

socket.on("state:update", (state) => {
  latestState = state;
  renderPlayer();
  renderBid();
  renderTeams();

  if (state.lastResult && state.lastResult.id !== lastResultId) {
    lastResultId = state.lastResult.id;
    showResultOverlay(state.lastResult);
  }
});
