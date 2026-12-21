import { useState, forwardRef, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<"input">>(function PasswordInput(props, ref) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <Input {...props} ref={ref} type={visible ? "text" : "password"} className={`h-11 pr-12 text-foreground ${props.className ?? ""}`} />
    <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 z-10 h-11 w-11 text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-5" aria-label={visible ? "Slėpti slaptažodį" : "Rodyti slaptažodį"} aria-pressed={visible} disabled={props.disabled} onClick={() => setVisible(!visible)}>{visible ? <EyeOff strokeWidth={2} /> : <Eye strokeWidth={2} />}</Button>
  </div>;
});