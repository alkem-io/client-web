import { useOutletContext } from 'react-router-dom';
import CrdSpaceTabPage from './CrdSpaceTabPage';

type OutletContext = {
  activeTabIndex: number;
  totalTabs: number;
  /** Opens the layout-owned shared About dialog (single mount, see CrdSpacePageLayout). */
  onOpenAbout: () => void;
};

export default function CrdSpaceTabbedPages() {
  const { activeTabIndex, totalTabs, onOpenAbout } = useOutletContext<OutletContext>();

  return (
    activeTabIndex >= 0 &&
    activeTabIndex < totalTabs && (
      <CrdSpaceTabPage key={activeTabIndex} tabPosition={activeTabIndex} onOpenAbout={onOpenAbout} />
    )
  );
}
