import { describe, expect, it } from "vitest";
import { enquiryTypeFromSelection } from "./enquiry";

describe("query type selection", () => {
  it("maps the form options to the stored query types", () => {
    expect(enquiryTypeFromSelection("Rent a machine")).toBe("rental");
    expect(enquiryTypeFromSelection("Buy a machine")).toBe("buyer");
    expect(enquiryTypeFromSelection("Ask about services")).toBe("normal");
  });
});
