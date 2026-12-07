"use client";

import { usePathname } from "next/navigation";
import { feedbackHref } from "@/lib/site";

/**
 * "Send feedback": opens the visitor's email app addressed to the beta inbox,
 * with the page they're on already in the message. A plain mailto, so there's
 * no form to fail and nothing is sent until they press send.
 */
export default function FeedbackLink({
  className,
  label = "Send feedback",
  errorRef,
  onClick,
  role,
}: {
  className?: string;
  label?: string;
  errorRef?: string;
  onClick?: () => void;
  role?: string;
}) {
  const path = usePathname() ?? "/";
  return (
    <a href={feedbackHref(path, errorRef)} onClick={onClick} role={role} className={className}>
      {label}
    </a>
  );
}
