import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  MongoClient,
  ObjectId,
  type Db,
  type WithId,
} from "mongodb";
import { auth } from "@/lib/auth";

const BOOKINGS_COLLECTION = "bookings";
const PAYMENT_METHODS = new Set(["Card", "Mobile Banking", "Bank Transfer"]);

interface SessionUser {
  id?: string;
  role?: string | null;
}

interface BookingDocument {
  _id?: ObjectId;
  customerId?: string;
  status?: string;
  paymentStatus?: string;
  totalAmount?: number;
  paymentHistory?: unknown[];
  updatedAt?: Date;
}

type PaymentMongoGlobal = typeof globalThis & {
  __caterproCustomerPaymentMongo?: Promise<MongoClient>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

async function getAppDb(): Promise<Db> {
  const globalStore = globalThis as PaymentMongoGlobal;

  if (!globalStore.__caterproCustomerPaymentMongo) {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      throw new Error("MONGODB_URI is not configured.");
    }

    const client = new MongoClient(uri);
    globalStore.__caterproCustomerPaymentMongo = client
      .connect()
      .catch((error: unknown) => {
        globalStore.__caterproCustomerPaymentMongo = undefined;
        throw error;
      });
  }

  const client = await globalStore.__caterproCustomerPaymentMongo;
  const appDbName = process.env.MONGODB_APP_DB?.trim();
  return client.db(appDbName || undefined);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const user = session?.user as SessionUser | undefined;

  if (!user?.id) {
    return jsonError("You must be signed in to pay for a booking.", 401);
  }

  if (user.role !== "customer") {
    return jsonError("Only customers can pay for their bookings.", 403);
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return jsonError("Booking not found.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid payment request. Please try again.", 400);
  }

  const method =
    body &&
    typeof body === "object" &&
    !Array.isArray(body) &&
    typeof (body as Record<string, unknown>).method === "string"
      ? (body as Record<string, unknown>).method
      : "";
  const normalizedMethod = typeof method === "string" ? method.trim() : "";

  if (!PAYMENT_METHODS.has(normalizedMethod)) {
    return jsonError("Choose a valid payment method.", 400);
  }

  try {
    const db = await getAppDb();
    const collection = db.collection<BookingDocument>(BOOKINGS_COLLECTION);
    const booking: WithId<BookingDocument> | null = await collection.findOne({
      _id: new ObjectId(id),
    });

    if (!booking) {
      return jsonError("Booking not found.", 404);
    }

    if (booking.customerId !== user.id) {
      return jsonError("You do not have access to this booking.", 403);
    }

    if (booking.status !== "Completed") {
      return jsonError(
        "Payment becomes available once your booking is marked Completed.",
        400,
      );
    }

    if (booking.paymentStatus === "Paid") {
      return jsonError("This booking has already been paid.", 409);
    }

    const amount =
      typeof booking.totalAmount === "number" &&
      Number.isFinite(booking.totalAmount)
        ? booking.totalAmount
        : 0;
    const now = new Date();
    const transactionId = `PAY-${now
      .getTime()
      .toString(36)
      .toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const payment = {
      _id: new ObjectId(),
      amount,
      method: normalizedMethod,
      status: "Paid",
      transactionId,
      paidAt: now,
      createdAt: now,
    };

    const updated = await collection.findOneAndUpdate(
      {
        _id: booking._id,
        customerId: user.id,
        status: "Completed",
        paymentStatus: { $ne: "Paid" },
      },
      {
        $set: { paymentStatus: "Paid", updatedAt: now },
        $push: { paymentHistory: payment },
      },
      { returnDocument: "after" },
    );

    if (!updated) {
      return jsonError("Booking status changed. Please refresh and try again.", 409);
    }

    return NextResponse.json({
      success: true,
      message: "Payment completed successfully.",
      data: {
        paymentStatus: "Paid",
        payment: {
          _id: payment._id.toString(),
          amount: payment.amount,
          method: payment.method,
          status: payment.status,
          transactionId: payment.transactionId,
          paidAt: now.toISOString(),
          createdAt: now.toISOString(),
        },
      },
    });
  } catch (error) {
    console.error("Failed to process booking payment:", error);
    return jsonError(
      "We couldn't process your payment. Please try again.",
      500,
    );
  }
}
