import TextInput from "./TextInput";
import SelectInput from "./SelectInput";

type AmountInputProps = {
  label: string;
  amount: string;
  currency: string;
  onAmountChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
  error?: string;
};

const currencyOptions = [
  { label: "RWF", value: "RWF" },
  { label: "USD", value: "USD" },
  { label: "EUR", value: "EUR" },
];

export default function AmountInput({
  label,
  amount,
  currency,
  onAmountChange,
  onCurrencyChange,
  error,
}: AmountInputProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
      <TextInput
        label={label}
        type="number"
        min="0"
        value={amount}
        onChange={(event) => onAmountChange(event.target.value)}
        error={error}
      />
      <SelectInput
        label="Currency"
        value={currency}
        onChange={(event) => onCurrencyChange(event.target.value)}
        options={currencyOptions}
      />
    </div>
  );
}
