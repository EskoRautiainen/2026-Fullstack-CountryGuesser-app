// --------------------------------------------------------------------------------------------------------------------
//        ONE GAME SETTING AS A ROW OF BUTTONS (setup screen and scores page)
// --------------------------------------------------------------------------------------------------------------------
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { SETTINGS } from "../game";

function SettingToggle({ setting, value, onChange }) {
  const { label, options } = SETTINGS[setting];
  return (
    <div className="setting">
      <span id={`${setting}-label`}>{label}</span>
      <ToggleButtonGroup
        exclusive fullWidth size="small" color="primary"
        aria-labelledby={`${setting}-label`}
        value={value}
        // Clicking the selected option gives null: keep the current choice
        onChange={(_, choice) => choice && onChange(choice)}
      >
        {options.map(({ value: option, text, detail }) => (
          <ToggleButton key={option} value={option}>
            {text}
            {detail && <small>{detail}</small>}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

export default SettingToggle;
