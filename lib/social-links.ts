export const SOCIAL_LINKS = [
  { label: "X", href: "https://x.com/miidasu__" },
  { label: "Instagram", href: "https://www.instagram.com/miidasu01/" },
  { label: "Pinterest", href: "https://pin.it/4rCTUYjPb" },
  { label: "Reddit", href: "https://www.reddit.com/user/miidasu_01/" },
  { label: "Tumblr", href: "https://www.tumblr.com/blog/miidasuco" },
] as const;

export const SOCIAL_PROFILE_URLS: string[] = SOCIAL_LINKS.map((item) => item.href);
