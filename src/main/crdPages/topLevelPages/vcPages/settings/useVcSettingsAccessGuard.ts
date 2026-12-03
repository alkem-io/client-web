import { useEffect } from 'react';
import useNavigate from '@/core/routing/useNavigate';
import useCanEditVcSettings, { type UseCanEditVcSettingsResult } from '../useCanEditVcSettings';

const useVcSettingsAccessGuard = (vcId: string | undefined): UseCanEditVcSettingsResult => {
  const navigate = useNavigate();
  const result = useCanEditVcSettings(vcId);
  const profileUrl = result.vc?.url;

  useEffect(() => {
    if (result.loading) return;
    if (result.canEditSettings) return;
    if (!profileUrl) return;
    navigate(profileUrl, { replace: true });
  }, [result.loading, result.canEditSettings, profileUrl, navigate]);

  return result;
};

export default useVcSettingsAccessGuard;
