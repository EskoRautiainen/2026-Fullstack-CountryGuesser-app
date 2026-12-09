import { useEffect, useState } from "react";
import SettingToggle from "./SettingToggle";
import { SETTINGS } from "../game";

// --------------------------------------------------------------------------------------------------------------------}
//        ONE LEADERBOARD (games of one mode, best first)
//  -------------------------------------------------------------------------------------------------------------------}

function Board({ title, games }) {
    return (
        <section className="board">
            <h2>{title}</h2>
            {games.length === 0 ? (
                <p className="board-empty">No games yet. Finish one with these settings to take first place.</p>
            ) : (
                <ol className="board-list">
                    {games.map((g, i) => (
                        <li key={g.gameId} className={i < 3 ? "podium" : ""}>
                            <span className="rank">{i + 1}</span>
                            <span className="player">
                                {g.username}
                                <small>{g.time} seconds</small>
                            </span>
                            <b className="points">{g.points}</b>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}

// --------------------------------------------------------------------------------------------------------------------}
//        SCORES PAGE: one region and difficulty at a time, as their scores are not comparable
//  -------------------------------------------------------------------------------------------------------------------}

// gameConfig: the last game's settings, so the page opens on the board that game was saved to
function Scores({ gameConfig }) {
    const [scores, setScores] = useState(null); // null until loaded
    const [failed, setFailed] = useState(false);
    const [region, setRegion] = useState(gameConfig.region);
    const [difficulty, setDifficulty] = useState(gameConfig.difficulty);

    useEffect(() => {
        async function fetchScores() {
            try {
                const res = await fetch("/api/gamedata");
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                setScores(await res.json());
            } catch (err) {
                console.error("Failed to load scores:", err);
                setFailed(true);
            }
        }
        fetchScores();
    }, []);

    const board = (mode) => scores
        .filter(g => g.region === region && g.difficulty === difficulty && g.mode === mode)
        .sort((a, b) => b.points - a.points);

    return (
        <div className="scores">
            <h1>Scores</h1>
            <div className="scores-filters">
                <SettingToggle setting="region" value={region} onChange={setRegion} />
                <SettingToggle setting="difficulty" value={difficulty} onChange={setDifficulty} />
            </div>
            {failed ? (
                <p className="scores-status" role="alert">Scores could not be loaded. Check that the server is running, then reload the page.</p>
            ) : scores === null ? (
                <p className="scores-status">Loading scores…</p>
            ) : (
                <div className="boards">
                    {SETTINGS.mode.options.map(({ value, text }) => <Board key={value} title={text} games={board(value)} />)}
                </div>
            )}
        </div>
    );
}

export default Scores;
