export const SOCIALS = {
  github: "https://github.com/Cyphound",
  linkedin: "https://www.linkedin.com/in/bayron-g%C3%B3mez-5a9ab0240",
  telegram: "https://t.me/Cyphound",
};

/** Shared flag so sections can wait for the preloader curtain before animating in. */
export const PRELOADER_EVENT = "preloader:done";

export function preloaderDone(): boolean {
  return typeof window !== "undefined" && Boolean((window as unknown as { __pl?: boolean }).__pl);
}
