import express from "express";
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, "..");
const questionsPath = path.join(__dirname, "questions.json");
const questionBank = JSON.parse(fs.readFileSync(questionsPath, "utf8")).questions;

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || "0.0.0.0";
const NODE_ENV = process.env.NODE_ENV || "development";
const SITE_URL = process.env.SITE_URL || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || SITE_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const MAX_ROUNDS = 10;
const rooms = new Map();

const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      if (!origin || NODE_ENV !== "production" || ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin not allowed"));
    }
  }
});

app.disable("x-powered-by");
app.set("trust proxy", 1);

function makeRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return rooms.has(code) ? makeRoomCode() : code;
}

function publicRoom(room) {
  const currentQuestion = room.currentQuestion
    ? {
        ...room.currentQuestion,
        prompt: personalizePrompt(room.currentQuestion.prompt, room.currentTargetPlayer?.name)
      }
    : null;
  const result = room.result
    ? {
        ...room.result,
        question: {
          ...room.result.question,
          prompt: personalizePrompt(room.result.question.prompt, room.result.targetPlayerName)
        }
      }
    : null;

  return {
    code: room.code,
    mode: room.mode,
    status: room.status,
    round: room.round,
    maxRounds: room.maxRounds,
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      score: player.score,
      connected: player.connected
    })),
    currentQuestion,
    answeredPlayerIds: Object.keys(room.answers || {}),
    readyPlayerIds: Object.keys(room.ready || {}),
    result,
    history: room.history
  };
}

function normalizeAnswer(value) {
  return String(value || "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ");
}

const VOWELS = "aeıioöuü";
const BACK_VOWELS = "aıou";

function cleanPlayerName(name) {
  return String(name || "Oyuncu").trim() || "Oyuncu";
}

function lastVowelOf(name) {
  const letters = cleanPlayerName(name).toLocaleLowerCase("tr-TR").split("").reverse();
  return letters.find((letter) => VOWELS.includes(letter)) || "u";
}

function endsWithVowel(name) {
  const last = cleanPlayerName(name).toLocaleLowerCase("tr-TR").slice(-1);
  return VOWELS.includes(last);
}

function narrowSuffixVowel(name) {
  const lastVowel = lastVowelOf(name);
  if (lastVowel === "o" || lastVowel === "u") return "u";
  if (lastVowel === "ö" || lastVowel === "ü") return "ü";
  return "i";
}

function possessiveName(name) {
  const cleanName = cleanPlayerName(name);
  const connector = endsWithVowel(cleanName) ? "n" : "";
  const suffix = `${connector}${narrowSuffixVowel(cleanName)}n`;
  return `${cleanName}'${suffix}`;
}

function objectName(name) {
  const cleanName = cleanPlayerName(name);
  const connector = endsWithVowel(cleanName) ? "y" : "";
  const suffix = `${connector}${narrowSuffixVowel(cleanName)}`;
  return `${cleanName}'${suffix}`;
}

function dativeName(name) {
  const cleanName = cleanPlayerName(name);
  const connector = endsWithVowel(cleanName) ? "y" : "";
  const suffix = `${connector}${BACK_VOWELS.includes(lastVowelOf(cleanName)) ? "a" : "e"}`;
  return `${cleanName}'${suffix}`;
}

function ablativeName(name) {
  const cleanName = cleanPlayerName(name);
  const suffix = BACK_VOWELS.includes(lastVowelOf(cleanName)) ? "dan" : "den";
  return `${cleanName}'${suffix}`;
}

function personalizePrompt(prompt, targetName) {
  if (!targetName) return prompt;
  const name = String(targetName).trim() || "Oyuncu";
  const owned = possessiveName(name);
  const object = objectName(name);
  const dative = dativeName(name);
  const ablative = ablativeName(name);
  let text = String(prompt);

  const replacements = [
    [/^En sevdigi /i, `${owned} en sevdigi `],
    [/^En sevmedigi /i, `${owned} en sevmedigi `],
    [/^Asla hayir diyemeyecegi /i, `${owned} asla hayir diyemeyecegi `],
    [/^Cocuklugundan beri sevdigi /i, `${owned} cocuklugundan beri sevdigi `],
    [/^Sevdigi ama /i, `${owned} sevdigi ama `],
    [/^Kendi icin /i, `${name} kendi icin `],
    [/^Kendisinde /i, `${name} kendisinde `],
    [/^Kendisi icin /i, `${name} kendisi icin `],
    [/^Telefonu /i, `${owned} telefonu `],
    [/^Hayatinda /i, `${owned} hayatinda `],
    [/^Yaninda /i, `${owned} yaninda `],
    [/^Yolculukta /i, `${name} yolculukta `],
    [/^Sahneye /i, `${name} sahneye `],
    [/^Film gecesinde /i, `${name} film gecesinde `],
    [/^Hafta sonu /i, `${name} hafta sonu `],
    [/^Karaoke /i, `${name} karaoke `],
    [/^Tatil /i, `${name} tatil `],
    [/^Tatil tercihi /i, `${owned} tatil tercihi `],
    [/^Kamp fikrine /i, `${name} kamp fikrine `],
    [/^Valiz hazirlama /i, `${owned} valiz hazirlama `],
    [/^Kahvalti /i, `${owned} kahvalti `],
    [/^Kahvesini /i, `${name} kahvesini `],
    [/^Disaridan /i, `${name} disaridan `],
    [/^Restoranda /i, `${name} restoranda `],
    [/^Odasinin veya masasinin /i, `${owned} odasinin veya masasinin `],
    [/^Uyku duzeni /i, `${owned} uyku duzeni `],
    [/^Plan yapma tarzi /i, `${owned} plan yapma tarzi `],
    [/^Mesajlara genelde /i, `${name} mesajlara genelde `],
    [/^Stresliyken /i, `${name} stresliyken `],
    [/^Tartismada genelde /i, `${name} tartismada genelde `],
    [/^Elestiri aldiginda /i, `${name} elestiri aldiginda `],
    [/^Yeni insanlarla tanisirken /i, `${name} yeni insanlarla tanisirken `],
    [/^Surprizlere /i, `${name} surprizlere `],
    [/^Risk almayi /i, `${name} risk almayi `],
    [/^Yardim isteme konusunda /i, `${name} yardim isteme konusunda `],
    [/^Sorumluluk alma konusunda /i, `${name} sorumluluk alma konusunda `],
    [/^Bos bir gunde /i, `${name} bos bir gunde `],
    [/^Kalabalik ortamda /i, `${name} kalabalik ortamda `],
    [/^Bir anda /i, `${name} bir anda `],
    [/^Bir gun boyunca /i, `${name} bir gun boyunca `],
    [/^Bir oyunda /i, `${name} bir oyunda `],
    [/^Bir restoranda /i, `${name} bir restoranda `],
    [/^Bir uygulama /i, `${name} bir uygulama `],
    [/^Bir sihirli /i, `${name} bir sihirli `],
    [/^Gorunmez olsa /i, `${name} gorunmez olsa `],
    [/^Yanlislikla /i, `${name} yanlislikla `],
    [/^Yemek yaparken /i, `${name} yemek yaparken `],
    [/^Kotu bir gunde /i, `${name} kotu bir gunde `],
    [/^Daha cok /i, `${name} daha cok `],
    [/^Daha çok /i, `${name} daha çok `]
  ];

  for (const [pattern, replacement] of replacements) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }

  text = text
    .replace(/^Onun hakkinda /i, `${name} hakkinda `)
    .replace(/^Onunla ilgili /i, `${name} ile ilgili `)
    .replace(/^Onunla /i, `${name} ile `)
    .replace(/^Onun icin /i, `${name} icin `)
    .replace(/^Onun adina /i, `${name} adina `)
    .replace(/^Onu /i, `${object} `)
    .replace(/^Onun /i, `${owned} `)
    .replace(/^Ona /i, `${dative} `)
    .replace(/^Ondan /i, `${ablative} `)
    .replace(/^O /i, `${name} `);

  text = text
    .replace(/\bonunla\b/gi, `${name} ile`)
    .replace(/\bonun\b/gi, owned)
    .replace(/\bona\b/gi, dative)
    .replace(/\bondan\b/gi, ablative)
    .replace(/\bonu\b/gi, object);

  return text === prompt ? `${name}: ${prompt}` : text;
}

function answersMatch(answers) {
  const values = Object.values(answers).map((answer) => normalizeAnswer(answer.value));
  if (values.length < 2) return false;
  return values[0] === values[1];
}

function questionKey(question) {
  return `${question.id}:${normalizeAnswer(question.prompt)}`;
}

function pickNextQuestion(room) {
  const asked = room.askedQuestionKeys || new Set();
  const available = questionBank.filter((question) => question.modes.includes(room.mode) && !asked.has(questionKey(question)));
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
}

function emitRoom(room) {
  io.to(room.code).emit("room:update", publicRoom(room));
}

function nextRound(room) {
  if (!room.askedQuestionKeys) room.askedQuestionKeys = new Set();

  if (room.round >= room.maxRounds) {
    room.status = "finished";
    room.currentQuestion = null;
    room.result = null;
    emitRoom(room);
    return;
  }

  const nextQuestion = pickNextQuestion(room);
  if (!nextQuestion) {
    room.status = "finished";
    room.currentQuestion = null;
    room.result = null;
    emitRoom(room);
    return;
  }

  room.round += 1;
  room.askedQuestionKeys.add(questionKey(nextQuestion));
  room.currentQuestion = nextQuestion;
  room.currentTargetPlayer = room.players[(room.round - 1) % room.players.length] || room.players[0];
  room.answers = {};
  room.ready = {};
  room.result = null;
  room.status = "playing";
  emitRoom(room);
}

function finishRound(room) {
  const matched = answersMatch(room.answers);
  if (matched) {
    room.players.forEach((player) => {
      player.score += 1;
    });
  }

  room.result = {
    matched,
    question: room.currentQuestion,
    targetPlayerName: room.currentTargetPlayer?.name,
    answers: room.players.map((player) => ({
      playerId: player.id,
      playerName: player.name,
      value: room.answers[player.id]?.value || ""
    }))
  };
  room.history.unshift(room.result);
  room.status = "revealing";
  room.ready = {};
  emitRoom(room);
}

function findPlayer(room, socketId) {
  return room.players.find((player) => player.socketId === socketId);
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    env: NODE_ENV,
    rooms: rooms.size,
    questions: questionBank.length,
    uptime: Math.round(process.uptime())
  });
});

if (fs.existsSync(path.join(appRoot, "dist"))) {
  app.use(
    express.static(path.join(appRoot, "dist"), {
      etag: true,
      maxAge: "1y",
      immutable: true,
      setHeaders(res, filePath) {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      }
    })
  );
  app.get("*", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(appRoot, "dist", "index.html"));
  });
}

io.on("connection", (socket) => {
  socket.on("room:create", ({ name, mode = "friend" }, callback) => {
    const code = makeRoomCode();
    const room = {
      code,
      mode,
      status: "waiting",
      round: 0,
      maxRounds: MAX_ROUNDS,
      players: [{ id: socket.id, socketId: socket.id, name: name || "Oyuncu 1", score: 0, connected: true }],
      askedQuestionKeys: new Set(),
      currentQuestion: null,
      answers: {},
      result: null,
      history: []
    };
    rooms.set(code, room);
    socket.join(code);
    callback?.({ ok: true, room: publicRoom(room), playerId: socket.id });
    emitRoom(room);
  });

  socket.on("room:join", ({ code, name }, callback) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room) {
      callback?.({ ok: false, error: "Oda bulunamadi." });
      return;
    }
    if (room.players.length >= 2 && !room.players.some((player) => player.id === socket.id)) {
      callback?.({ ok: false, error: "Bu oda dolu." });
      return;
    }

    let player = room.players.find((existing) => existing.id === socket.id);
    if (!player) {
      player = { id: socket.id, socketId: socket.id, name: name || `Oyuncu ${room.players.length + 1}`, score: 0, connected: true };
      room.players.push(player);
    } else {
      player.socketId = socket.id;
      player.connected = true;
      player.name = name || player.name;
    }

    socket.join(room.code);
    callback?.({ ok: true, room: publicRoom(room), playerId: player.id });
    emitRoom(room);

    if (room.players.length === 2 && room.status === "waiting") {
      setTimeout(() => nextRound(room), 650);
    }
  });

  socket.on("answer:submit", ({ code, value }, callback) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room || room.status !== "playing") {
      callback?.({ ok: false, error: "Bu tur cevap kabul etmiyor." });
      return;
    }
    const player = findPlayer(room, socket.id);
    if (!player) {
      callback?.({ ok: false, error: "Oyuncu bulunamadi." });
      return;
    }

    room.answers[player.id] = { value: String(value || "").trim(), at: Date.now() };
    callback?.({ ok: true });

    if (Object.keys(room.answers).length >= room.players.length) {
      finishRound(room);
    } else {
      emitRoom(room);
    }
  });

  socket.on("round:next", ({ code }) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room || room.status !== "revealing") return;
    const player = findPlayer(room, socket.id);
    if (!player) return;

    room.ready = room.ready || {};
    room.ready[player.id] = true;

    if (Object.keys(room.ready).length >= room.players.length) {
      nextRound(room);
    } else {
      emitRoom(room);
    }
  });

  socket.on("room:restart", ({ code }) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room) return;
    room.round = 0;
    room.players.forEach((player) => {
      player.score = 0;
    });
    room.history = [];
    room.result = null;
    nextRound(room);
  });

  socket.on("disconnect", () => {
    for (const room of rooms.values()) {
      const player = findPlayer(room, socket.id);
      if (!player) continue;
      player.connected = false;
      emitRoom(room);
      if (room.players.every((roomPlayer) => !roomPlayer.connected)) {
        setTimeout(() => {
          const fresh = rooms.get(room.code);
          if (fresh && fresh.players.every((roomPlayer) => !roomPlayer.connected)) rooms.delete(room.code);
        }, 1000 * 60 * 10);
      }
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Relationship game server running on http://${HOST}:${PORT}`);
});
