-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "authId" TEXT NOT NULL,
    "tenantId" TEXT,
    "fullName" TEXT,
    "jobTitle" TEXT,
    "phone" TEXT,
    "alternatePhone" TEXT,
    "personalEmail" TEXT,
    "bloodGroup" TEXT,
    "maritalStatus" TEXT,
    "tshirtSize" TEXT,
    "photo" TEXT,
    "currentAddress" JSONB,
    "permanentAddress" JSONB,
    "permanentSameAsCurrent" BOOLEAN NOT NULL DEFAULT false,
    "primaryContact" JSONB,
    "secondaryContact" JSONB,
    "dateOfBirth" TIMESTAMP(3),
    "gender" TEXT,
    "nationality" TEXT,
    "employmentType" TEXT,
    "workMode" TEXT,
    "officeLocation" TEXT,
    "businessUnit" TEXT,
    "grade" TEXT,
    "team" TEXT,
    "costCenter" TEXT,
    "managerId" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_authId_key" ON "UserProfile"("authId");

-- CreateIndex
CREATE INDEX "UserProfile_tenantId_idx" ON "UserProfile"("tenantId");

-- CreateIndex
CREATE INDEX "UserProfile_managerId_idx" ON "UserProfile"("managerId");

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_authId_fkey" FOREIGN KEY ("authId") REFERENCES "Auth"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

