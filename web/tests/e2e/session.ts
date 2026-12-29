import type { Page } from "@playwright/test";
const CLIENT_ID = "57ckrpr8h75p2hrpf72so0leu7";
export const EMAIL = "rider@example.com";

function fakeJwt(claims: Record<string, unknown>): string {
  const b64 = (o: object) =>
    Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none", typ: "JWT" })}.${b64(claims)}.x`;
}

export async function seedSession(page: Page) {
  const exp = Math.floor(Date.now() / 1000) + 315360000;
  const iat = Math.floor(Date.now() / 1000) - 60;
  const id = fakeJwt({ sub: "user-1", email: EMAIL, exp, iat, token_use: "id" });
  const access = fakeJwt({ sub: "user-1", exp, iat, token_use: "access", username: EMAIL });
  const p = `CognitoIdentityServiceProvider.${CLIENT_ID}`;
  await page.addInitScript(
    ({ prefix, email, idT, accessT }) => {
      localStorage.setItem(`${prefix}.LastAuthUser`, email);
      localStorage.setItem(`${prefix}.${email}.idToken`, idT);
      localStorage.setItem(`${prefix}.${email}.accessToken`, accessT);
      localStorage.setItem(`${prefix}.${email}.refreshToken`, "fake-refresh");
      localStorage.setItem(`${prefix}.${email}.clockDrift`, "0");
      // A signed-in user is a returning user: the first-visit notices
      // were dismissed long ago (fresh-context default leaves them up,
      // where they'd sit over this page's Subscribe button).
      localStorage.setItem("wsf_analytics_optout", "1");
      localStorage.setItem("fs.data-notice-seen:v1", "1");
    },
    { prefix: p, email: EMAIL, idT: id, accessT: access },
  );
}


export async function beta(page: Page) {
  await seedSession(page);
  await page.route("**/v1/kitsap/access", r => r.fulfill({
    json: { enabled: !!r.request().headers().authorization },
  }));
}
