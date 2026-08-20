-- CreateTable
CREATE TABLE "stage_events" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "from" "Stage",
    "to" "Stage" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stage_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stage_events_opportunityId_createdAt_idx" ON "stage_events"("opportunityId", "createdAt");

-- AddForeignKey
ALTER TABLE "stage_events" ADD CONSTRAINT "stage_events_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
