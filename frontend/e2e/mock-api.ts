import type { Page } from "@playwright/test";
import {
  accountFeed,
  authResponse,
  investigationResult,
  sarDraft,
  sarUnderReview
} from "../test/fixtures";

const APP_ORIGIN = "http://localhost:3210";

const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": APP_ORIGIN,
  "access-control-allow-credentials": "true",
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "authorization,content-type,accept,idempotency-key,x-requested-with"
};

export interface MockApiResult {
  seen: string[];
  unmocked: string[];
}

/**
 * Intercepts every /api request with a deterministic response. CORS headers are
 * returned because the console may be configured to call the API on another
 * localhost port. No backend is required to run the journey.
 */
export async function mockApi(page: Page): Promise<MockApiResult> {
  const seen: string[] = [];
  const unmocked: string[] = [];
  let submitted = false;

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const key = `${request.method()} ${url.pathname}`;

    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }

    seen.push(key);

    const json = (body: unknown, status = 200) =>
      route.fulfill({
        status,
        headers: CORS_HEADERS,
        contentType: "application/json",
        body: JSON.stringify(body)
      });

    switch (key) {
      case "POST /api/auth/login":
        return json(authResponse);
      case "POST /api/auth/logout":
        return route.fulfill({ status: 204, headers: CORS_HEADERS });
      case "GET /api/aml/accounts":
        return json(accountFeed);
      case "GET /api/v1/alerts":
        return json({
          content: [
            {
              id: 1,
              accountNumber: "10294",
              ruleId: "STRUCT-001",
              severity: "CRITICAL",
              scoreContribution: 45,
              title: "Repeated credits immediately below the PAN threshold",
              evidenceJson: "{\"structuredCount\":\"5\"}",
              typology: "SMURFING_STRUCTURING",
              status: "OPEN",
              createdAt: "2026-12-12T10:30:00"
            }
          ],
          page: 0,
          size: 100,
          totalElements: 1,
          totalPages: 1,
          first: true,
          last: true
        });
      case "GET /api/v1/sars":
        return json({
          content: [
            {
              id: 501,
              referenceNumber: "SAR-2026-501",
              accountNumber: "10294",
              typology: "SMURFING_STRUCTURING",
              riskScore: 92,
              status: "DRAFT",
              createdBy: "compliance",
              createdAt: "2026-12-12T10:30:00"
            }
          ],
          page: 0,
          size: 50,
          totalElements: 1,
          totalPages: 1,
          first: true,
          last: true
        });
      case "GET /api/v1/accounts/10294/transactions":
        return json({
          content: accountFeed.recentTransactions.filter(
            (transaction) => transaction.fromAccount === "10294" || transaction.toAccount === "10294"
          ),
          page: 0,
          size: 100,
          totalElements: 5,
          totalPages: 1,
          first: true,
          last: true
        });
      case "GET /api/v1/regulations":
        return json([]);
      case "POST /api/aml/investigate/10294":
        return json(investigationResult);
      case "GET /api/v1/sars/501/timeline":
        return json(submitted ? sarUnderReview : sarDraft);
      case "POST /api/v1/sars/501/submit":
        submitted = true;
        return json(sarUnderReview);
      case "GET /api/v1/freeze-requests":
        return json([]);
      default:
        unmocked.push(key);
        return json({ detail: `Unmocked API request: ${key}` }, 404);
    }
  });

  return { seen, unmocked };
}
