export function WebcamLightbox({
  src,
  title,
  onClose,
}: {
  src: string;
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="modal webcam-lightbox" role="presentation" onClick={onClose}>
      <div className="lightbox-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" onClick={onClose}>Loka</button>
        </header>
        <img src={src} alt={title} />
        <p className="quiet-inline">
          <a href={src} target="_blank" rel="noreferrer">Opna mynd í nýjum flipa</a>
        </p>
      </div>
    </div>
  );
}
