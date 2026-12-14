-- AlterTable
ALTER TABLE "Appointment" ALTER COLUMN "startAt" SET DATA TYPE TIMESTAMPTZ(3),
ALTER COLUMN "endAt" SET DATA TYPE TIMESTAMPTZ(3);

-- Enable GiST support for comparing doctor IDs
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevent overlapping active appointments for the same doctor
ALTER TABLE "Appointment"
ADD CONSTRAINT "no_overlapping_active_appointments"
EXCLUDE USING GIST (
    "doctorId" WITH =,
    tstzrange("startAt", "endAt", '[)') WITH &&
)
WHERE (
    "status" IN ('PENDING', 'CONFIRMED')
);