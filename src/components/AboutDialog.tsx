import { useI18n } from '../lib/i18n';
import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';

export const SAFETY_DISCLAIMER = 'Veðurgluggi sýnir spár og mælingar til aðstoðar. Þetta er ekki flugheimild og kemur ekki í stað eigin mats, þjálfunar eða opinberra viðvarana. Athugaðu alltaf aðstæður á staðnum áður en þú ferð í loftið.';

export function AboutDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  useOverlayDismiss(true, onClose, 'about');
  return (
    <ModalBackdrop onClose={onClose}>
      <div className="sheet about-sheet" role="dialog" aria-modal="true" aria-labelledby="about-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar title={t('about')} titleId="about-title" onClose={onClose} />
        <p>{t('aboutBody')}</p>
        <p className="quiet">{t('aboutColors')}</p>
        <p className="quiet">{t('aboutLimits')}</p>
      </div>
    </ModalBackdrop>
  );
}
