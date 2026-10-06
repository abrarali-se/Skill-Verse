import { Checkbox } from "@/components/ui/checkbox";

interface AuthCheckboxProps {
  id: string;
  required?: boolean;
  children: React.ReactNode;
  alignTop?: boolean;
}

export function AuthCheckbox({
  id,
  required = false,
  children,
  alignTop = false,
}: AuthCheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer ${alignTop ? "items-start" : "items-center"} gap-[9px] text-[12px] leading-[1.5] text-auth-checkbox-label`}
    >
      <Checkbox
        id={id}
        required={required}
        className={`size-[17px] flex-shrink-0 rounded-[5px] border-auth-checkbox bg-auth-surface data-checked:border-auth-checkbox-checked data-checked:bg-auth-checkbox-checked data-checked:shadow-[inset_0_0_0_4px_var(--auth-checkbox-check)] [&_svg]:hidden ${alignTop ? "mt-0.5" : ""}`}
      />
      <span>{children}</span>
    </label>
  );
}
