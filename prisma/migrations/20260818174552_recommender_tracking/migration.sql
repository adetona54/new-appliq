-- CreateEnum
CREATE TYPE "MaterialKind" AS ENUM ('DOCUMENT', 'RECOMMENDATION');

-- AlterTable
ALTER TABLE "required_materials" ADD COLUMN     "dueDate" TIMESTAMP(3),
ADD COLUMN     "kind" "MaterialKind" NOT NULL DEFAULT 'DOCUMENT',
ADD COLUMN     "recommenderEmail" TEXT,
ADD COLUMN     "recommenderName" TEXT,
ADD COLUMN     "requestedAt" TIMESTAMP(3);
