import { AuthLayout } from "@/components/auth/parts";

export default function PublicoLayout({ children }: LayoutProps<"/">) {
  return <AuthLayout>{children}</AuthLayout>;
}
