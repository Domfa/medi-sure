import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { WalletsService } from './wallets.service';

@Controller('wallets')
export class WalletsController {
    constructor(
        private readonly walletsService: WalletsService
    ) { }

    @Post()
    async create(@Body('ownerId') ownerId: string) {
        return this.walletsService.createWallet(ownerId);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.walletsService.getWallet(id);
    }

    @Get(':ownerId')
    async getUserId(@Param('ownerId') id: string) {
        return this.walletsService.getWalletByUser(id)
    }

    @Get(':id/ledger')
    async getLedger(@Param('id') id: string) {
        return this.walletsService.getLedger(id);
    }
}
