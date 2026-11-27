import { useTranslation } from 'react-i18next';

interface ConfirmQuitModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmQuitModal = ({ onConfirm, onCancel }: ConfirmQuitModalProps) => {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[#192233] text-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
        <h2 className="text-lg font-semibold mb-2">{t("quit.title")}</h2>
        <p className="text-sm text-[#92A4C9] mb-6">
          {t("quit.message")}
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm rounded-md bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            {t("quit.stay")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm rounded-md bg-red-500 hover:bg-red-600 cursor-pointer"
          >
            {t("quit.leave")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmQuitModal;