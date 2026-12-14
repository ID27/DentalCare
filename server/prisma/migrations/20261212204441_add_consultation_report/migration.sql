-- CreateTable
CREATE TABLE "ConsultationReport" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "findings" TEXT,
    "treatment" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "followUp" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsultationReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConsultationReport_appointmentId_key" ON "ConsultationReport"("appointmentId");

-- AddForeignKey
ALTER TABLE "ConsultationReport" ADD CONSTRAINT "ConsultationReport_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
