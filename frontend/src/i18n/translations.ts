<<<<<<< Updated upstream
export {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
=======
import { resources } from './index';
export {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
>>>>>>> Stashed changes
  isAppLanguage,
  type AppLanguage,
  type LanguageMeta,
} from './types';

<<<<<<< Updated upstream
export { resources } from './index';
=======
// Re-export merged locale bundles for tooling / parity checks
export const TRANSLATIONS = {
  en: resources.en.translation,
  si: resources.si.translation,
  ta: resources.ta.translation,
} as const;
>>>>>>> Stashed changes
