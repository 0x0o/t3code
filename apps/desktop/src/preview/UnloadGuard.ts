import { KEEPS_PAGE_LOADED_GLOBAL } from "./GuestProtocol.ts";

// Search fields are retyped in a moment, and most sites leave the last query in one.
const TEXT_FIELD =
  'textarea, input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="search"], [role="searchbox"], [role="combobox"])';

const holdsText = (field: HTMLElement) =>
  field.isConnected &&
  ("value" in field ? String(field.value) : (field.textContent ?? "")).trim() !== "";

const playsMedia = () =>
  [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some(
    (media) =>
      !media.paused &&
      !media.ended &&
      (media.srcObject !== null || (!media.muted && media.volume > 0)),
  );

/** Asks the page's own unsaved-changes guard, which Chromium heeds only after a person used the page. */
const guardsUnload = () => {
  if (!navigator.userActivation.hasBeenActive) return false;
  const event = document.createEvent("BeforeUnloadEvent") as BeforeUnloadEvent;
  event.initEvent("beforeunload", false, true);
  window.dispatchEvent(event);
  return event.defaultPrevented || event.returnValue !== "";
};

/** Reports whether unloading the page would lose something its saved history cannot bring back. */
export function installUnloadGuard(): void {
  const edited = new Set<HTMLElement>();
  window.addEventListener(
    "input",
    (event) => {
      const field = event.composedPath()[0];
      if (!event.isTrusted || !(field instanceof HTMLElement)) return;
      for (const other of edited) if (!holdsText(other)) edited.delete(other);
      if (field.isContentEditable || field.matches(TEXT_FIELD)) edited.add(field);
    },
    true,
  );
  Object.assign(globalThis, {
    [KEEPS_PAGE_LOADED_GLOBAL]: () => [...edited].some(holdsText) || playsMedia() || guardsUnload(),
  });
}
