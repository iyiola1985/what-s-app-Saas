import "server-only";
import { readBusinessAccount, readGraphError, readPhoneProfile, readSendMessageId, redactSecrets } from "@/modules/whatsapp/protocol";

export type GraphResponse = { ok: boolean; status: number; json: unknown };

export type GraphClient = {
  request(path: string, token: string, init?: { method?: "GET" | "POST"; body?: unknown }): Promise<GraphResponse>;
};

export function createGraphClient(version: string, fetchImpl: typeof fetch = fetch): GraphClient {
  const root = `https://graph.facebook.com/${encodeURIComponent(version)}`;
  return {
    async request(path, token, init) {
      const response = await fetchImpl(`${root}/${path.replace(/^\//, "")}`, {
        method: init?.method ?? "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      });
      const json: unknown = await response.json().catch(() => ({}));
      return { ok: response.ok, status: response.status, json };
    },
  };
}

export async function inspectCloudNumber(client: GraphClient, token: string, wabaId: string, phoneNumberId: string) {
  const [accountResponse, phoneResponse] = await Promise.all([
    client.request(`${encodeURIComponent(wabaId)}?fields=id,name`, token),
    client.request(`${encodeURIComponent(phoneNumberId)}?fields=id,display_phone_number,verified_name,quality_rating`, token),
  ]);
  if (!accountResponse.ok || !phoneResponse.ok) {
    const message = readGraphError(accountResponse.ok ? phoneResponse.json : accountResponse.json) ?? "Meta did not confirm this test number.";
    return { ok: false as const, message: redactSecrets(message, [token]) };
  }
  const account = readBusinessAccount(accountResponse.json);
  const phone = readPhoneProfile(phoneResponse.json);
  if (!account || !phone || account.id !== wabaId || phone.id !== phoneNumberId) {
    return { ok: false as const, message: "Meta responded, but the business account or phone number id did not match." };
  }
  return { ok: true as const, account, phone };
}

export async function postTextMessage(client: GraphClient, token: string, phoneNumberId: string, to: string, body: string) {
  const response = await client.request(`${encodeURIComponent(phoneNumberId)}/messages`, token, {
    method: "POST",
    body: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body },
    },
  });
  if (!response.ok) {
    const message = readGraphError(response.json) ?? `Meta returned HTTP ${response.status}.`;
    console.info(JSON.stringify({ scope: "whatsapp.send", phoneNumberId, status: response.status, error: redactSecrets(message, [token]) }));
    return { ok: false as const, message: redactSecrets(message, [token]) };
  }
  const id = readSendMessageId(response.json);
  if (!id) {
    return { ok: false as const, message: "Meta accepted the request but did not return a message id. The message was not marked sent." };
  }
  console.info(JSON.stringify({ scope: "whatsapp.send", phoneNumberId, status: response.status, providerMessageId: id }));
  return { ok: true as const, providerMessageId: id };
}
