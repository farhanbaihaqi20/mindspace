"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export const PasswordInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);

    return (
      <div className="relative flex w-full items-center">
        <Input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cn("pr-11", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={
            visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
          }
          className="absolute right-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-badge text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
        >
          <MaterialIcon
            name={visible ? "visibility_off" : "visibility"}
            size={20}
          />
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";
