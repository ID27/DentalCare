
import express from "express";
import { prisma } from "../config/database.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

// GET /api/patients/me
// Retrieve the authenticated patient's profile
router.get("/me", authenticate, authorize("PATIENT"), async (req, res) => {
  try {
    const patient = await prisma.user.findUnique({
      where: {
        id: req.user.id,
        role: "PATIENT",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    return res.status(200).json({
      success: true,
      patient,
    });
  } catch (error) {
    console.error("Get patient profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// PATCH /api/patients/me
// Update the authenticated patient's profile
router.patch("/me", authenticate, authorize("PATIENT"), async (req, res) => {
  try {
    const { firstName, lastName, email, phone } = req.body;

    const data = {};

    if (firstName !== undefined) {
      if (typeof firstName !== "string" || !firstName.trim()) {
        return res.status(400).json({
          success: false,
          message: "First name must be a non-empty string",
        });
      }

      data.firstName = firstName.trim();
    }

    if (lastName !== undefined) {
      if (typeof lastName !== "string" || !lastName.trim()) {
        return res.status(400).json({
          success: false,
          message: "Last name must be a non-empty string",
        });
      }

      data.lastName = lastName.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "A valid email is required",
        });
      }

      data.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) {
      if (phone !== null && typeof phone !== "string") {
        return res.status(400).json({
          success: false,
          message: "Phone must be a string or null",
        });
      }

      data.phone = phone?.trim() || null;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const patient = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Patient profile updated successfully",
      patient,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "This email is already registered",
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    console.error("Update patient profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});


// GET /api/patients/me/appointments
// Retrieve all appointments belonging to the authenticated patient

router.get(
  "/me/appointments",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const appointments = await prisma.appointment.findMany({
        where: {
          patientId: req.user.id,
        },
        include: {
          doctor: {
            select: {
              id: true,
              specialty: true,
              clinicName: true,
              consultationPrice: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          consultationReport: true,
        },
        orderBy: {
          startAt: "desc",
        },
      });

      return res.status(200).json({
        success: true,
        appointments,
      });
    } catch (error) {
      console.error("Get patient appointments error:", error);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
);



router.post(
  "/me/appointments",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const { doctorId, startAt, reason } = req.body;

      // 1. Validate required fields
      if (
        typeof doctorId !== "string" ||
        !doctorId.trim() ||
        typeof startAt !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Doctor ID and appointment start time are required",
        });
      }

      // 2. Validate optional reason
      if (
        reason !== undefined &&
        reason !== null &&
        typeof reason !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Reason must be a string",
        });
      }

      const cleanReason = reason?.trim() || null;

      // 3. Validate date
      const appointmentStart = new Date(startAt);

      if (Number.isNaN(appointmentStart.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment date",
        });
      }

      // Require an explicit timezone and minute precision.
      const isoPattern =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

      if (!isoPattern.test(startAt)) {
        return res.status(400).json({
          success: false,
          message: "Appointment date must be an ISO timestamp with a timezone",
        });
      }

      // Any minute is allowed, but seconds and milliseconds must be zero.
      if (
        appointmentStart.getUTCSeconds() !== 0 ||
        appointmentStart.getUTCMilliseconds() !== 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Appointment start time must be on a whole minute",
        });
      }

      // 4. Ensure appointment is in the future
      const now = new Date();

      if (appointmentStart <= now) {
        return res.status(400).json({
          success: false,
          message: "Appointment must be scheduled in the future",
        });
      }

      // 5. Calculate fixed 30-minute duration
      const appointmentEnd = new Date(
        appointmentStart.getTime() + 30 * 60 * 1000
      );

      // 6. Find doctor profile
      const doctor = await prisma.doctorProfile.findUnique({
        where: {
          id: doctorId,
        },
        select: {
          id: true,
          specialty: true,
          clinicName: true,
          consultationPrice: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
      });

      if (!doctor || doctor.user.role !== "DOCTOR") {
        return res.status(404).json({
          success: false,
          message: "Doctor not found",
        });
      }

      // 7. Extract appointment weekday and time in Dakar
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Africa/Dakar",
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(appointmentStart);

      const dateParts = Object.fromEntries(
        parts.map((part) => [part.type, part.value])
      );

      const dayMap = {
        Sunday: 0,
        Monday: 1,
        Tuesday: 2,
        Wednesday: 3,
        Thursday: 4,
        Friday: 5,
        Saturday: 6,
      };

      const dayOfWeek = dayMap[dateParts.weekday];
      const startMinute =
        Number(dateParts.hour) * 60 + Number(dateParts.minute);

      const endMinute = startMinute + 30;

      // 8. Check the doctor's weekly availability
      // The complete appointment must fit within one availability period.
      const availability = await prisma.availability.findFirst({
        where: {
          doctorId: doctor.id,
          dayOfWeek,
          isActive: true,
          startMinute: {
            lte: startMinute,
          },
          endMinute: {
            gte: endMinute,
          },
        },
      });

      if (!availability) {
        return res.status(422).json({
          success: false,
          message: "Doctor is not available at this time",
        });
      }

      // 9. Check for overlapping pending or confirmed appointments
      const conflictingAppointment =
        await prisma.appointment.findFirst({
          where: {
            doctorId: doctor.id,
            status: {
              in: ["PENDING", "CONFIRMED"],
            },
            startAt: {
              lt: appointmentEnd,
            },
            endAt: {
              gt: appointmentStart,
            },
          },
          select: {
            id: true,
          },
        });

      if (conflictingAppointment) {
        return res.status(409).json({
          success: false,
          message: "This appointment slot is already booked",
        });
      }

      // 10. Create appointment
      const appointment = await prisma.appointment.create({
        data: {
          patientId: req.user.id,
          doctorId: doctor.id,
          startAt: appointmentStart,
          endAt: appointmentEnd,
          reason: cleanReason,
          status: "PENDING",
        },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          status: true,
          reason: true,
          createdAt: true,
          doctor: {
            select: {
              id: true,
              specialty: true,
              clinicName: true,
              consultationPrice: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });

      return res.status(201).json({
        success: true,
        message: "Appointment booked successfully",
        appointment,
      });

    } catch (error) {
      console.error("Appointment booking error:", error);

      // PostgreSQL exclusion constraint violation (SQLSTATE 23P01).
      // Prisma/adapter error shape can vary, so inspect nested causes too.
      const errorDetails = [
        error?.code,
        error?.meta?.code,
        error?.meta?.database_error,
        error?.cause?.code,
        error?.cause?.message,
        error?.message,
      ]
        .filter(Boolean)
        .join(" ");

      if (
        errorDetails.includes("23P01") ||
        errorDetails.includes("no_overlapping_active_appointments")
      ) {
        return res.status(409).json({
          success: false,
          message: "This appointment slot is already booked",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Something went wrong while booking the appointment",
      });
    }
  }
);


router.get(
  "/me/appointments/:id",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const appointment = await prisma.appointment.findFirst({
        where: {
          id: req.params.id,
          patientId: req.user.id,
        },
        include: {
          doctor: {
            select: {
              id: true,
              specialty: true,
              clinicName: true,
              consultationPrice: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          consultationReport: true,
        },
      });

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      return res.status(200).json({
        success: true,
        appointment,
      });
    } catch (error) {
      console.error("Get appointment error:", error);

      return res.status(500).json({
        success: false,
        message: "Something went wrong while retrieving the appointment",
      });
    }
  }
);



router.patch(
  "/me/appointments/:id/cancel",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const appointmentId = req.params.id;

      // 1. Find the appointment belonging to this patient
      const appointment = await prisma.appointment.findFirst({
        where: {
          id: appointmentId,
          patientId: req.user.id,
        },
        select: {
          id: true,
          status: true,
          startAt: true,
        },
      });

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      // 2. Check whether the appointment can be cancelled
      if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
        return res.status(409).json({
          success: false,
          message: "This appointment cannot be cancelled",
        });
      }

      // 3. Prevent cancellation after the appointment has started
      if (appointment.startAt <= new Date()) {
        return res.status(409).json({
          success: false,
          message: "An appointment that has already started cannot be cancelled",
        });
      }

      // 4. Update only if the appointment is still cancellable
      const result = await prisma.appointment.updateMany({
        where: {
          id: appointment.id,
          patientId: req.user.id,
          status: appointment.status,
          startAt: {
            gt: new Date(),
          },
        },
        data: {
          status: "CANCELLED",
        },
      });

      // Another request may have changed the appointment meanwhile
      if (result.count === 0) {
        return res.status(409).json({
          success: false,
          message: "Appointment could not be cancelled because its status has changed or it has already started",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Appointment cancelled successfully",
      });

    } catch (error) {
      console.error("Cancel appointment error:", error);

      return res.status(500).json({
        success: false,
        message: "Something went wrong while cancelling the appointment",
      });
    }
  }
);

// GET /api/patients/me/doctors
router.get(
  "/me/doctors",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const doctors = await prisma.doctorProfile.findMany({
        where: {
          user: {
            role: "DOCTOR",
          },
        },
        select: {
          id: true,
          specialty: true,
          clinicName: true,
          consultationPrice: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          user: {
            lastName: "asc",
          },
        },
      });

      return res.status(200).json({
        success: true,
        doctors,
      });
    } catch (error) {
      console.error("Error fetching doctors:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve doctors",
      });
    }
  }
);

// GET /api/patients/me/doctors/:doctorId
router.get(
  "/me/doctors/:doctorId",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const { doctorId } = req.params;

      const doctor = await prisma.doctorProfile.findUnique({
        where: {
          id: doctorId,
        },
        select: {
          id: true,
          specialty: true,
          clinicName: true,
          consultationPrice: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor not found",
        });
      }

      return res.status(200).json({
        success: true,
        doctor,
      });
    } catch (error) {
      console.error("Error fetching doctor:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve doctor",
      });
    }
  }
);


// GET /api/patients/me/doctors/:doctorId/availability
router.get(
  "/me/doctors/:doctorId/availability",
  authenticate,
  authorize("PATIENT"),
  async (req, res) => {
    try {
      const { doctorId } = req.params;

      // Check that the doctor exists
      const doctor = await prisma.doctorProfile.findUnique({
        where: {
          id: doctorId,
        },
        select: {
          id: true,
        },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor not found",
        });
      }

      const availability = await prisma.availability.findMany({
        where: {
          doctorId,
          isActive: true,
        },
        select: {
          id: true,
          dayOfWeek: true,
          startMinute: true,
          endMinute: true,
        },
        orderBy: [
          {
            dayOfWeek: "asc",
          },
          {
            startMinute: "asc",
          },
        ],
      });

      return res.status(200).json({
        success: true,
        availability,
      });
    } catch (error) {
      console.error("Error fetching doctor availability:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve doctor availability",
      });
    }
  }
);


export default router;

