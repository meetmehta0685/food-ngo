-- Remove tables and columns that were written but never read.
DROP TABLE "ContactInquiry";
DROP TABLE "LiveEvent";
DROP TABLE "RescueEvent";
DROP TABLE "VolunteerLocationSample";

DROP INDEX "Notification_donationId_idx";
ALTER TABLE "Notification"
DROP COLUMN "donationId",
DROP COLUMN "type",
DROP COLUMN "channel",
DROP COLUMN "metadata",
DROP COLUMN "sentAt";

DROP TYPE "LiveEventType";
DROP TYPE "RescueEventType";
DROP TYPE "NotificationType";
DROP TYPE "NotificationChannel";

ALTER TABLE "User" DROP COLUMN "updatedAt";

-- Donations: nothing could cancel one through the UI, and MATCHING meant the
-- same thing as REPORTED (no NGO is currently being asked).
DELETE FROM "Donation" WHERE "status" = 'CANCELLED';
DELETE FROM "DonationStatusEvent" WHERE "status" IN ('MATCHING', 'CANCELLED');

DROP INDEX "Donation_status_idx";
DROP INDEX "Donation_assignedNgoId_idx";
UPDATE "Donation" SET "estimatedWeightKg" = 0 WHERE "estimatedWeightKg" IS NULL;
ALTER TABLE "Donation"
DROP COLUMN "deliveryMode",
DROP COLUMN "updatedAt",
ALTER COLUMN "estimatedWeightKg" SET NOT NULL;
DROP TYPE "DeliveryMode";

CREATE TYPE "DonationStatus_new" AS ENUM ('REPORTED', 'NOTIFIED', 'ACCEPTED', 'PICKUP_IN_PROGRESS', 'PICKED_UP', 'DELIVERED');
ALTER TABLE "Donation" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Donation" ALTER COLUMN "status" TYPE "DonationStatus_new"
USING (CASE "status"::text WHEN 'MATCHING' THEN 'REPORTED' ELSE "status"::text END)::"DonationStatus_new";
ALTER TABLE "DonationStatusEvent" ALTER COLUMN "status" TYPE "DonationStatus_new"
USING "status"::text::"DonationStatus_new";
DROP TYPE "DonationStatus";
ALTER TYPE "DonationStatus_new" RENAME TO "DonationStatus";
ALTER TABLE "Donation" ALTER COLUMN "status" SET DEFAULT 'REPORTED';

-- Rescue assignments: keep only the statuses an assignment can rest in, and one
-- geofence timer because only one destination is ever active.
DROP INDEX "RescueAssignment_one_active_per_donation";
DROP INDEX "RescueAssignment_one_active_per_volunteer";
DROP INDEX "RescueAssignment_status_offerExpiresAt_idx";
DROP INDEX "RescueAssignment_volunteerId_status_idx";
DROP INDEX "RescueAssignment_donationId_status_idx";
DROP INDEX "RescueAssignment_donationId_attemptNumber_key";

ALTER TABLE "RescueAssignment" ADD COLUMN "geofenceEnteredAt" TIMESTAMP(3);
UPDATE "RescueAssignment"
SET "geofenceEnteredAt" = CASE "status"
    WHEN 'EN_ROUTE_TO_PICKUP' THEN "pickupGeofenceEnteredAt"
    WHEN 'EN_ROUTE_TO_NGO' THEN "ngoGeofenceEnteredAt"
END;

CREATE TYPE "RescueAssignmentStatus_new" AS ENUM ('OFFERED', 'EN_ROUTE_TO_PICKUP', 'ARRIVED_AT_PICKUP', 'EN_ROUTE_TO_NGO', 'ARRIVED_AT_NGO', 'DELIVERED', 'REJECTED', 'EXPIRED', 'RELEASED');
ALTER TABLE "RescueAssignment" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "RescueAssignment" ALTER COLUMN "status" TYPE "RescueAssignmentStatus_new"
USING (CASE "status"::text
    WHEN 'ACCEPTED' THEN 'EN_ROUTE_TO_PICKUP'
    WHEN 'PICKED_UP' THEN 'EN_ROUTE_TO_NGO'
    WHEN 'CANCELLED' THEN 'RELEASED'
    WHEN 'FAILED' THEN 'RELEASED'
    ELSE "status"::text
END)::"RescueAssignmentStatus_new";
DROP TYPE "RescueAssignmentStatus";
ALTER TYPE "RescueAssignmentStatus_new" RENAME TO "RescueAssignmentStatus";
ALTER TABLE "RescueAssignment" ALTER COLUMN "status" SET DEFAULT 'OFFERED';

-- A donation is now PICKUP_IN_PROGRESS from the moment a volunteer accepts.
UPDATE "Donation" SET "status" = 'PICKUP_IN_PROGRESS'
WHERE "status" = 'ACCEPTED' AND "id" IN (
    SELECT "donationId" FROM "RescueAssignment"
    WHERE "status" IN ('EN_ROUTE_TO_PICKUP', 'ARRIVED_AT_PICKUP')
);

ALTER TABLE "RescueAssignment"
DROP COLUMN "attemptNumber",
DROP COLUMN "pickupLat",
DROP COLUMN "pickupLng",
DROP COLUMN "ngoLat",
DROP COLUMN "ngoLng",
DROP COLUMN "respondedAt",
DROP COLUMN "acceptedAt",
DROP COLUMN "completedAt",
DROP COLUMN "pickupOtpGeneratedAt",
DROP COLUMN "pickupOtpVerifiedAt",
DROP COLUMN "lastAccuracy",
DROP COLUMN "lastLocationClientAt",
DROP COLUMN "pickupGeofenceEnteredAt",
DROP COLUMN "ngoGeofenceEnteredAt",
DROP COLUMN "updatedAt";

DROP INDEX "NgoMatchCandidate_donationId_state_idx";
ALTER TABLE "NgoMatchCandidate"
DROP COLUMN "rank",
DROP COLUMN "createdAt",
DROP COLUMN "updatedAt";

-- Profiles are keyed by their user, and NGO/volunteer relations point at them.
ALTER TABLE "Donation" DROP CONSTRAINT "Donation_assignedNgoId_fkey";
ALTER TABLE "NgoMatchCandidate" DROP CONSTRAINT "NgoMatchCandidate_ngoUserId_fkey";
ALTER TABLE "RescueAssignment" DROP CONSTRAINT "RescueAssignment_volunteerId_fkey";

DROP INDEX "NgoProfile_userId_key";
DROP INDEX "NgoProfile_isAvailable_idx";
ALTER TABLE "NgoProfile"
DROP CONSTRAINT "NgoProfile_pkey",
DROP COLUMN "id",
DROP COLUMN "isAvailable",
DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ALTER COLUMN "serviceRadiusKm" DROP DEFAULT,
ADD CONSTRAINT "NgoProfile_pkey" PRIMARY KEY ("userId");

DROP INDEX "VolunteerProfile_userId_key";
DROP INDEX "VolunteerProfile_isAvailable_idx";
DROP INDEX "VolunteerProfile_lastLocationAt_idx";
ALTER TABLE "VolunteerProfile"
DROP CONSTRAINT "VolunteerProfile_pkey",
DROP COLUMN "id",
DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ALTER COLUMN "serviceRadiusKm" DROP DEFAULT,
ADD CONSTRAINT "VolunteerProfile_pkey" PRIMARY KEY ("userId");

ALTER TABLE "Donation" ADD CONSTRAINT "Donation_assignedNgoId_fkey"
FOREIGN KEY ("assignedNgoId") REFERENCES "NgoProfile"("userId") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "NgoMatchCandidate" ADD CONSTRAINT "NgoMatchCandidate_ngoUserId_fkey"
FOREIGN KEY ("ngoUserId") REFERENCES "NgoProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RescueAssignment" ADD CONSTRAINT "RescueAssignment_volunteerId_fkey"
FOREIGN KEY ("volunteerId") REFERENCES "VolunteerProfile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "Donation_assignedNgoId_status_idx" ON "Donation"("assignedNgoId", "status");
CREATE INDEX "VolunteerProfile_isAvailable_lastLocationAt_idx" ON "VolunteerProfile"("isAvailable", "lastLocationAt");
CREATE INDEX "RescueAssignment_donationId_idx" ON "RescueAssignment"("donationId");
CREATE INDEX "RescueAssignment_volunteerId_idx" ON "RescueAssignment"("volunteerId");
CREATE INDEX "RescueAssignment_status_offerExpiresAt_idx" ON "RescueAssignment"("status", "offerExpiresAt");

-- One active assignment per donation, and one per volunteer.
CREATE UNIQUE INDEX "RescueAssignment_one_active_per_donation" ON "RescueAssignment"("donationId")
WHERE "status" NOT IN ('DELIVERED', 'REJECTED', 'EXPIRED', 'RELEASED');
CREATE UNIQUE INDEX "RescueAssignment_one_active_per_volunteer" ON "RescueAssignment"("volunteerId")
WHERE "status" NOT IN ('DELIVERED', 'REJECTED', 'EXPIRED', 'RELEASED');
