import { useEffect, useState } from 'react';

import { getSaveStatus, onSaveStatus, type SaveStatus } from '@/lib/db/save-status';

/** Whether favorites and settings are being saved safely on this device. */
export function useSaveStatus(): SaveStatus {
  const [status, setStatus] = useState(getSaveStatus);
  useEffect(() => onSaveStatus(setStatus), []);
  return status;
}
