import { useContext } from 'react';
import {
  SeasonalBrandingContext,
  type SeasonalBrandingContextValue,
} from '../contexts/SeasonalBrandingContext';

export function useSeasonalBranding(): SeasonalBrandingContextValue {
  const ctx = useContext(SeasonalBrandingContext);
  if (!ctx) {
    throw new Error('useSeasonalBranding must be used within a SeasonalBrandingProvider');
  }
  return ctx;
}
