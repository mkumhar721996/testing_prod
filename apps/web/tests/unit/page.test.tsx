import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import Home from "@/app/page";
import SipPage from "@/app/sip/page";

it("renders the dashboard in its loading state on the home route", () => {
  const html = renderToString(<Home />);
  expect(html).toContain("Stock market dashboard");
  expect(html).toContain("Loading market data");
});

it("renders the SIP detail route with the Overview breadcrumb", () => {
  expect(renderToString(<SipPage />)).toContain("Overview");
});
