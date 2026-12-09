// --------------------------------------------------------------------------------------------------------------------}
//        GAME HUD: panels floating over the map (target, progress, and the result of the last guess)
//  -------------------------------------------------------------------------------------------------------------------}

import { MAX_GUESSES } from "../game";

// What the player should know after a wrong guess
function guessesLeftText(guessesLeft) {
    if (guessesLeft === 0) return "Out of guesses. The answer is shown.";
    return guessesLeft === 1 ? "1 guess left" : `${guessesLeft} guesses left`;
}

function Flag({ country, alt, size }) {
    return <img className={`flag flag-${size}`} src={country.flag} alt={alt} />;
}

// Receive props from Game.jsx
export function GameHud({
    points,
    time,
    score,
    targetCountries,
    currentIndex,
    currentTarget,
    lastGuess,
    attempt,
    mode,
}) {
    const total = targetCountries.length;
    const showName = mode === "nameflag";

    return (
    <>
        <header className="hud">
            {/* The target changes each round; aria-live reads the new one out */}
            <section className="hud-panel hud-target" aria-live="polite">
                {currentTarget && (
                    <>
                        <Flag
                            country={currentTarget}
                            size="large"
                            alt={showName ? `${currentTarget.name} flag` : "Flag of the country to find"}
                        />
                        <div className="target-text">
                            <span className="hud-label">{showName ? "Find" : "Find the country with this flag"}</span>
                            {showName && <strong className="target-name">{currentTarget.name}</strong>}
                            <span className="guesses" role="img" aria-label={`${attempt} of ${MAX_GUESSES} guesses left`}>
                                {Array.from({ length: MAX_GUESSES }, (_, i) => (
                                    <i key={i} className={i < attempt ? "left" : ""} />
                                ))}
                            </span>
                        </div>
                    </>
                )}
            </section>

            <section className="hud-panel hud-stats">
                <span><b>{currentIndex + 1}/{total}</b><small>Round</small></span>
                <span><b>{score}</b><small>Correct</small></span>
                <span><b>{points}</b><small>Points</small></span>
                <span><b>{time}s</b><small>Time</small></span>
            </section>
        </header>

        {/* key: a new guess remounts the toast, which plays its entrance again */}
        {lastGuess && (
            // Same layout and size as the target panel, so the two read as question and answer
            <div
                key={lastGuess.id}
                className={`hud-panel hud-target guess-toast ${lastGuess.isCorrect ? "good" : "bad"}`}
                role="status"
            >
                {lastGuess.country.flag && <Flag country={lastGuess.country} size="large" alt="" />}
                <div className="target-text">
                    <span className="hud-label guess-result">
                        <span aria-hidden="true">{lastGuess.isCorrect ? "✓ " : "✗ "}</span>
                        {lastGuess.isCorrect ? "Correct" : "Wrong guess"}
                    </span>
                    <strong className="target-name">{lastGuess.country.name}</strong>
                    {!lastGuess.isCorrect && <span className="hud-label">{guessesLeftText(lastGuess.guessesLeft)}</span>}
                </div>
            </div>
        )}
    </>
    );
}
