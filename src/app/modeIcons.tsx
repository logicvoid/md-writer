import type { ViewMode } from "../settings/settings";

// Icon language: thin lines = md source, solid blocks = rendered output.

function SplitIcon() {
  return (
    <svg viewBox="0 0 22 18" aria-hidden="true">
      <rect x="1.5" y="1.5" width="19" height="15" rx="2.5" />
      <path d="M11 1.5v15" />
      <path d="M4.5 6h3.5M4.5 9h3.5M4.5 12h2" />
      <rect className="solid" x="13.5" y="5" width="4.5" height="2.2" rx=".6" />
      <rect className="solid" x="13.5" y="9" width="4.5" height="4" rx=".6" opacity=".55" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg viewBox="0 0 22 18" aria-hidden="true">
      <rect x="1.5" y="1.5" width="19" height="15" rx="2.5" />
      <path d="M5 6h12M5 9h9M5 12h6" />
      <path d="M14 10.5v3" strokeWidth="1.6" />
    </svg>
  );
}

function PreviewIcon() {
  return (
    <svg viewBox="0 0 22 18" aria-hidden="true">
      <rect x="1.5" y="1.5" width="19" height="15" rx="2.5" />
      <rect className="solid" x="5" y="5" width="9" height="2.4" rx=".6" />
      <rect className="solid" x="5" y="9" width="12" height="4" rx=".6" opacity=".55" />
    </svg>
  );
}

export const MODE_ICONS: Record<ViewMode, () => React.JSX.Element> = {
  split: SplitIcon,
  edit: EditIcon,
  preview: PreviewIcon,
};
