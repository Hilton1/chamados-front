import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-control border border-ink/15 bg-surface px-3.5 text-ink placeholder:text-ink-soft/60 transition-[border-color,box-shadow,background-color] duration-150 ease-out enabled:hover:border-ink/30 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10 disabled:bg-canvas disabled:text-ink-soft aria-[invalid=true]:border-urgent aria-[invalid=true]:ring-urgent/10";

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, "h-11", className)} {...p} />;
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-28 py-3", className)} {...p} />;
}

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(control, "h-11 appearance-none bg-[length:1rem] bg-[right_0.9rem_center] bg-no-repeat pr-10", className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2359616b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
      {...p}
    >
      {children}
    </select>
  );
}

/**
 * Campo em "caixa": rótulo pequeno em cima e valor grande embaixo, dentro de uma única borda
 * (padrão dos formulários mobile do QuintoAndar). Use `box` para formulários de celular.
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  box,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  box?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const rotulo = (
    <>
      {label}
      {required && <span className="text-urgent"> *</span>}
    </>
  );

  return (
    <div className={cn(box ? "space-y-1.5" : "space-y-1.5", className)}>
      {box ? (
        <div
          className={cn(
            "rounded-control border border-ink/15 bg-surface px-3.5 pb-1 pt-2 transition-[border-color,box-shadow] duration-150 ease-out hover:border-ink/30 focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/10",
            error && "border-urgent hover:border-urgent focus-within:border-urgent focus-within:ring-urgent/10",
            "[&_input]:h-8 [&_input]:border-0 [&_input]:bg-transparent [&_input]:p-0 [&_input]:text-base [&_input]:font-medium [&_input]:ring-0 [&_input]:focus:ring-0",
            "[&_select]:h-8 [&_select]:border-0 [&_select]:bg-transparent [&_select]:p-0 [&_select]:pr-8 [&_select]:text-base [&_select]:font-medium [&_select]:ring-0 [&_select]:focus:ring-0",
            "[&_textarea]:min-h-20 [&_textarea]:border-0 [&_textarea]:bg-transparent [&_textarea]:p-0 [&_textarea]:pt-0.5 [&_textarea]:text-base [&_textarea]:ring-0 [&_textarea]:focus:ring-0",
          )}
        >
          <label htmlFor={htmlFor} className="block text-xs text-ink-soft">
            {rotulo}
          </label>
          {children}
        </div>
      ) : (
        <>
          <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
            {rotulo}
          </label>
          {children}
        </>
      )}
      {error ? (
        <p key={error} role="alert" className="animate-surgir text-sm text-urgent">{error}</p>
      ) : hint ? (
        <p className="text-sm text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}
