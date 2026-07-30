import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import { Copy, Gamepad2, Link2, LogIn, RefreshCcw, Sparkles, Users } from "lucide-react";
import "./styles.css";

const socketUrl =
  import.meta.env.VITE_SOCKET_URL ||
  ((window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") && window.location.port !== "3001"
    ? "http://localhost:3001"
    : undefined);
const socket = io(socketUrl);

const modes = [
  { id: "friend", label: "Arkadas" },
  { id: "partner", label: "Sevgili" },
  { id: "family", label: "Aile" }
];

function getInitialCode() {
  const params = new URLSearchParams(window.location.search);
  return (params.get("room") || "").toUpperCase();
}

function CursorGlow() {
  const glowRef = useRef(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return undefined;

    const moveGlow = (clientX, clientY) => {
      glow.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
    };

    const handlePointerMove = (event) => {
      moveGlow(event.clientX, event.clientY);
      glow.classList.add("is-active");
    };

    moveGlow(window.innerWidth / 2, window.innerHeight / 2);
    window.addEventListener("pointermove", handlePointerMove);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return <div className="cursorGlow" ref={glowRef} aria-hidden="true" />;
}

function DogMascot() {
  const dogRef = useRef(null);

  useEffect(() => {
    const dog = dogRef.current;
    if (!dog) return undefined;

    const lookAt = (clientX, clientY) => {
      const rect = dog.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = Math.max(-1, Math.min(1, (clientX - centerX) / 240));
      const deltaY = Math.max(-1, Math.min(1, (clientY - centerY) / 180));
      dog.style.setProperty("--look-x", `${deltaX * 7}px`);
      dog.style.setProperty("--look-y", `${deltaY * 5}px`);
      dog.classList.add("is-looking");
      window.clearTimeout(dog._settleTimer);
      dog._settleTimer = window.setTimeout(() => dog.classList.remove("is-looking"), 500);
    };

    const handlePointerMove = (event) => lookAt(event.clientX, event.clientY);
    const handleTouchMove = (event) => {
      const touch = event.touches[0];
      if (touch) lookAt(touch.clientX, touch.clientY);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.clearTimeout(dog._settleTimer);
    };
  }, []);

  return (
    <div className="dogMascot" ref={dogRef} aria-hidden="true">
      <svg className="corgiSvg" viewBox="0 0 260 190" role="img">
        <path className="dogGround" d="M25 164h205" />
        <path className="dogTailSvg" d="M213 102c22-10 23-34 7-20-6 5-5 13-2 20" />
        <path className="dogBodySvg" d="M90 94c19-15 86-15 111 5 20 16 17 46 9 65H87c-8-21-9-54 3-70z" />
        <path className="dogBellySvg" d="M86 119c15 3 35 16 46 45H82c-7-15-7-33 4-45z" />
        <path className="dogLeg back" d="M185 129c-6 11-5 24 1 35h23c-8-12-8-25-3-37" />
        <path className="dogLeg front" d="M102 126c-8 11-10 25-6 38h24c-5-12-2-26 8-38" />
        <path className="dogHeadSvg" d="M61 74c9-28 45-36 69-17 18 15 18 43 5 58-17 20-55 17-70-4-7-10-8-24-4-37z" />
        <path className="dogEarSvg left" d="M63 78c-24-44-3-85 18-53 10 16 12 36 7 56" />
        <path className="dogEarSvg right" d="M107 70c6-50 39-59 41-18 1 18-7 34-22 45" />
        <path className="dogInnerEar left" d="M70 60c-9-22-4-39 7-23 6 9 7 21 4 34" />
        <path className="dogInnerEar right" d="M119 64c4-22 16-32 18-15 1 9-4 19-13 28" />
        <path className="dogChestSvg" d="M63 89c22 7 40 27 49 75H73c-16-19-22-51-10-75z" />
        <path className="dogMuzzleSvg" d="M95 92c13-10 34-6 45 7 1 20-20 31-40 20-12-7-15-19-5-27z" />
        <path className="dogSmileSvg" d="M95 104c10 20 37 21 51 6" />
        <path className="dogTongueSvg" d="M121 122c3 14 18 13 19-2-6 3-12 4-19 2z" />
        <circle className="dogEyeWhite left" cx="88" cy="79" r="13" />
        <circle className="dogEyeWhite right" cx="119" cy="80" r="10" />
        <circle className="dogPupil left" cx="91" cy="82" r="4.8" />
        <circle className="dogPupil right" cx="122" cy="83" r="4.4" />
        <circle className="dogEyeSpark left" cx="89" cy="79" r="1.5" />
        <circle className="dogEyeSpark right" cx="120" cy="80" r="1.3" />
        <path className="dogNoseSvg" d="M136 95c16 5 19 18 8 26-12 8-30 2-29-11 1-10 10-18 21-15z" />
        <path className="dogMouthLine" d="M123 118c2 8 9 12 17 9" />
      </svg>
    </div>
  );
}

function App() {
  const [screen, setScreen] = useState(getInitialCode() ? "join" : "home");
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState(getInitialCode());
  const [mode, setMode] = useState("friend");
  const [room, setRoom] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const me = useMemo(() => room?.players.find((player) => player.id === playerId), [room, playerId]);
  const other = useMemo(() => room?.players.find((player) => player.id !== playerId), [room, playerId]);
  const hasAnswered = Boolean(room?.answeredPlayerIds?.includes(playerId));
  const isReady = Boolean(room?.readyPlayerIds?.includes(playerId));

  useEffect(() => {
    socket.on("room:update", (nextRoom) => {
      setRoom(nextRoom);
      setScreen("game");
    });
    socket.on("connect", () => setError(""));
    socket.on("connect_error", () => setError("Sunucuya baglanilamadi. Server acik mi?"));

    return () => {
      socket.off("room:update");
      socket.off("connect");
      socket.off("connect_error");
    };
  }, []);

  function notify(message) {
    setToast(message);
    setTimeout(() => setToast(""), 1800);
  }

  function createRoom() {
    setError("");
    socket.emit("room:create", { name: name.trim() || "Oyuncu 1", mode }, (response) => {
      if (!response?.ok) {
        setError(response?.error || "Oda olusturulamadi.");
        return;
      }
      setPlayerId(response.playerId);
      setRoom(response.room);
      setScreen("game");
      const url = `${window.location.origin}${window.location.pathname}?room=${response.room.code}`;
      window.history.replaceState(null, "", `?room=${response.room.code}`);
      navigator.clipboard?.writeText(url).then(() => notify("Davet linki kopyalandi"));
    });
  }

  function joinRoom() {
    setError("");
    socket.emit("room:join", { code: joinCode.trim().toUpperCase(), name: name.trim() || "Oyuncu 2" }, (response) => {
      if (!response?.ok) {
        setError(response?.error || "Odaya girilemedi.");
        return;
      }
      setPlayerId(response.playerId);
      setRoom(response.room);
      setScreen("game");
      window.history.replaceState(null, "", `?room=${response.room.code}`);
    });
  }

  function submitAnswer(value) {
    const finalValue = String(value || "").trim();
    if (!finalValue || !room) return;
    socket.emit("answer:submit", { code: room.code, value: finalValue }, (response) => {
      if (!response?.ok) setError(response?.error || "Cevap gonderilemedi.");
      else notify("Cevap gonderildi");
    });
  }

  function copyInvite() {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    navigator.clipboard?.writeText(url).then(() => notify("Link kopyalandi"));
  }

  if (screen !== "game") {
    return (
      <main className="shell">
        {screen === "home" && <CursorGlow />}
        {screen === "home" && <DogMascot />}
        <div className="creatorCredit">Yapan Atalay Aksoy</div>
        <section className="hero">
          <div className="heroTop">
            <div className="pill">
              <Users size={16} />
              2 kisilik online oyun
            </div>
            <div className="brand">
              <Gamepad2 size={26} />
              <span>Ne Kadar Taniyorsun?</span>
            </div>
          </div>

          <div className="heroGrid">
            <div className="intro">
              <span className="introBadge">Canli karsilikli test</span>
              <h1>Var misin teste?</h1>
              <p>Odayi kur, linki gonder, cevaplar ayni anda acilsin.</p>
              <div className="funStack" aria-hidden="true">
                <span>Sacma komik sorular</span>
                <span>Ayni anda cevaplar</span>
                <span>10 tur kapisma</span>
              </div>
            </div>

            <div className="panel">
              <label className="field">
                <span>Adin</span>
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Mesela Atakan" maxLength={24} />
              </label>

              {screen === "home" ? (
                <>
                  <div className="modeGrid">
                    {modes.map((item) => (
                      <button key={item.id} className={mode === item.id ? "mode active" : "mode"} onClick={() => setMode(item.id)}>
                        <strong>{item.label}</strong>
                      </button>
                    ))}
                  </div>
                  <button className="primary" onClick={createRoom}>
                    <Sparkles size={19} />
                    Oda Olustur
                  </button>
                  <button className="secondary" onClick={() => setScreen("join")}>
                    <LogIn size={19} />
                    Odaya Katil
                  </button>
                </>
              ) : (
                <>
                  <label className="field">
                    <span>Oda kodu</span>
                    <input value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} placeholder="ABCDE" maxLength={5} />
                  </label>
                  <button className="primary" onClick={joinRoom}>
                    <LogIn size={19} />
                    Oyuna Gir
                  </button>
                  <button className="secondary" onClick={() => setScreen("home")}>
                    Oda Olusturmak Istiyorum
                  </button>
                </>
              )}

              {error && <div className="error">{error}</div>}
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="gameShell">
      <div className="creatorCredit">Yapan Atalay Aksoy</div>
      {toast && <div className="toast">{toast}</div>}
      <header className="topbar">
        <div>
          <span className="eyebrow">Oda</span>
          <button className="roomCode" onClick={copyInvite} title="Davet linkini kopyala">
            <Link2 size={17} />
            {room.code}
          </button>
        </div>
        <button className="iconButton" onClick={copyInvite} title="Davet linkini kopyala">
          <Copy size={18} />
        </button>
      </header>

      <section className="scoreboard">
        {room.players.map((player) => (
          <div key={player.id} className={player.id === playerId ? "playerCard me" : "playerCard"}>
            <div>
              <strong>{player.name}</strong>
              <span>{player.connected ? "Cevrimici" : "Koptu"}</span>
            </div>
            <b>{player.score}</b>
          </div>
        ))}
        {room.players.length < 2 && <div className="waitingSlot">Ikinci oyuncu bekleniyor...</div>}
      </section>

      {room.status === "waiting" && (
        <section className="stage">
          <div className="questionBox" key="waiting">
            <span className="category">Davet linki hazir</span>
            <h2>Arkadasina oda linkini gonder.</h2>
            <p className="muted">Odaya ikinci kisi girince oyun otomatik baslayacak.</p>
            <button className="primary compact" onClick={copyInvite}>
              <Copy size={18} />
              Linki Kopyala
            </button>
          </div>
        </section>
      )}

      {room.status === "playing" && room.currentQuestion && (
        <section className="stage">
          <div className="roundLine">
            <span>Tur {room.round}/{room.maxRounds}</span>
            <span>{other ? `${other.name} bekleniyor` : "Rakip bekleniyor"}</span>
          </div>
          <div className="questionBox" key={room.currentQuestion.id}>
            <span className="category">{room.currentQuestion.category}</span>
            <h2>{room.currentQuestion.prompt}</h2>

            <div className="answersGrid">
              {room.currentQuestion.options.map((option) => (
                <button key={option} disabled={hasAnswered} onClick={() => submitAnswer(option)}>
                  {option}
                </button>
              ))}
            </div>
            {hasAnswered && <p className="locked">Cevabin kilitlendi. Simdi diger oyuncu bekleniyor.</p>}
          </div>
        </section>
      )}

      {room.status === "revealing" && room.result && (
        <section className="stage">
          <div key={`${room.result.question.id}-result`} className={room.result.matched ? "reveal matched" : "reveal missed"}>
            <span className="category">{room.result.question.category}</span>
            <h2>{room.result.matched ? "Ayni cevap!" : "Cevaplar acildi"}</h2>
            <p>{room.result.question.prompt}</p>
            <div className="answerReveal">
              {room.result.answers.map((item) => (
                <div key={item.playerId}>
                  <span>{item.playerName}</span>
                  <strong>{item.value || "Bos"}</strong>
                </div>
              ))}
            </div>
            <button
              className={room.result.matched ? "primary compact matchedButton" : "primary compact missedButton"}
              disabled={isReady}
              onClick={() => socket.emit("round:next", { code: room.code })}
            >
              {room.round >= room.maxRounds ? "Sonucu Goster" : "Sonraki Soru"}
            </button>
            {isReady && <p className="locked">Diger oyuncu bekleniyor...</p>}
          </div>
        </section>
      )}

      {room.status === "finished" && (
        <section className="stage">
          <div className="finalBox">
            <span className="category">Final</span>
            <h2>{room.players.length === 2 && room.players[0].score === room.players[1].score ? "Berabere ama muhabbet kazandi." : "Oyun bitti!"}</h2>
            <div className="finalScores">
              {room.players.map((player) => (
                <div key={player.id}>
                  <span>{player.name}</span>
                  <strong>{player.score}/{room.maxRounds}</strong>
                </div>
              ))}
            </div>
            <button className="primary compact" onClick={() => socket.emit("room:restart", { code: room.code })}>
              <RefreshCcw size={18} />
              Yeniden Oyna
            </button>
          </div>
        </section>
      )}

      {error && <div className="error floating">{error}</div>}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
