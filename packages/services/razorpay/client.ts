import Razorpay from "razorpay";

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId) {
  throw new Error("Missing RAZORPAY_KEY_ID environment variable");
}

if (!keySecret) {
  throw new Error("Missing RAZORPAY_KEY_SECRET environment variable");
}

export const razorpay = new Razorpay({
  key_id: keyId,
  key_secret: keySecret,
});
// async function main() {
//   try {
//     const result = await razorpay.plans.all({ count: 1 });
//     console.log("Authentication succeeded.");
//     console.log("Plans returned:", result.items.length);
//   } catch (error) {
//     console.error("Razorpay authentication test failed:", error);
//   }
// }

// main();