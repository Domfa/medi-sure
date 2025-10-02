-- CreateEnum
CREATE TYPE "public"."TxnStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "public"."Transaction" ADD COLUMN     "status" "public"."TxnStatus" NOT NULL DEFAULT 'PENDING';
