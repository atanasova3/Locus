// Contact links shown in "Contact us".
// Set the real accounts in .env (EXPO_PUBLIC_CONTACT_*); until then the
// buttons open the networks' home pages and an empty email.
const env = (value, fallback) => value?.trim() || fallback;

const email = env(process.env.EXPO_PUBLIC_CONTACT_EMAIL, "");

export const CONTACT_LINKS = {
  instagram: env(process.env.EXPO_PUBLIC_CONTACT_INSTAGRAM, "https://www.instagram.com/"),
  tiktok: env(process.env.EXPO_PUBLIC_CONTACT_TIKTOK, "https://www.tiktok.com/"),
  facebook: env(process.env.EXPO_PUBLIC_CONTACT_FACEBOOK, "https://www.facebook.com/"),
  email: `mailto:${email}`,
};
