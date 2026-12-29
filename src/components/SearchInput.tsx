import { useI18n } from "../i18n";
export default function SearchInput({ value, onChange, placeholder, maxWidth = 260, onBlur }: { value: string; onChange: (v: string) => void; placeholder?: string; maxWidth?: number; onBlur?: () => void }) {
  const { t } = useI18n();
  return (
    <input
      className="input"
      data-search="true"
      aria-label={placeholder || t("common.search")}
      style={{ maxWidth }}
      placeholder={placeholder || t("common.search")}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
    />
  );
}
