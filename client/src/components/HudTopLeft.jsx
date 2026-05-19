const FOCALS = [14, 50, 200, 500];

export default function HudTopLeft({ activeLevel, onFocalClick, onReset }) {
  return (
    <div className="hud-top-left">
      <div className="logo">DIGITAL DARKROOM</div>
      <div className="focal-scale-x">
        {FOCALS.map((lvl) => {
          const unlocked = lvl <= activeLevel;
          const active = lvl === activeLevel;
          return (
            <button
              key={lvl}
              type="button"
              className={`focal-item${unlocked ? ' unlocked' : ''}${active ? ' active' : ''}`}
              onClick={() => unlocked && lvl !== activeLevel && onFocalClick(lvl)}
            >
              <div className="focal-tick" />
              <span>{lvl}MM</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="lens-reset" onClick={onReset}>
        [ LENS RELEASE ]
      </button>
    </div>
  );
}
