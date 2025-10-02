import { IsUUID, IsNumberString, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** Init Transaction DTO */
export class InitTransactionDto {
    @IsOptional()
    @IsString()
    @ApiProperty({ example: 'Hospital deposit for admission', required: false })
    purpose?: string;
}

/** Deposit DTO */
export class DepositDto {
    @IsUUID()
    @ApiProperty({ example: 'txn-uuid-123' })
    transactionId: string;

    @IsUUID()
    @ApiProperty({ example: 'wallet-uuid-456' })
    toWalletId: string;

    @IsNumberString()
    @ApiProperty({ example: '1000.00' })
    amount: string;
}

/** Withdraw DTO */
export class WithdrawDto {
    @IsUUID()
    @ApiProperty({ example: 'txn-uuid-123' })
    transactionId: string;

    @IsUUID()
    @ApiProperty({ example: 'wallet-uuid-456' })
    fromWalletId: string;

    @IsNumberString()
    @ApiProperty({ example: '500.00' })
    amount: string;
}

/** Transfer DTO */
export class TransferDto {
    @IsUUID()
    @ApiProperty({ example: 'txn-uuid-123' })
    transactionId: string;

    @IsUUID()
    @ApiProperty({ example: 'wallet-uuid-111' })
    fromWalletId: string;

    @IsUUID()
    @ApiProperty({ example: 'wallet-uuid-222' })
    toWalletId: string;

    @IsNumberString()
    @ApiProperty({ example: '200.00' })
    amount: string;
}
