import Bracket from './Bracket';

export default function ArchiveButton({ onOpen, defocus, enabled = true }) {
  return (
    <button
      type="button"
      className={`hud-archive${defocus ? ' archive-defocus' : ''}${enabled ? '' : ' archive-muted'}`}
      onClick={onOpen}
    >
      <span className="hud-archive-text">
        <Bracket size="compact">
          <span>ARCHIVE</span>
        </Bracket>
      </span>
    </button>
  );
}
