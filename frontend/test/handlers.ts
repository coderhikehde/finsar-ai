import { HttpResponse, http } from "msw";
import {
  accountFeed,
  authResponse,
  investigationResult,
  sarDraft,
  sarUnderReview
} from "./fixtures";

export const handlers = [
  http.post("*/api/auth/login", () => HttpResponse.json(authResponse)),
  http.post("*/api/auth/refresh", () => HttpResponse.json(authResponse)),
  http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),
  http.get("*/api/aml/accounts", () => HttpResponse.json(accountFeed)),
  http.post("*/api/aml/investigate/:accountNumber", () => HttpResponse.json(investigationResult)),
  http.get("*/api/v1/sars/:id/timeline", () => HttpResponse.json(sarDraft)),
  http.post("*/api/v1/sars/:id/submit", () => HttpResponse.json(sarUnderReview)),
  http.get("*/api/v1/freeze-requests", () => HttpResponse.json([]))
];
