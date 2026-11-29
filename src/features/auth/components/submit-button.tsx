import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({ children, isSubmitting }: { children: React.ReactNode; isSubmitting: boolean }) {
  return <Button variant="primary" className="min-h-11 w-full justify-between px-4" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}><span>{children}</span>{isSubmitting ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="size-4" />}</Button>;
}
