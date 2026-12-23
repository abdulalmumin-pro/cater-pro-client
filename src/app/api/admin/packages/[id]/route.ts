import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { FOOD_CATEGORIES } from "@/types";
import {
  BOOKINGS_COLLECTION,
  CATEGORIES_COLLECTION,
  getAdminDbs,
  getAdminPackage,
  jsonError,
  PACKAGES_COLLECTION,
  requireAdmin,
  toObjectId,
} from "@/lib/admin-server";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid id");

const menuItemSchema = z.object({
  _id: objectIdSchema.optional(),
  name: z
    .string()
    .trim()
    .min(1, "Menu item name is required")
    .max(150, "Menu item name must be at most 150 characters"),
  image: z
    .string()
    .trim()
    .max(500, "Menu item image must be at most 500 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(1000, "Menu item description must be at most 1000 characters"),
  foodCategory: z.enum(FOOD_CATEGORIES),
});

const updatePackageSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(150, "Name must be at most 150 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "Description must be at most 2000 characters")
      .optional(),
    categoryId: objectIdSchema.optional(),
    image: z
      .string()
      .trim()
      .max(500, "Image must be at most 500 characters")
      .optional(),
    pricePerPerson: z.coerce
      .number()
      .positive("Price per person must be greater than 0")
      .optional(),
    minGuests: z.coerce
      .number()
      .int("Minimum guests must be a whole number")
      .min(1, "Minimum guests must be at least 1")
      .optional(),
    additionalInfo: z
      .string()
      .trim()
      .max(2000, "Additional info must be at most 2000 characters")
      .optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    menuItems: z.array(menuItemSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  if (!toObjectId(id)) {
    return jsonError("Package not found.", 404);
  }

  try {
    const { appDb, authDb } = await getAdminDbs();
    const pkg = await getAdminPackage(appDb, authDb, id);
    if (!pkg) {
      return jsonError("Package not found.", 404);
    }

    return NextResponse.json({ success: true, data: pkg });
  } catch (error) {
    console.error("Failed to load package details:", error);
    return jsonError(
      "We couldn't load this package. Please try again.",
      500,
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const packageObjectId = toObjectId(id);
  if (!packageObjectId) {
    return jsonError("Package not found.", 404);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Invalid request body. Please try again.", 400);
  }

  const parsed = updatePackageSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Please check the package details.",
      400,
      fieldErrors(parsed.error.issues),
    );
  }

  const input = parsed.data;

  try {
    const { appDb, authDb } = await getAdminDbs();
    const packages = appDb.collection(PACKAGES_COLLECTION);
    const existing = await packages.findOne({
      _id: packageObjectId,
      isDeleted: { $ne: true },
    });

    if (!existing) {
      return jsonError("Package not found.", 404);
    }

    const updates: Record<string, unknown> = {};

    if (input.name !== undefined) updates.name = input.name;
    if (input.description !== undefined) {
      updates.description = input.description;
    }
    if (input.image !== undefined) updates.image = input.image;
    if (input.pricePerPerson !== undefined) {
      updates.pricePerPerson = input.pricePerPerson;
    }
    if (input.minGuests !== undefined) updates.minGuests = input.minGuests;
    if (input.additionalInfo !== undefined) {
      updates.additionalInfo = input.additionalInfo;
    }
    if (input.isActive !== undefined) updates.isActive = input.isActive;
    if (input.isFeatured !== undefined) updates.isFeatured = input.isFeatured;

    if (input.categoryId !== undefined) {
      const categoryId = new ObjectId(input.categoryId);
      const category = await appDb
        .collection(CATEGORIES_COLLECTION)
        .findOne({ _id: categoryId }, { projection: { _id: 1 } });
      if (!category) {
        return jsonError("Category not found.", 400, {
          categoryId: "Category not found",
        });
      }
      updates.categoryId = categoryId;
    }

    if (input.menuItems !== undefined) {
      updates.menuItems = input.menuItems.map((item) => ({
        _id:
          item._id && ObjectId.isValid(item._id)
            ? new ObjectId(item._id)
            : new ObjectId(),
        name: item.name,
        description: item.description,
        foodCategory: item.foodCategory,
        ...(item.image ? { image: item.image } : {}),
      }));
    }

    updates.updatedAt = new Date();

    await packages.updateOne(
      { _id: packageObjectId },
      { $set: updates },
    );

    const updated = await getAdminPackage(appDb, authDb, id);

    return NextResponse.json({
      success: true,
      message: "Package updated successfully.",
      data: updated,
    });
  } catch (error) {
    console.error("Failed to update package:", error);
    return jsonError(
      "We couldn't update this package. Please try again.",
      500,
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const packageObjectId = toObjectId(id);
  if (!packageObjectId) {
    return jsonError("Package not found.", 404);
  }

  try {
    const { appDb } = await getAdminDbs();
    const packages = appDb.collection(PACKAGES_COLLECTION);
    const pkg = await packages.findOne({
      _id: packageObjectId,
      isDeleted: { $ne: true },
    });

    if (!pkg) {
      return jsonError("Package not found.", 404);
    }

    const hasBookings = await appDb
      .collection(BOOKINGS_COLLECTION)
      .findOne(
        {
          $or: [
            { packageId: packageObjectId },
            { package: packageObjectId },
            { "packageSnapshot.packageId": packageObjectId },
          ],
        },
        { projection: { _id: 1 } },
      );

    if (hasBookings) {
      await packages.updateOne(
        { _id: packageObjectId },
        {
          $set: {
            isActive: false,
            isDeleted: true,
            updatedAt: new Date(),
          },
        },
      );

      return NextResponse.json({
        success: true,
        message:
          "Package has existing bookings and was hidden from the catalog instead of being permanently deleted.",
        data: { softDeleted: true },
      });
    }

    await packages.deleteOne({ _id: packageObjectId });

    return NextResponse.json({
      success: true,
      message: "Package deleted successfully.",
      data: { softDeleted: false },
    });
  } catch (error) {
    console.error("Failed to delete package:", error);
    return jsonError(
      "We couldn't delete this package. Please try again.",
      500,
    );
  }
}
