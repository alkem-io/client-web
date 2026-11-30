import { useNavigate } from 'react-router-dom';
import { clearGuestWhiteboardUrl, getGuestWhiteboardUrl } from '../utils/sessionStorage';

interface UseGuestSessionReturnResult {
  shouldShowNotification: boolean;
  whiteboardUrl: string | null;
  handleBackToWhiteboard: () => void;
  handleGoToWebsite: () => void;
  clearSession: () => void;
}

export const useGuestSessionReturn = (): UseGuestSessionReturnResult => {
  const navigate = useNavigate();

  // A guest is an offer-exchanged session (FC-A1), no longer a typed name: the stored board alone marks the return.
  const whiteboardUrl = getGuestWhiteboardUrl();
  const shouldShowNotification = Boolean(whiteboardUrl);

  const handleBackToWhiteboard = () => {
    if (whiteboardUrl) {
      navigate(whiteboardUrl);
    }
  };

  const handleGoToWebsite = () => {
    window.location.assign('https://alkem.io');
  };

  const clearSession = () => {
    clearGuestWhiteboardUrl();
  };

  return {
    shouldShowNotification,
    whiteboardUrl,
    handleBackToWhiteboard,
    handleGoToWebsite,
    clearSession,
  };
};
