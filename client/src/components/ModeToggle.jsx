export default function ModeToggle({ mode, onModeChange }) {
  return (
    <div className="mode-toggle">
      <button
        className={mode === "buggy" ? "mode-button mode-button-active-buggy" : "mode-button"}
        onClick={() => onModeChange("buggy")}
      >
        Buggy mode
      </button>
      <button
        className={mode === "fixed" ? "mode-button mode-button-active-fixed" : "mode-button"}
        onClick={() => onModeChange("fixed")}
      >
        Fixed mode
      </button>
    </div>
  );
}
