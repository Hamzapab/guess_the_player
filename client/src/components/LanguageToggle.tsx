import { useTranslation } from 'react-i18next';

function LanguageDropdown() {
  const { i18n } = useTranslation();

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    i18n.changeLanguage(event.target.value);
  };

  return (
    <>
      <label htmlFor="language-select" className="sr-only">Language</label>
      <select
        id="language-select"
        aria-label="Language"
        value={i18n.language}
        onChange={handleChange}
        className="px-2 py-1 rounded-lg bg-blue-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-300"
      >
        <option value="en">EN</option>
        <option value="ar">{i18n.language === 'en' || i18n.language === 'fr' ? 'AR' : 'ع'}</option>
        <option value="fr">FR</option>
      </select>
    </>
  );
}

export default LanguageDropdown;