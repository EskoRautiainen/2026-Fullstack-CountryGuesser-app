import { useState, useEffect, useRef } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { Link } from "react-router-dom";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { GameHud } from "./GameHud";
import ZoomControls from "./ZoomControls";
import playSound from "../playSound";
import { loadGeoData } from "../geoData";
import { REGION_VIEW, ROUNDS, MAX_GUESSES, REVEAL_MS, roundPoints, finalScore, shuffle } from "../game";
import "./Game.css";

const MIN_ZOOM = 1;
const MAX_ZOOM = 12; // Close enough to click small countries such as Malta or Luxembourg
const ZOOM_STEP = 1.5;

// Pan with the left or middle mouse button. Wheel events report button 0 and touch events have no button.
const isPanZoomEvent = (e) => !e.ctrlKey && (!e.button || e.button === 1);

// A middle click would otherwise start the browser's autoscroll
const preventAutoscroll = (e) => { if (e.button === 1) e.preventDefault(); };

// Map colours, defined with the rest of the palette in index.css
const COLORS = {
  country: "var(--land)",
  hover: "var(--accent-soft)",
  correct: "var(--good)",
  wrong: "var(--bad)",
  reveal: "var(--accent)",
};

const flagUrl = (code) => `/flags/${code}.png`;

// The country of a map shape, matched by its ISO 3166-1 alpha-2 code, so a click anywhere in the world can be named.
// Countries of the region keep the name the API gives them. Shapes that belong to no country (code "-99", such as
// Bir Tawil) are told apart by name and have no flag.
function countryOf(geo, regionCountries) {
  const { name, "ISO3166-1-Alpha-2": isoCode } = geo.properties;
  if (isoCode === "-99") return { code: name, name, flag: null };

  const code = isoCode.toLowerCase(); // Lower case like the API codes and the flag file names
  return regionCountries.find(c => c.code === code) ?? { code, name, flag: flagUrl(code) };
}

// --------------------------------------------------------------------------------------------------------------------
//        GAME STATE
// --------------------------------------------------------------------------------------------------------------------
function Game({ gameConfig }) {
  const [geoData, setGeoData] = useState(null);                                 // world map from /public
  const [allCountries, setAllCountries] = useState([]);                         // countries of the region, with flags
  const [targetCountries, setTargetCountries] = useState([]);                   // countries to find, in order
  const [currentIndex, setCurrentIndex] = useState(0);                          // current round
  const [attempt, setAttempt] = useState(MAX_GUESSES);                          // guesses left this round
  const [score, setScore] = useState(0);                                        // number of correct guesses
  const [points, setPoints] = useState(0);                                      // round points; see shownPoints
  const [time, setTime] = useState(0);                                          // seconds played
  const [gameOver, setGameOver] = useState(false);
  const [lastGuess, setLastGuess] = useState(null);                             // { id, country, isCorrect, guessesLeft }
  const [revealAnswer, setRevealAnswer] = useState(null);                       // code of the country shown after the last wrong guess
  const [position, setPosition] = useState(REGION_VIEW[gameConfig.region]);    // map centre and zoom
  const [playerName, setPlayerName] = useState("");                             // name typed on the game-over card
  const [saveState, setSaveState] = useState("idle");                           // idle | saving | saved | error
  const [loadFailed, setLoadFailed] = useState(false);                          // the map or the countries did not load

  const currentTarget = targetCountries[currentIndex];
  const isLoaded = geoData !== null && targetCountries.length > 0;

  // The timer stops when the game ends, so the final score, the time shown and the time saved all use the same seconds
  const shownPoints = gameOver ? finalScore(points, time) : points;

// --------------------------------------------------------------------------------------------------------------------
//        LOAD DATA AND SELECT TARGET COUNTRIES
// --------------------------------------------------------------------------------------------------------------------
  // Each effect ignores its result if the screen was left (or the effect re-ran) before the request finished
  useEffect(() => {
    let ignore = false;
    loadGeoData()
      .then(data => { if (!ignore) setGeoData(data); })
      .catch(err => {
        console.error("Failed to load GeoJSON:", err);
        if (!ignore) setLoadFailed(true);
      });
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function fetchCountries() {
      try {
        const res = await fetch(`/api/${gameConfig.region}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const countries = (await res.json()).map(country => ({
          ...country,
          flag: flagUrl(country.code),
        }));
        if (ignore) return;

        setAllCountries(countries);
        setTargetCountries(shuffle(countries).slice(0, ROUNDS[gameConfig.difficulty] ?? ROUNDS.easy));
      } catch (err) {
        console.error("Failed to load countries:", err);
        if (!ignore) setLoadFailed(true);
      }
    }
    fetchCountries();
    return () => { ignore = true; };
  }, [gameConfig]);

  // Cancel a pending answer reveal when the screen is left
  const revealTimer = useRef(null);
  useEffect(() => () => clearTimeout(revealTimer.current), []);

// --------------------------------------------------------------------------------------------------------------------
//        TIMER
// --------------------------------------------------------------------------------------------------------------------
  useEffect(() => {
    if (!isLoaded || gameOver) return; // Runs only while the game is playable

    const interval = setInterval(() => setTime(prev => prev + 1), 1000);
    return () => clearInterval(interval);
  }, [isLoaded, gameOver]);

// --------------------------------------------------------------------------------------------------------------------
//        ZOOM
// --------------------------------------------------------------------------------------------------------------------
  const handleZoomIn = () =>
    setPosition(pos => ({ ...pos, zoom: Math.min(pos.zoom * ZOOM_STEP, MAX_ZOOM) }));

  const handleZoomOut = () =>
    setPosition(pos => ({ ...pos, zoom: Math.max(pos.zoom / ZOOM_STEP, MIN_ZOOM) }));

// --------------------------------------------------------------------------------------------------------------------
//        ROUNDS
// --------------------------------------------------------------------------------------------------------------------
  // newPoints: the round points total including the round that just ended
  function nextRound(newPoints) {
    setPoints(newPoints);
    if (currentIndex + 1 < targetCountries.length) {
      setCurrentIndex(currentIndex + 1);
      setAttempt(MAX_GUESSES);
      return;
    }

    // Last round: the player saves the result from the game-over card
    setGameOver(true);
  }

  const handleClickCountry = (country) => {
    // Ignore clicks after the game ends, before the targets load, and while the answer is revealed (0 guesses left)
    if (gameOver || !currentTarget || attempt === 0) return;

    const guessesLeft = attempt - 1;
    const isCorrect = country.code === currentTarget.code;

    setAttempt(guessesLeft);
    // id replays the HUD toast. guessesLeft is kept with the guess: the live count resets when the next round starts.
    setLastGuess(prev => ({ id: (prev?.id ?? 0) + 1, country, isCorrect, guessesLeft }));
    playSound(isCorrect);

    if (isCorrect) {
      setScore(prev => prev + 1);
      nextRound(points + roundPoints(attempt));
    } else if (guessesLeft === 0) {
      // Out of guesses: show the correct country, then move on with no points
      setRevealAnswer(currentTarget.code);
      revealTimer.current = setTimeout(() => {
        setRevealAnswer(null);
        nextRound(points);
      }, REVEAL_MS);
    }
  };

// --------------------------------------------------------------------------------------------------------------------
//        SAVE SCORE (from the game-over card)
// --------------------------------------------------------------------------------------------------------------------
  const savedName = playerName.trim() || "Anonymous";

  async function saveScore(e) {
    e.preventDefault();
    if (saveState === "saving" || saveState === "saved") return; // Protect against double POST
    setSaveState("saving");

    try {
      const res = await fetch("/api/gamedata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          points: shownPoints,
          mode: gameConfig.mode,
          region: gameConfig.region,
          difficulty: gameConfig.difficulty,
          username: savedName,
          time,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSaveState("saved");
    } catch (err) {
      console.error("Failed to save game:", err);
      setSaveState("error"); // Keep the form so the player can try again
    }
  }

// --------------------------------------------------------------------------------------------------------------------
//        RENDER
// --------------------------------------------------------------------------------------------------------------------
  // Fill colour of a country: the revealed answer in the accent colour, the last guess green or orange
  function fillFor(code) {
    if (revealAnswer === code) return COLORS.reveal;
    if (lastGuess?.country.code === code) return lastGuess.isCorrect ? COLORS.correct : COLORS.wrong;
    return null;
  }

  return (
    <div className="game">
      <GameHud
        points={shownPoints}
        time={time}
        score={score}
        targetCountries={targetCountries}
        currentIndex={currentIndex}
        currentTarget={currentTarget}
        lastGuess={lastGuess}
        attempt={attempt}
        mode={gameConfig.mode}
      />

      {/* Capture phase: d3-zoom stops the mousedown from bubbling up to React */}
      <div className="map" onMouseDownCapture={preventAutoscroll}>
        {/* "slice" fills the whole box with the map. With the default "meet", the margins beside it ignored the mouse. */}
        <ComposableMap projectionConfig={{ scale: 150 }} preserveAspectRatio="xMidYMid slice"
          style={{ width: "100%", height: "100%" }}>
          <ZoomableGroup
            center={position.coordinates}
            zoom={position.zoom}
            minZoom={MIN_ZOOM} // Same limits for the mouse wheel / pinch as for the buttons
            maxZoom={MAX_ZOOM}
            filterZoomEvent={isPanZoomEvent}
            onMoveEnd={setPosition}
          >
            <Geographies geography={geoData}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const country = countryOf(geo, allCountries);
                  const fill = fillFor(country.code);
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      onClick={() => handleClickCountry(country)}
                      style={{
                        default: { fill: fill ?? COLORS.country, outline: "none" },
                        hover: { fill: fill ?? COLORS.hover, outline: "none" },
                        pressed: { fill: COLORS.wrong, outline: "none" },
                      }}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>

        {loadFailed ? (
          <p className="map-status" role="alert">
            The game could not be loaded. Check that the server is running, then reload the page.
          </p>
        ) : !geoData && <p className="map-status">Loading the map…</p>}

        <ZoomControls onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} />

        {gameOver && (
          <div className="game-over" role="dialog" aria-labelledby="game-over-title">
            <div className="game-over-card">
              <p id="game-over-title" className="hud-label">Game over</p>
              <p className="final-points">{shownPoints} <small>pts</small></p>
              <p className="final-detail">{score} of {targetCountries.length} correct in {time} seconds</p>

              {saveState === "saved" ? (
                <p className="save-done">Saved as {savedName}</p>
              ) : (
                <form className="save-form" onSubmit={saveScore}>
                  <TextField label="Your name" placeholder="Anonymous" size="small" fullWidth autoFocus
                    value={playerName}
                    disabled={saveState === "saving"}
                    slotProps={{ htmlInput: { maxLength: 30 } }} // Same limit as the backend validation
                    onChange={(e) => setPlayerName(e.target.value)} />
                  <Button type="submit" variant="contained" fullWidth disabled={saveState === "saving"}>
                    Save score
                  </Button>
                  {saveState === "error" && <p className="save-error" role="alert">Couldn't save. Try again.</p>}
                </form>
              )}

              <div className="game-over-actions">
                <Button component={Link} to="/" variant={saveState === "saved" ? "contained" : "outlined"}>Play again</Button>
                <Button component={Link} to="/scores" variant="outlined">Scores</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Game;
