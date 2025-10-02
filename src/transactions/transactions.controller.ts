import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import { InitTransactionDto, DepositDto, WithdrawDto, TransferDto } from '../dto/transactions.dto';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
    constructor(private readonly svc: TransactionsService) { }

    @Post('init')
    @ApiOperation({ summary: 'Create a draft transaction (idempotency key)' })
    @ApiResponse({ status: 201, description: 'Draft transaction created' })
    async init(@Body() dto: InitTransactionDto) {
        return this.svc.init();
    }

    @Post('deposit')
    @ApiOperation({ summary: 'Deposit funds into a wallet' })
    @ApiResponse({ status: 201, description: 'Deposit completed' })
    async deposit(@Body() dto: DepositDto) {
        return this.svc.deposit(dto.transactionId, dto.toWalletId, dto.amount);
    }

    @Post('withdraw')
    @ApiOperation({ summary: 'Withdraw funds from a wallet' })
    @ApiResponse({ status: 201, description: 'Withdraw completed' })
    async withdraw(@Body() dto: WithdrawDto) {
        return this.svc.withdraw(dto.transactionId, dto.fromWalletId, dto.amount);
    }

    @Post('transfer')
    @ApiOperation({ summary: 'Transfer funds between wallets' })
    @ApiResponse({ status: 201, description: 'Transfer completed' })
    async transfer(@Body() dto: TransferDto) {
        return this.svc.transfer(dto.transactionId, dto.fromWalletId, dto.toWalletId, dto.amount);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get transaction details by ID' })
    @ApiResponse({ status: 200, description: 'Transaction details' })
    async getTransaction(@Param('id') id: string) {
        return this.svc.getTransactionById(id);
    }
}
