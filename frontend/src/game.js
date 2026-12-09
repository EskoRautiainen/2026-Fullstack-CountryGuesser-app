// --------------------------------------------------------------------------------------------------------------------
//        GAME RULES AND SETTINGS (shared by the setup screen, the game screen, the HUD and the scores page)
// --------------------------------------------------------------------------------------------------------------------

export const DEFAULT_SETTINGS = { region: "europe", difficulty: "easy", mode: "nameflag" };

export const ROUNDS = { easy: 10, hard: 25 }; // Countries per game

// The choices for each setting, as shown on the setup screen and the scores page
export const SETTINGS = {
  region: { label: "Region", options: [
    { value: "europe", text: "Europe" },
    { value: "africa", text: "Africa" },
    { value: "asia", text: "Asia" },
  ] },
  // Shown as the game's length. The values stay "easy" and "hard": they are stored with every saved score and checked
  // by the API, so renaming them would need a database migration.
  difficulty: { label: "Length", options: [
    { value: "easy", text: "Short", detail: `${ROUNDS.easy} countries` },
    { value: "hard", text: "Long", detail: `${ROUNDS.hard} countries` },
  ] },
  mode: { label: "Clues", options: [
    { value: "nameflag", text: "Name and flag" },
    { value: "flag", text: "Flag only" },
  ] },
};

// Where the map starts for each region: centre [longitude, latitude] and zoom
export const REGION_VIEW = {
  europe: { coordinates: [15, 52], zoom: 3 },
  africa: { coordinates: [18, -2], zoom: 1.6 },
  asia: { coordinates: [88, 30], zoom: 1.8 },
};

export const MAX_GUESSES = 3;                  // Guesses per country
export const REVEAL_MS = 2500;                 // How long the answer is shown after the last wrong guess
const POINTS_PER_GUESS_LEFT = 60;

// Points for a correct guess: 180 / 120 / 60 on the first / second / third guess.
// guessesLeft is the number of guesses left before this one (3 on the first guess).
export function roundPoints(guessesLeft) {
  return guessesLeft * POINTS_PER_GUESS_LEFT;
}

// Final score: the round points scaled by the total time in seconds, rounded to one decimal
export function finalScore(totalRoundPoints, seconds) {
  return Number((totalRoundPoints * 5 / (seconds / 50 + 1)).toFixed(1));
}

// Fisher-Yates shuffle. Sorting with Math.random() does not give every order an equal chance.
export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
