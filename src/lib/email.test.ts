import { describe, expect, it } from "vitest";
import { explainResendError } from "./email";

describe("explainResendError", () => {
  it("names the fix for each common Resend refusal", () => {
    expect(explainResendError('Resend POST /emails: HTTP 401 {"message":"API key is invalid"}')).toMatch(/API key/);
    expect(explainResendError('Resend POST /emails: HTTP 403 {"message":"You can only send testing emails to your own email address"}')).toMatch(/test mode/);
    expect(explainResendError('Resend POST /emails: HTTP 403 {"message":"The plantorelocate.com domain is not verified."}')).toMatch(/not verified in Resend/);
    expect(explainResendError('Resend POST /emails: HTTP 422 {"message":"Invalid `from` field."}')).toMatch(/EMAIL_FROM/);
    expect(explainResendError("Resend POST /emails: HTTP 500 boom")).toMatch(/HTTP 500 boom/);
  });
});
