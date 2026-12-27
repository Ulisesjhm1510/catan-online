'use strict';

const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const {
  CatanGame,
  RESOURCES,
  BUILD_COSTS,
  PLAYER_COLORS,
  hasResources
} = require('./catan-engine');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', rooms: rooms.size });
});

// Room storage: code -> Room
const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function generateId(prefix = 'p') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room) {
  const lobbyPlayers = room.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    isBot: p.isBot,
    connected: p.isBot ? true : Boolean(p.ws && p.ws.readyState === 1),
    isHost: p.id === room.hostId,
    color: PLAYER_COLORS[idx]
  }));

  for (const p of room.players) {
    if (p.isBot || !p.ws || p.ws.readyState !== 1) continue;
    const payload = {
      type: 'state',
      room: {
        code: room.code,
        hostId: room.hostId,
        started: Boolean(room.game),
        players: lobbyPlayers,
        chat: room.chat.slice(-40)
      },
      youId: p.id,
      game: room.game ? room.game.getStateFor(p.id) : null
    };
    sendJson(p.ws, payload);
  }

  scheduleBotTurn(room);
}

// --- Smart Bot AI for optional solo/fill play ---

function scheduleBotTurn(room) {
  if (!room.game || room.game.phase === 'finished') return;
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }

  const game = room.game;

  // Check if any bot needs to discard
  if (game.phase === 'discard') {
    const botId = Object.keys(game.pendingDiscards).find((pid) => {
      const pl = game.getPlayer(pid);
      return pl && pl.isBot;
    });
    if (botId) {
      room.botTimer = setTimeout(() => {
        try {
          const pl = game.getPlayer(botId);
          let need = game.pendingDiscards[botId];
          const toDiscard = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
          // Discard from most abundant resources
          while (need > 0) {
            const sorted = [...RESOURCES].sort((a, b) => (pl.resources[b] - toDiscard[b]) - (pl.resources[a] - toDiscard[a]));
            toDiscard[sorted[0]]++;
            need--;
          }
          game.discardResources(botId, toDiscard);
          broadcastRoom(room);
        } catch (_err) { /* ignore */ }
      }, 650);
      return;
    }
  }

  // Auto-respond to human trade offers if bot has pending response
  if (game.activeTrade) {
    const pendingBotId = Object.keys(game.activeTrade.responses).find((pid) => {
      const pl = game.getPlayer(pid);
      return pl && pl.isBot && game.activeTrade.responses[pid] === 'pending';
    });
    if (pendingBotId) {
      room.botTimer = setTimeout(() => {
        try {
          if (!game.activeTrade) return;
          const bot = game.getPlayer(pendingBotId);
          const giveTotal = RESOURCES.reduce((s, r) => s + game.activeTrade.give[r], 0);
          const wantTotal = RESOURCES.reduce((s, r) => s + game.activeTrade.want[r], 0);
          // Accept if bot has resources and gets at least as many cards as it gives
          const accept = hasResources(bot.resources, game.activeTrade.want) && giveTotal >= wantTotal;
          game.respondTrade(pendingBotId, game.activeTrade.id, accept);
          broadcastRoom(room);
        } catch (_err) { /* ignore */ }
      }, 900);
      return;
    }
  }

  const current = game.currentPlayer;
  if (!current || !current.isBot) return;

  room.botTimer = setTimeout(() => {
    try {
      executeBotStep(room, current.id);
      broadcastRoom(room);
    } catch (_err) {
      // Fallback: try to end turn so bot never stalls
      try {
        if (game.phase === 'main') {
          game.endTurn(current.id);
          broadcastRoom(room);
        }
      } catch (_e) { /* ignore */ }
    }
  }, 750);
}

function pipScore(num) {
  if (!num) return 0;
  return 6 - Math.abs(7 - num);
}

function executeBotStep(room, botId) {
  const game = room.game;
  const bot = game.getPlayer(botId);

  if (game.phase === 'setup_settlement') {
    const valid = game.getValidSetupSettlements();
    // Pick vertex with highest total pip score
    valid.sort((a, b) => {
      const sa = game.vertices[a].hexes.reduce((s, hid) => s + pipScore(game.hexes[hid].number), 0);
      const sb = game.vertices[b].hexes.reduce((s, hid) => s + pipScore(game.hexes[hid].number), 0);
      return sb - sa;
    });
    game.placeSetupSettlement(botId, valid[0]);
    return;
  }

  if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads();
    game.placeSetupRoad(botId, valid[Math.floor(Math.random() * valid.length)]);
    return;
  }

  if (game.phase === 'roll') {
    game.rollDice(botId);
    return;
  }

  if (game.phase === 'move_robber') {
    // Pick hex with highest pip score that has opponent buildings and not bot's own
    const candidates = game.hexes
      .filter((h) => h.id !== game.robberHex)
      .map((h) => {
        let score = pipScore(h.number);
        let oppCount = 0;
        let ownCount = 0;
        for (const vid of h.vertices) {
          const b = game.vertices[vid].building;
          if (!b) continue;
          if (b.playerId === botId) ownCount++;
          else oppCount++;
        }
        return { id: h.id, rank: oppCount * 10 + score - ownCount * 15 };
      })
      .sort((a, b) => b.rank - a.rank);
    game.moveRobber(botId, candidates[0].id);
    return;
  }

  if (game.phase === 'steal') {
    game.stealFrom(botId, game.stealCandidates[0]);
    return;
  }

  if (game.phase === 'road_building') {
    const valid = game.getValidRoads(botId);
    if (valid.length > 0) {
      game.buildRoad(botId, valid[0]);
    }
    return;
  }

  if (game.phase === 'main') {
    // 1. Upgrade city if possible
    if (hasResources(bot.resources, BUILD_COSTS.city)) {
      const cities = game.getValidCities(botId);
      if (cities.length > 0) {
        game.buildCity(botId, cities[0]);
        return;
      }
    }
    // 2. Build settlement if possible
    if (hasResources(bot.resources, BUILD_COSTS.settlement)) {
      const settlements = game.getValidSettlements(botId);
      if (settlements.length > 0) {
        game.buildSettlement(botId, settlements[0]);
        return;
      }
    }
    // 3. Build road if possible and we have room
    if (hasResources(bot.resources, BUILD_COSTS.road)) {
      const roads = game.getValidRoads(botId);
      if (roads.length > 0 && bot.roadsLeft > 4) {
        game.buildRoad(botId, roads[Math.floor(Math.random() * roads.length)]);
        return;
      }
    }
    // 4. Buy dev card if possible
    if (hasResources(bot.resources, BUILD_COSTS.devCard) && game.devDeck.length > 0) {
      game.buyDevCard(botId);
      return;
    }
    // 5. Bank trade if holding >= 4 of one resource and 0 of another
    const abundant = RESOURCES.find((r) => bot.resources[r] >= game.getBankTradeRate(botId, r));
    const scarce = RESOURCES.find((r) => bot.resources[r] === 0 && r !== abundant);
    if (abundant && scarce) {
      game.bankTrade(botId, abundant, scarce);
      return;
    }
    // 6. Play knight if holding one from previous turn
    if (!game.playedDevCardThisTurn) {
      const knight = bot.devCards.find((c) => c.type === 'knight' && c.boughtTurn < game.turnNumber);
      if (knight) {
        game.playDevCard(botId, knight.id);
        return;
      }
    }
    // 7. End turn
    game.endTurn(botId);
  }
}

// --- WebSocket Connection Handling ---

wss.on('connection', (ws) => {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_e) {
      return sendJson(ws, { type: 'error', message: 'Mensaje inválido.' });
    }

    try {
      switch (msg.type) {
        case 'create_room': {
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador 1';
          const code = generateRoomCode();
          const player = {
            id: generateId('p'),
            token: generateId('t'),
            name,
            isBot: false,
            ws
          };
          const room = {
            code,
            hostId: player.id,
            players: [player],
            game: null,
            chat: [],
            botTimer: null,
            createdAt: Date.now()
          };
          rooms.set(code, room);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastRoom(room);
          break;
        }

        case 'join_room': {
          const code = String(msg.code || '').trim().toUpperCase();
          const name = String(msg.name || '').trim().slice(0, 18) || 'Jugador';
          const token = msg.token || null;
          const room = rooms.get(code);
          if (!room) throw new Error(`No existe la sala "${code}".`);

          // Reconnect via token
          if (token) {
            const existing = room.players.find((p) => p.token === token && !p.isBot);
            if (existing) {
              existing.ws = ws;
              currentRoom = room;
              currentPlayer = existing;
              sendJson(ws, { type: 'joined', code, playerId: existing.id, token: existing.token });
              broadcastRoom(room);
              return;
            }
          }

          if (room.game) throw new Error('La partida ya comenzó.');
          if (room.players.length >= 4) throw new Error('La sala está llena (máximo 4 jugadores).');

          const player = {
            id: generateId('p'),
            token: generateId('t'),
            name,
            isBot: false,
            ws
          };
          room.players.push(player);
          currentRoom = room;
          currentPlayer = player;
          sendJson(ws, { type: 'joined', code, playerId: player.id, token: player.token });
          broadcastRoom(room);
          break;
        }

        case 'add_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede añadir bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          if (currentRoom.players.length >= 4) throw new Error('Máximo 4 jugadores.');

          const botNames = ['Bot Marco', 'Bot Sofía', 'Bot León', 'Bot Clara'];
          const used = new Set(currentRoom.players.map((p) => p.name));
          const botName = botNames.find((n) => !used.has(n)) || `Bot ${currentRoom.players.length + 1}`;
          currentRoom.players.push({
            id: generateId('bot'),
            token: null,
            name: botName,
            isBot: true,
            ws: null
          });
          broadcastRoom(currentRoom);
          break;
        }

        case 'remove_bot': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede quitar bots.');
          if (currentRoom.game) throw new Error('La partida ya comenzó.');
          const idx = currentRoom.players.findIndex((p) => p.id === msg.botId && p.isBot);
          if (idx !== -1) {
            currentRoom.players.splice(idx, 1);
            broadcastRoom(currentRoom);
          }
          break;
        }

        case 'start_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede iniciar la partida.');
          if (currentRoom.players.length < 3 || currentRoom.players.length > 4) {
            throw new Error('Se necesitan 3 o 4 jugadores para empezar.');
          }
          currentRoom.game = new CatanGame(
            currentRoom.players.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot }))
          );
          broadcastRoom(currentRoom);
          break;
        }

        case 'restart_game': {
          if (!currentRoom || !currentPlayer) throw new Error('No estás en una sala.');
          if (currentRoom.hostId !== currentPlayer.id) throw new Error('Solo el anfitrión puede reiniciar.');
          currentRoom.game = new CatanGame(
            currentRoom.players.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot }))
          );
          broadcastRoom(currentRoom);
          break;
        }

        case 'chat': {
          if (!currentRoom || !currentPlayer) return;
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          currentRoom.chat.push({
            id: generateId('m'),
            sender: currentPlayer.name,
            senderId: currentPlayer.id,
            text,
            ts: Date.now()
          });
          if (currentRoom.chat.length > 60) currentRoom.chat.shift();
          broadcastRoom(currentRoom);
          break;
        }

        // --- Game Actions ---
        case 'action': {
          if (!currentRoom || !currentRoom.game || !currentPlayer) {
            throw new Error('No hay partida activa.');
          }
          const g = currentRoom.game;
          const pid = currentPlayer.id;

          switch (msg.action) {
            case 'place_setup_settlement':
              g.placeSetupSettlement(pid, Number(msg.vertexId));
              break;
            case 'place_setup_road':
              g.placeSetupRoad(pid, Number(msg.edgeId));
              break;
            case 'roll_dice':
              g.rollDice(pid);
              break;
            case 'discard':
              g.discardResources(pid, msg.cards || {});
              break;
            case 'move_robber':
              g.moveRobber(pid, Number(msg.hexId));
              break;
            case 'steal':
              g.stealFrom(pid, msg.targetId);
              break;
            case 'build_road':
              g.buildRoad(pid, Number(msg.edgeId));
              break;
            case 'build_settlement':
              g.buildSettlement(pid, Number(msg.vertexId));
              break;
            case 'build_city':
              g.buildCity(pid, Number(msg.vertexId));
              break;
            case 'buy_dev_card':
              g.buyDevCard(pid);
              break;
            case 'play_dev_card':
              g.playDevCard(pid, Number(msg.cardId), msg.payload || {});
              break;
            case 'bank_trade':
              g.bankTrade(pid, msg.give, msg.receive);
              break;
            case 'propose_trade':
              g.proposeTrade(pid, msg.give || {}, msg.want || {});
              break;
            case 'respond_trade':
              g.respondTrade(pid, Number(msg.tradeId), Boolean(msg.accept));
              break;
            case 'cancel_trade':
              g.cancelTrade(pid);
              break;
            case 'end_turn':
              g.endTurn(pid);
              break;
            default:
              throw new Error('Acción desconocida.');
          }
          broadcastRoom(currentRoom);
          break;
        }

        default:
          break;
      }
    } catch (err) {
      sendJson(ws, { type: 'error', message: err.message || 'Error procesando la acción.' });
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      if (currentPlayer.ws === ws) {
        currentPlayer.ws = null;
      }
      broadcastRoom(currentRoom);
    }
  });
});

// Clean up stale empty rooms older than 4 hours
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.players.some((p) => !p.isBot && p.ws && p.ws.readyState === 1);
    if (!anyConnected && now - room.createdAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      rooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

server.listen(PORT, HOST, () => {
  console.log(`Catán Online escuchando en http://localhost:${PORT}`);
});
