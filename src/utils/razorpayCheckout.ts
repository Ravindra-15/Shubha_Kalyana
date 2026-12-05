import RazorpayCheckout from 'react-native-razorpay';
import {
  recordPaymentFailure,
  verifyPayment,
} from '../api/membershipPayment';
import { createMembershipOrder } from '../api/membershipPlans';
import type { PaymentOrderResult } from './paymentBreakup';

const RAZORPAY_LOGO_URL =
  'https://subhkalayana.s3.ap-south-1.amazonaws.com/ui/app_icon_round.png';

type PaymentResult = { success: boolean; message?: string; paymentMayHaveSucceeded?: boolean };
type UserInfo = { name?: string; email?: string; contact?: string };

const paymentErrorMessage = (err: any, fallback: string) => {
  if (err?.isNetworkError) {
    return 'Unable to reach the server. Please check your internet connection and try again.';
  }
  return err?.description || err?.response?.data?.message || err?.message || fallback;
};

const failureMetadata = (err: any) =>
  err?.error?.metadata || err?.metadata || err?.details?.metadata || {};

const serializeFailure = (err: any) => {
  const error = err?.error || err;
  return {
    code: error?.code,
    description: error?.description || error?.message,
    source: error?.source,
    step: error?.step,
    reason: error?.reason,
    metadata: failureMetadata(err),
  };
};

const recordCheckoutFailure = async (
  order: PaymentOrderResult['order'],
  err: any,
) => {
  const metadata = failureMetadata(err);
  const gatewayOrderId =
    metadata.order_id || metadata.razorpay_order_id || order?.gatewayOrderId;
  const gatewayPaymentId =
    metadata.payment_id || metadata.razorpay_payment_id || err?.razorpay_payment_id;

  if (!gatewayOrderId || !gatewayPaymentId) return;

  try {
    await recordPaymentFailure({
      gatewayOrderId,
      gatewayPaymentId,
      error: serializeFailure(err),
    });
  } catch {
    // Best-effort: recording the failure must never block the payment flow.
  }
};

export async function openRazorpayOrder(
  orderResult: PaymentOrderResult,
  description: string,
  userInfo?: UserInfo,
): Promise<PaymentResult> {
  const order = orderResult?.order;
  const keyId = orderResult?.keyId;

  try {
    if (!order?.gatewayOrderId || !keyId) {
      return { success: false, message: 'Could not create payment order' };
    }

    const amount = Math.round(Number(order.amount || 0) * 100);
    if (!amount) {
      return { success: false, message: 'Invalid payment amount' };
    }

    const options = {
      key: keyId,
      order_id: order.gatewayOrderId,
      amount,
      currency: order.currency || 'INR',
      name: 'Shubha Kalyana',
      image: RAZORPAY_LOGO_URL,
      description: order.taxRate
        ? `${description} incl. ${order.taxRate}% GST`
        : description,
      // Payer's name/email/phone (server sends them with the order), so the
      // Razorpay dashboard shows the real customer instead of a placeholder.
      prefill: {
        name: userInfo?.name || orderResult?.prefill?.name || '',
        email: userInfo?.email || orderResult?.prefill?.email || '',
        contact: userInfo?.contact || orderResult?.prefill?.contact || '',
      },
      theme: { color: '#D20236' },
    };

    const payment: any = await RazorpayCheckout.open(options);

    // Razorpay's SDK already resolved successfully at this point (the
    // charge went through on their end) -- if OUR OWN verification call
    // then fails purely because of a network problem, the payment itself
    // likely still succeeded. Handle that case separately so we never tell
    // the user "payment failed" and invite a risky duplicate payment.
    try {
      await verifyPayment({
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      });
    } catch (verifyErr: any) {
      if (verifyErr?.isNetworkError) {
        return {
          success: false,
          paymentMayHaveSucceeded: true,
          message:
            "Your payment may have gone through, but we couldn't confirm it because of a network issue. Please check your membership status in a minute before trying to pay again.",
        };
      }
      throw verifyErr;
    }

    return { success: true };
  } catch (err: any) {
    await recordCheckoutFailure(order, err);
    return { success: false, message: paymentErrorMessage(err, 'Payment cancelled or failed') };
  }
}

export async function payForMembership(
  planId: string,
  userInfo?: UserInfo,
): Promise<PaymentResult> {
  try {
    const data = await createMembershipOrder(planId);
    return openRazorpayOrder(data, 'Membership Plan', userInfo);
  } catch (err: any) {
    return { success: false, message: paymentErrorMessage(err, 'Could not create membership order') };
  }
}
