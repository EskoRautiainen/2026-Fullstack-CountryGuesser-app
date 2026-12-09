import { useEffect, useState } from "react";

const MODES = [["nameflag", "Name and flag"], ["flag", "Flag only"]];

// --------------------------------------------------------------------------------------------------------------------}
//        ONE LEADERBOARD (games of one mode, best first)
//  -------------------------------------------------------------------------------------------------------------------}

function Board({ title, games }) {
    return (
        <section className="board">
            <h2>{title}</h2>
            {games.length === 0 ? (
                <p className="board-empty">No games yet. Finish a game with these clues to take first place.</p>
            ) : (
                <ol className="board-list">
                    {games.map((g, i) => (
                        <li key={g.gameId} className={i < 3 ? "podium" : ""}>
                            <span className="rank">{i + 1}</span>
                            <span className="player">
                                {g.username}
                                <small>{g.region}, {g.difficulty}, {g.time} s</small>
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
//        SCORES PAGE
//  -------------------------------------------------------------------------------------------------------------------}

function Scores() {
    const [scores, setScores] = useState(null); // null until loaded
    const [failed, setFailed] = useState(false);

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

    const byMode = (mode) => scores
        .filter(g => g.mode === mode)
        .sort((a, b) => b.points - a.points);

    return (
        <div className="scores">
            <h1>Scores</h1>
            {failed ? (
                <p className="scores-status" role="alert">Scores could not be loaded. Check that the server is running, then reload the page.</p>
            ) : scores === null ? (
                <p className="scores-status">Loading scores…</p>
            ) : (
                <div className="boards">
                    {MODES.map(([mode, title]) => <Board key={mode} title={title} games={byMode(mode)} />)}
                </div>
            )}
        </div>
    );
}

export default Scores;
