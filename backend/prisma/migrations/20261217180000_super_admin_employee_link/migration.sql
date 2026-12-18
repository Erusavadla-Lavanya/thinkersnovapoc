-- AlterTable
ALTER TABLE "Auth" ADD COLUMN     "employeeId" TEXT;

-- AddForeignKey
ALTER TABLE "Auth" ADD CONSTRAINT "Auth_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
