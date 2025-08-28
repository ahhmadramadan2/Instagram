import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

type MoreMenuProps = {
  onSettings?: () => void;
  onSwitchAccounts?: () => void;
  onLogout?: () => void;
  className?: string;
  label?: string;
};

export default function MoreMenu({
  onSettings,
  onSwitchAccounts,
  onLogout,
  className = "",
  label = "More",
}: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !menuRef.current) return;
    const btnRect = btnRef.current.getBoundingClientRect();
    const menu = menuRef.current;

    const gap = 8;
    let left = btnRect.right + gap;
    let top = btnRect.top;

    const menuWidth = menu.offsetWidth || 220;
    const vw = window.innerWidth;
    if (left + menuWidth > vw) {
      left = btnRect.left - menuWidth - gap;
    }

    const menuHeight = menu.offsetHeight || 1;
    const vh = window.innerHeight;
    if (top + menuHeight > vh) {
      top = Math.max(8, vh - menuHeight - 8);
    }

    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (
        !menuRef.current?.contains(e.target as Node) &&
        !btnRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const firstBtn =
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    firstBtn?.focus();
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`sideBtn ${open ? "active" : ""} ${className}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        ⋯ {label}
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="More menu"
          className="popoverMenu"
        >
          <button role="menuitem" className="menuItem" onClick={onSettings}>
            ⚙️ Settings
          </button>
          <button
            role="menuitem"
            className="menuItem"
            onClick={onSwitchAccounts}
          >
            👥 Switch accounts
          </button>
          <div className="menuSeparator" aria-hidden="true" />
          <button
            role="menuitem"
            className="menuItem danger"
            onClick={onLogout}
          >
            ⎋ Log out
          </button>
        </div>
      )}
    </>
  );
}
