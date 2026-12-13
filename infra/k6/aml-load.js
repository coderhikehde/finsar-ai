import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: {
    read_path: {
      executor: "constant-vus",
      vus: 10,
      duration: "30s",
      exec: "readPath"
    },
    investigation_path: {
      executor: "constant-arrival-rate",
      rate: 2,
      timeUnit: "1s",
      duration: "20s",
      preAllocatedVUs: 5,
      exec: "investigate"
    }
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{scenario:read_path}": ["p(95)<300"],
    "http_req_duration{scenario:investigation_path}": ["p(95)<2500"]
  }
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";
const USERNAME = __ENV.AML_USERNAME || "analyst";
const PASSWORD = __ENV.AML_PASSWORD || "";

export function setup() {
  if (!PASSWORD) {
    throw new Error("Set AML_PASSWORD before running the load test");
  }
  const response = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ username: USERNAME, password: PASSWORD }),
    { headers: { "Content-Type": "application/json" } }
  );
  check(response, { "login succeeded": (result) => result.status === 200 });
  return { token: response.json("accessToken") };
}

export function readPath(data) {
  const headers = { Authorization: `Bearer ${data.token}` };
  const accounts = http.get(`${BASE_URL}/api/aml/accounts`, { headers });
  check(accounts, { "accounts 200": (result) => result.status === 200 });

  const graph = http.get(`${BASE_URL}/api/v1/graph/account/10294?depth=3`, { headers });
  check(graph, { "graph 200": (result) => result.status === 200 });
  sleep(0.2);
}

export function investigate(data) {
  const response = http.post(
    `${BASE_URL}/api/aml/investigate/10294`,
    null,
    { headers: { Authorization: `Bearer ${data.token}` } }
  );
  check(response, {
    "investigation 200": (result) => result.status === 200,
    "SAR returned": (result) => result.json("sarReport") !== null
  });
}
