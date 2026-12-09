import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Globe from "./Globe";
import SettingToggle from "./SettingToggle";
import { loadGeoData } from "../geoData";
import { DEFAULT_SETTINGS, MAX_GUESSES, SETTINGS } from "../game";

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
        <h1>CountryGuesser</h1>
        <p className="home-intro">
          Find countries on a blank world map. You get {MAX_GUESSES} guesses for each one, and fewer guesses
          and a faster time score more points.
        </p>

        {Object.keys(SETTINGS).map(setting => (
          <SettingToggle key={setting} setting={setting} value={settings[setting]}
            onChange={value => setSettings(s => ({ ...s, [setting]: value }))} />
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
