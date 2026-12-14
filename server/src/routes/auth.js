
import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { prisma } from "../config/database.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

function setAuthCookie(res, token) {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function publicUser(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
  };
}

// PATIENT REGISTRATION
router.post("/patient/register", async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        passwordHash,
        phone,
        role: "PATIENT",
      },
    });

    const token = createToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Patient registered successfully",
      data: publicUser(user),
    });
  } catch (error) {
    console.error("Patient registration error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});


// POST /api/auth/doctor/register
router.post("/doctor/register", async (req, res) => {
  try {
    const {
      token,
      firstName,
      lastName,
      email,
      password,
      phone,
      specialty,
      clinicName,
      consultationPrice,
    } = req.body;

    // 1. Validate required fields
    if (
      !token ||
      !firstName?.trim() ||
      !lastName?.trim() ||
      !email?.trim() ||
      !password ||
      !specialty?.trim() ||
      !clinicName?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    if (
      consultationPrice !== undefined &&
      consultationPrice !== null &&
      (
        typeof consultationPrice !== "number" ||
        !Number.isFinite(consultationPrice) ||
        consultationPrice < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid consultation price",
      });
    }

    // 2. Hash the invitation token
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const now = new Date();

    // 3. Find a valid invitation
    const invitation = await prisma.doctorInvitation.findFirst({
      where: {
        tokenHash,
        email: normalizedEmail,
        usedAt: null,
        expiresAt: {
          gt: now,
        },
      },
    });

    if (!invitation) {
      return res.status(400).json({
        success: false,
        message: "Invalid, expired, or already used invitation",
      });
    }

    // 4. Hash the doctor's password
    const passwordHash = await bcrypt.hash(password, 12);

    // 5. Create the account and consume invitation atomically
    const doctor = await prisma.$transaction(async (tx) => {
      const claimedInvitation = await tx.doctorInvitation.updateMany({
        where: {
          id: invitation.id,
          tokenHash,
          email: normalizedEmail,
          usedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (claimedInvitation.count !== 1) {
        throw new Error("INVITATION_UNAVAILABLE");
      }

      const user = await tx.user.create({
        data: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: normalizedEmail,
          passwordHash,
          phone: phone?.trim() || null,
          role: "DOCTOR",
        },
      });

      return await tx.doctorProfile.create({
        data: {
          userId: user.id,
          specialty: specialty.trim(),
          clinicName: clinicName.trim(),
          consultationPrice: consultationPrice ?? null,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              role: true,
            },
          },
        },
      });
    });

    // 6. Issue the doctor's authentication cookie
    const authToken = jwt.sign(
      {
        sub: doctor.user.id,
        role: doctor.user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    res.cookie("token", authToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      path: "/",
    });

    return res.status(201).json({
      success: true,
      message: "Doctor account created successfully",
      doctor: {
        id: doctor.id,
        firstName: doctor.user.firstName,
        lastName: doctor.user.lastName,
        email: doctor.user.email,
        specialty: doctor.specialty,
        clinicName: doctor.clinicName,
        consultationPrice: doctor.consultationPrice,
      },
    });
  } catch (error) {
    if (error.message === "INVITATION_UNAVAILABLE") {
      return res.status(400).json({
        success: false,
        message: "This invitation is no longer available",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    console.error("Doctor registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Doctor registration failed",
    });
  }
});


// LOGIN
async function login(req, res, expectedRole) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { doctorProfile: true },
    });

    if (!user || user.role !== expectedRole) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (expectedRole === "DOCTOR" && !user.doctorProfile) {
      return res.status(403).json({
        success: false,
        message: "Doctor profile is not available",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = createToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

router.post("/patient/login", (req, res) => {
  return login(req, res, "PATIENT");
});

router.post("/doctor/login", (req, res) => {
  return login(req, res, "DOCTOR");
});

// LOGOUT
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

// CURRENT USER
router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists",
      });
    }

    return res.status(200).json({
      success: true,
      data: publicUser(user),
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;
