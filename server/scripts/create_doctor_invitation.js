
import "dotenv/config";
import crypto from "node:crypto";
import { prisma } from "../src/config/database.js";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    throw new Error(
      "Please provide an email: node scripts/create-doctor-invitation.js doctor@example.com"
    );
  }

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const registrationUrl =
    process.env.DOCTOR_REGISTRATION_URL ||
    "http://localhost:5174/register";

  const invitationUrl = new URL(registrationUrl);
  invitationUrl.searchParams.set("token", token);

  await prisma.$transaction(async (tx) => {
    // Invalidate previous unused invitations for this email.
    await tx.doctorInvitation.updateMany({
      where: {
        email,
        usedAt: null,
      },
      data: {
        expiresAt: new Date(),
      },
    });

    await tx.doctorInvitation.create({
      data: {
        email,
        tokenHash,
        expiresAt,
      },
    });
  });

  console.log("\nDoctor invitation created successfully.");
  console.log(`Email: ${email}`);
  console.log(`Expires: ${expiresAt.toISOString()}`);
  console.log(`Invitation link:\n${invitationUrl.toString()}\n`);
}

main()
  .catch((error) => {
    console.error("Failed to create invitation:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
