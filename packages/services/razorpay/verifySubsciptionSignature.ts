import crypto from "node:crypto";
import { RazorpayServiceError } from "./errors";

export function verifySubscriptionSignature(input: {
  subscriptionId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}) {
  if (!/^[a-f0-9]{64}$/i.test(input.signature)) {
    throw new RazorpayServiceError("Invalid Razorpay subscription signature");
  }

  const expected = crypto
    .createHmac("sha256", input.keySecret)
    .update(`${input.paymentId}|${input.subscriptionId}`)
    .digest();

  const provided = Buffer.from(input.signature, "hex");

  if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
    throw new RazorpayServiceError("Invalid Razorpay subscription signature");
  }
}
