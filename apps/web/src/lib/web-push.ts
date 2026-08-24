import { api } from "./api-client";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    // Le Push API exige un contexte sécurisé (https:, ou http://localhost) —
    // sans ce garde-fou, "serviceWorker"/"PushManager" peuvent rester exposés
    // par le navigateur sur une origine non sécurisée (ex. http://192.168.x.x
    // en dev sur un téléphone) alors que `register()`/`subscribe()` y échouent
    // toujours, avec une erreur cryptique plutôt qu'un "non pris en charge".
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    VAPID_PUBLIC_KEY.length > 0
  );
}

/** Base64 URL-safe -> Uint8Array, format attendu par pushManager.subscribe(). */
function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const base64Safe = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64Safe);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export async function isPushEnabled(): Promise<boolean> {
  if (!isPushSupported()) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  return !!subscription;
}

export async function enablePush(): Promise<void> {
  const registration = await navigator.serviceWorker.register("/sw.js");
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
  });
  const json = subscription.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await api.registerDevice({ endpoint: json.endpoint, keys: json.keys });
}

export async function disablePush(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await api.unregisterDevice(subscription.endpoint);
  await subscription.unsubscribe();
}
