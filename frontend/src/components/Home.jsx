import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Button from "@mui/material/Button";
import Globe from "./Globe";
import { loadGeoData } from "../geoData";
import { DEFAULT_SETTINGS, MAX_GUESSES, ROUNDS } from "../game";

// One segmented control per setting: [state key, label, options as [value, text, detail]]
const SETTINGS = [
  ["region", "Region", [["europe", "Europe"], ["africa", "Africa"], ["asia", "Asia"]]],
  ["difficulty", "Difficulty", [
    ["easy", "Easy", `${ROUNDS.easy} countries`],
    ["hard", "Hard", `${ROUNDS.hard} countries`],
  ]],
  ["mode", "Clues", [["nameflag", "Name and flag"], ["flag", "Flag only"]]],
];

// --------------------------------------------------------------------------------------------------------------------
//        GAME SETUP SCREEN
// --------------------------------------------------------------------------------------------------------------------
function Home({ setGameConfig }) {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  // Start downloading the game map now, so the game opens without waiting. A failure is reported by the game.
  useEffect(() => { loadGeoData().catch(() => {}); }, []);

  // The player's name is asked on the game-over card
  const startGame = (e) => {
    e.preventDefault();
    setGameConfig(settings);
    navigate("/play");
  };

  return (
    <div className="home">
      <form className="home-setup" onSubmit={startGame}>
        <h1>GeoGuesser</h1>
        <p className="home-intro">
          Find countries on a blank world map. You get {MAX_GUESSES} guesses for each one, and fewer guesses
          and a faster time score more points.
        </p>

        {SETTINGS.map(([key, label, options]) => (
          <div key={key} className="home-setting">
            <span id={`${key}-label`}>{label}</span>
            <ToggleButtonGroup
              exclusive fullWidth size="small" color="primary"
              aria-labelledby={`${key}-label`}
              value={settings[key]}
              // Clicking the selected option gives null: keep the current choice
              onChange={(_, value) => value && setSettings(s => ({ ...s, [key]: value }))}
            >
              {options.map(([value, text, detail]) => (
                <ToggleButton key={value} value={value}>
                  {text}
                  {detail && <small>{detail}</small>}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        ))}

        <Button type="submit" variant="contained" size="large" fullWidth autoFocus>
          Start game
        </Button>
      </form>

      <Globe region={settings.region} />
    </div>
  );
}

export default Home;
