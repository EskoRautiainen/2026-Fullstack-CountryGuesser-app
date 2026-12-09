// --------------------------------------------------------------------------------------------------------------------}
//        APP THEME: a navigation chart at night (navy sea, chalk land, magenta route colour)
//  -------------------------------------------------------------------------------------------------------------------}
import { createTheme } from "@mui/material/styles";

// Colours match the CSS variables in index.css; change both together
const SEA = "#0E2033";
const PANEL = "#14304A";
const LINE = "#26476A";
const ACCENT = "#F0609C";

const theme = createTheme({
    palette: {
        mode: "dark",
        primary: { main: ACCENT, contrastText: SEA },
        background: { default: SEA, paper: PANEL },
        text: { primary: "#EEF3F7", secondary: "#8EA4BA" },
        divider: LINE,
        success: { main: "#3DD68C" },
        error: { main: "#FF7A45" },
    },
    shape: { borderRadius: 8 },
    typography: {
        fontFamily: "'Barlow', system-ui, sans-serif",
        button: { textTransform: "none", fontWeight: 600, fontSize: "1rem" },
    },
    components: {
        MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: { outlined: { borderColor: LINE } },
        },
        MuiToggleButton: {
            styleOverrides: {
                root: {
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    color: "#8EA4BA",
                    borderColor: LINE,
                    "&.Mui-selected, &.Mui-selected:hover": { color: SEA, backgroundColor: ACCENT },
                },
            },
        },
    },
});

export default theme;
