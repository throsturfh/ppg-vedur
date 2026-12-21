import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';

export const SAFETY_DISCLAIMER = 'Veðurgluggi sýnir spár og mælingar til aðstoðar. Þetta er ekki flugheimild og kemur ekki í stað eigin mats, þjálfunar eða opinberra viðvarana. Athugaðu alltaf aðstæður á staðnum áður en þú ferð í loftið.';

export function AboutDialog({ onClose }: { onClose: () => void }) {
  useOverlayDismiss(true, onClose, 'about');
  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div className="sheet about-sheet" role="dialog" aria-modal="true" aria-labelledby="about-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar title="Um Veðurglugga" titleId="about-title" onClose={onClose} />
        <p>{SAFETY_DISCLAIMER}</p>
        <p className="quiet">Litir og fluggluggar eru reiknuð viðmið. Gulur eða rauður litur þýðir að eitthvað fer yfir þau mörk sem þú hefur valið, eða að nálæg stöð mælir of mikinn vind.</p>
        <p className="quiet">Þú getur breytt vindmörkum, hviðum og nálægum vindi í Flugmörkum.</p>
      </div>
    </div>
  );
}
