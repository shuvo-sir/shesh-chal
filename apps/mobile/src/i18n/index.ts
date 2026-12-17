import 'intl-pluralrules';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import bn from './bn';
import en from './en';
export type Locale = 'bn' | 'en';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    lng: 'bn',
    fallbackLng: 'en',
    resources: {
      bn: { translation: bn },
      en: { translation: en },
    },
    interpolation: { escapeValue: false },
    compatibilityJSON: 'v4',
  });
}

export default i18n;
