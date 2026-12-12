"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import {
  DEFAULT_ACTIVE_HOURS,
  DEFAULT_FOCUS_PREFERENCE,
  DEFAULT_TIMEZONE,
} from "@/lib/profile/constants";
import type { ActiveHours, ProfileRow } from "@/types/database";

export function SectionHeading({
  id,
  icon,
  title,
  description,
  badge,
}: {
  id: string;
  icon: string;
  title: string;
  description: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-tint text-primary">
        <MaterialIcon name={icon} size={20} aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2
            id={id}
            className="text-[18px] leading-[26px] font-semibold text-ink"
          >
            {title}
          </h2>
          {badge}
        </div>
        <p className="text-[14px] leading-5 text-muted">{description}</p>
      </div>
    </div>
  );
}

export function SectionErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
    >
      <MaterialIcon name="error_outline" size={18} className="shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function SectionSaveBar({
  isDirty,
  isSubmitting,
  submitLabel,
  submittingLabel = "Menyimpan...",
  buttonClassName,
}: {
  isDirty: boolean;
  isSubmitting: boolean;
  submitLabel: string;
  submittingLabel?: string;
  buttonClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p aria-live="polite" className="text-[13px] leading-5 text-muted">
        {isDirty ? "Ada perubahan belum disimpan" : ""}
      </p>
      <Button
        type="submit"
        variant="primary"
        size="default"
        disabled={!isDirty}
        loading={isSubmitting}
        loadingLabel={submittingLabel}
        className={buttonClassName ? `w-full shrink-0 sm:w-auto ${buttonClassName}` : "w-full shrink-0 sm:w-auto"}
      >
        {submitLabel}
      </Button>
    </div>
  );
}

/**
 * Nilai ritme dari profil TERSIMPAN terakhir. Dipakai section yang bukan
 * pemilik field ritme untuk mengisi field wajib server dari nilai yang
 * sudah tersimpan, bukan dari state edit form section lain.
 */
export function savedRhythmValues(profile: ProfileRow): {
  timezone: string;
  focusPreference: number;
  activeHours: ActiveHours;
} {
  return {
    timezone: profile.timezone || DEFAULT_TIMEZONE,
    focusPreference: profile.focus_preference ?? DEFAULT_FOCUS_PREFERENCE,
    activeHours: profile.active_hours ?? DEFAULT_ACTIVE_HOURS,
  };
}
