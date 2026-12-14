import express from "express";
import { prisma } from "../config/database.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

// POST /api/doctors/me/availability
router.post(
  "/me/availability",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const { dayOfWeek, startMinute, endMinute } = req.body;

      // Validate the request
      if (
        !Number.isInteger(dayOfWeek) ||
        dayOfWeek < 0 ||
        dayOfWeek > 6
      ) {
        return res.status(400).json({
          success: false,
          message: "dayOfWeek must be an integer between 0 and 6",
        });
      }

      if (
        !Number.isInteger(startMinute) ||
        startMinute < 0 ||
        startMinute > 1439
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid startMinute",
        });
      }

      if (
        !Number.isInteger(endMinute) ||
        endMinute <= startMinute ||
        endMinute > 1440
      ) {
        return res.status(400).json({
          success: false,
          message: "endMinute must be greater than startMinute and no greater than 1440",
        });
      }

      // Retrieve the doctor's profile
      const doctor = await prisma.doctorProfile.findUnique({
        where: {
          userId: req.user.id,
        },
        select: {
          id: true,
        },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      // Check for overlapping active availability
      const overlappingAvailability = await prisma.availability.findFirst({
        where: {
          doctorId: doctor.id,
          dayOfWeek,
          isActive: true,
          startMinute: {
            lt: endMinute,
          },
          endMinute: {
            gt: startMinute,
          },
        },
      });

      if (overlappingAvailability) {
        return res.status(409).json({
          success: false,
          message: "This availability overlaps an existing schedule",
        });
      }

      // Create availability
      const availability = await prisma.availability.create({
        data: {
          doctorId: doctor.id,
          dayOfWeek,
          startMinute,
          endMinute,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Availability created successfully",
        availability,
      });
    } catch (error) {
      console.error("Error creating availability:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to create availability",
      });
    }
  }
);


 // GET /api/doctors/me/availability
router.get(
  "/me/availability",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const availability = await prisma.availability.findMany({
        where: {
          doctorId: doctor.id,
          isActive: true,
        },
        orderBy: [
          { dayOfWeek: "asc" },
          { startMinute: "asc" },
        ],
      });

      return res.status(200).json({
        success: true,
        availability,
      });
    } catch (error) {
      console.error("Error fetching availability:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch availability",
      });
    }
  }
);



// PATCH /api/doctors/me/availability/:availabilityId
router.patch(
  "/me/availability/:availabilityId",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const { availabilityId } = req.params;
      const { dayOfWeek, startMinute, endMinute, isActive } = req.body;

      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const existing = await prisma.availability.findFirst({
        where: {
          id: availabilityId,
          doctorId: doctor.id,
        },
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Availability not found",
        });
      }

      const newDay = dayOfWeek ?? existing.dayOfWeek;
      const newStart = startMinute ?? existing.startMinute;
      const newEnd = endMinute ?? existing.endMinute;
      const newIsActive = isActive ?? existing.isActive;

      if (!Number.isInteger(newDay) || newDay < 0 || newDay > 6) {
        return res.status(400).json({
          success: false,
          message: "dayOfWeek must be between 0 and 6",
        });
      }

      if (
        !Number.isInteger(newStart) ||
        newStart < 0 ||
        newStart > 1439
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid startMinute",
        });
      }

      if (
        !Number.isInteger(newEnd) ||
        newEnd <= newStart ||
        newEnd > 1440
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid endMinute",
        });
      }

      if (typeof newIsActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be a boolean",
        });
      }

      if (newIsActive) {
        const overlapping = await prisma.availability.findFirst({
          where: {
            doctorId: doctor.id,
            dayOfWeek: newDay,
            isActive: true,
            id: { not: availabilityId },
            startMinute: { lt: newEnd },
            endMinute: { gt: newStart },
          },
        });

        if (overlapping) {
          return res.status(409).json({
            success: false,
            message: "This availability overlaps another schedule",
          });
        }
      }

      const updated = await prisma.availability.update({
        where: { id: availabilityId },
        data: {
          dayOfWeek: newDay,
          startMinute: newStart,
          endMinute: newEnd,
          isActive: newIsActive,
        },
      });

      return res.status(200).json({
        success: true,
        message: "Availability updated successfully",
        availability: updated,
      });
    } catch (error) {
      console.error("Error updating availability:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update availability",
      });
    }
  }
);


 // GET /api/doctors/me/appointments
router.get(
  "/me/appointments",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const appointments = await prisma.appointment.findMany({
        where: {
          doctorId: doctor.id,
        },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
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
      console.error("Error fetching doctor appointments:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch appointments",
      });
    }
  }
);



 // PATCH /api/doctors/me/appointments/:appointmentId
router.patch(
  "/me/appointments/:appointmentId",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const { status } = req.body;

      if (!["CONFIRMED", "REJECTED"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be CONFIRMED or REJECTED",
        });
      }

      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const result = await prisma.appointment.updateMany({
        where: {
          id: appointmentId,
          doctorId: doctor.id,
          status: "PENDING",
        },
        data: {
          status,
        },
      });

      if (result.count === 0) {
        return res.status(404).json({
          success: false,
          message: "Pending appointment not found",
        });
      }

      const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      return res.status(200).json({
        success: true,
        message: `Appointment ${status.toLowerCase()} successfully`,
        appointment,
      });
    } catch (error) {
      console.error("Error updating appointment:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update appointment",
      });
    }
  }
);


 // GET /api/doctors/me/appointments/:appointmentId
router.get(
  "/me/appointments/:appointmentId",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const { appointmentId } = req.params;

      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const appointment = await prisma.appointment.findFirst({
        where: {
          id: appointmentId,
          doctorId: doctor.id,
        },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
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
      console.error("Error fetching appointment:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch appointment",
      });
    }
  }
);



// POST /api/doctors/me/appointments/:appointmentId/report

router.post(
  "/me/appointments/:appointmentId/report",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const {
        summary,
        findings,
        treatment,
        instructions,
        followUp,
      } = req.body;

      // Validate required fields
      if (
        typeof summary !== "string" ||
        !summary.trim() ||
        typeof treatment !== "string" ||
        !treatment.trim() ||
        typeof instructions !== "string" ||
        !instructions.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Summary, treatment, and instructions are required",
        });
      }

      // Validate optional fields
      if (
        (findings != null && typeof findings !== "string") ||
        (followUp != null && typeof followUp !== "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Findings and followUp must be strings",
        });
      }

      // Find the doctor's profile
      const doctor = await prisma.doctorProfile.findUnique({
        where: {
          userId: req.user.id,
        },
        select: {
          id: true,
        },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      // Verify appointment ownership
      const appointment = await prisma.appointment.findFirst({
        where: {
          id: appointmentId,
          doctorId: doctor.id,
        },
        select: {
          id: true,
          status: true,
          endAt: true,
        },
      });

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found",
        });
      }

      // Only confirmed appointments can be completed
      if (appointment.status !== "CONFIRMED") {
        return res.status(409).json({
          success: false,
          message: "Only confirmed appointments can be completed",
        });
      }

      // Appointment must have ended
      const now = new Date();

      if (appointment.endAt > now) {
        return res.status(409).json({
          success: false,
          message: "The appointment has not ended yet",
        });
      }

      // Save report and complete appointment atomically
      const completedAppointment = await prisma.$transaction(
        async (tx) => {
          // Conditional update prevents concurrent completion
          const updateResult = await tx.appointment.updateMany({
            where: {
              id: appointmentId,
              doctorId: doctor.id,
              status: "CONFIRMED",
              endAt: {
                lte: now,
              },
            },
            data: {
              status: "COMPLETED",
            },
          });

          if (updateResult.count !== 1) {
            const error = new Error(
              "Appointment is no longer eligible for completion"
            );
            error.code = "APPOINTMENT_NOT_COMPLETABLE";
            throw error;
          }

          await tx.consultationReport.create({
            data: {
              appointmentId,
              summary: summary.trim(),
              findings: findings?.trim() || null,
              treatment: treatment.trim(),
              instructions: instructions.trim(),
              followUp: followUp?.trim() || null,
            },
          });

          return tx.appointment.findUnique({
            where: {
              id: appointmentId,
            },
            include: {
              patient: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
              consultationReport: true,
            },
          });
        }
      );

      return res.status(200).json({
        success: true,
        message: "Consultation report saved and appointment completed",
        appointment: completedAppointment,
      });
    } catch (error) {
      if (error.code === "APPOINTMENT_NOT_COMPLETABLE") {
        return res.status(409).json({
          success: false,
          message: error.message,
        });
      }

      if (error.code === "P2002") {
        return res.status(409).json({
          success: false,
          message: "A consultation report already exists for this appointment",
        });
      }

      console.error("Error completing appointment:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to complete appointment",
      });
    }
  }
);




// GET /api/doctors/me/patients
router.get(
  "/me/patients",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const patients = await prisma.user.findMany({
        where: {
          role: "PATIENT",
          appointments: {
            some: {
              doctorId: doctor.id,
            },
          },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          appointments: {
            where: {
              doctorId: doctor.id,
            },
            orderBy: {
              startAt: "desc",
            },
            take: 1,
            select: {
              id: true,
              startAt: true,
              status: true,
            },
          },
        },
        orderBy: {
          lastName: "asc",
        },
      });

      return res.status(200).json({
        success: true,
        patients,
      });
    } catch (error) {
      console.error("Error fetching patients:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch patients",
      });
    }
  }
);


// GET /api/doctors/me/patients/:patientId
router.get(
  "/me/patients/:patientId",
  authenticate,
  authorize("DOCTOR"),
  async (req, res) => {
    try {
      const { patientId } = req.params;

      const doctor = await prisma.doctorProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      const patient = await prisma.user.findFirst({
        where: {
          id: patientId,
          role: "PATIENT",
          appointments: {
            some: {
              doctorId: doctor.id,
            },
          },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          createdAt: true,
          appointments: {
            where: {
              doctorId: doctor.id,
            },
            include: {
              consultationReport: true,
            },
            orderBy: {
              startAt: "desc",
            },
          },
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
      console.error("Error fetching patient:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch patient",
      });
    }
  }
);


export default router;